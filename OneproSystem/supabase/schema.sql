-- OnePro System - Complete Database Schema (Multi-Tenant SaaS)
-- Textile & DTF Printing ERP & POS System
-- Run this in the Supabase SQL Editor

-- Enable UUID extension
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- ============================================================================
-- MODULE 0: MULTI-TENANCY
-- ============================================================================

-- Companies table (SaaS Tenants)
CREATE TABLE companies (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  name TEXT NOT NULL,
  plan TEXT DEFAULT 'free', -- 'free', 'basic', 'premium'
  is_active BOOLEAN DEFAULT TRUE,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- ============================================================================
-- MODULE 1: RBAC (Role-Based Access Control)
-- ============================================================================

-- Profiles table (extends Supabase auth.users)
CREATE TABLE profiles (
  id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  company_id UUID REFERENCES companies(id) ON DELETE CASCADE,
  email TEXT UNIQUE NOT NULL,
  full_name TEXT,
  phone TEXT,
  commission_rate DECIMAL(5,4) DEFAULT 0.0000, -- e.g., 0.0500 = 5%
  role_id UUID REFERENCES roles(id),
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Roles table (dynamic roles) - SYSTEM-WIDE
CREATE TABLE roles (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  name TEXT UNIQUE NOT NULL,
  description TEXT,
  is_system BOOLEAN DEFAULT FALSE, -- TRUE only for Super Admin
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Permissions table (granular permissions) - SYSTEM-WIDE
CREATE TABLE permissions (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  code TEXT UNIQUE NOT NULL, -- e.g., 'can_edit_price', 'can_view_inventory'
  module TEXT NOT NULL, -- e.g., 'pos', 'inventory', 'reports'
  description TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Role-Permission mapping - SYSTEM-WIDE
CREATE TABLE role_permissions (
  role_id UUID REFERENCES roles(id) ON DELETE CASCADE,
  permission_id UUID REFERENCES permissions(id) ON DELETE CASCADE,
  PRIMARY KEY (role_id, permission_id),
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- ============================================================================
-- MODULE 2: ADVANCED INVENTORY
-- ============================================================================

-- Product categories (tenant-scoped)
CREATE TABLE categories (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  company_id UUID REFERENCES companies(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  description TEXT,
  parent_id UUID REFERENCES categories(id),
  is_active BOOLEAN DEFAULT TRUE,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Parent products (tenant-scoped)
CREATE TABLE products (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  company_id UUID REFERENCES companies(id) ON DELETE CASCADE,
  code TEXT NOT NULL, -- e.g., 'PROD-001'
  name TEXT NOT NULL,
  description TEXT,
  category_id UUID REFERENCES categories(id),
  is_active BOOLEAN DEFAULT TRUE,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW(),
  UNIQUE(company_id, code)
);

-- Dynamic attributes (Size, Color, Fabric, etc.) - TENANT-SCOPED
CREATE TABLE attributes (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  company_id UUID REFERENCES companies(id) ON DELETE CASCADE,
  name TEXT NOT NULL, -- e.g., 'Size', 'Color', 'Fabric'
  type TEXT DEFAULT 'text', -- 'text', 'color', 'number'
  created_at TIMESTAMPTZ DEFAULT NOW(),
  UNIQUE(company_id, name)
);

-- Attribute values (tenant-scoped)
CREATE TABLE attribute_values (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  company_id UUID REFERENCES companies(id) ON DELETE CASCADE,
  attribute_id UUID REFERENCES attributes(id) ON DELETE CASCADE,
  value TEXT NOT NULL,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  UNIQUE(company_id, attribute_id, value)
);

-- Product variants (actual SKUs) - TENANT-SCOPED
CREATE TABLE product_variants (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  company_id UUID REFERENCES companies(id) ON DELETE CASCADE,
  product_id UUID REFERENCES products(id) ON DELETE CASCADE,
  sku TEXT NOT NULL, -- Auto-generated or manual
  barcode TEXT,
  attributes JSONB, -- e.g., {"Size": "M", "Color": "Red"}
  stock_quantity INTEGER DEFAULT 0,
  reorder_point INTEGER DEFAULT 0,
  cost_price DECIMAL(12,2) DEFAULT 0.00,
  list_price DECIMAL(12,2) NOT NULL,
  is_active BOOLEAN DEFAULT TRUE,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW(),
  UNIQUE(company_id, sku)
);

-- Inventory movements (Kardex audit log) - TENANT-SCOPED
CREATE TABLE inventory_movements (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  company_id UUID REFERENCES companies(id) ON DELETE CASCADE,
  variant_id UUID REFERENCES product_variants(id) ON DELETE CASCADE,
  movement_type TEXT NOT NULL, -- 'in', 'out', 'adjustment'
  quantity INTEGER NOT NULL, -- Positive for IN, negative for OUT
  reason TEXT NOT NULL, -- 'Sale', 'Purchase', 'Damaged', 'Supplier In', etc.
  reference_type TEXT, -- 'order', 'adjustment', 'purchase'
  reference_id UUID, -- ID of related order/adjustment
  notes TEXT,
  stock_before INTEGER NOT NULL,
  stock_after INTEGER NOT NULL,
  created_by UUID REFERENCES profiles(id),
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- ============================================================================
-- MODULE 3: DIGITAL ASSETS
-- ============================================================================

CREATE TABLE design_assets (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  company_id UUID REFERENCES companies(id) ON DELETE CASCADE,
  code TEXT NOT NULL, -- Auto-generated: DSN-001, DSN-002, etc.
  name TEXT NOT NULL,
  description TEXT,
  image_url TEXT NOT NULL, -- Supabase Storage URL
  file_size INTEGER,
  dimensions TEXT, -- e.g., "1920x1080"
  tags TEXT[], -- For searching
  created_by UUID REFERENCES profiles(id),
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW(),
  UNIQUE(company_id, code)
);

-- ============================================================================
-- MODULE 4: POS & SALES
-- ============================================================================

-- Clients/Customers (tenant-scoped)
CREATE TABLE clients (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  company_id UUID REFERENCES companies(id) ON DELETE CASCADE,
  code TEXT NOT NULL, -- Auto-generated: CLI-001
  name TEXT NOT NULL,
  phone TEXT,
  email TEXT,
  city TEXT,
  address TEXT,
  document_type TEXT, -- 'CC', 'NIT', etc.
  document_number TEXT,
  notes TEXT,
  created_by UUID REFERENCES profiles(id), -- Seller who created this client
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW(),
  UNIQUE(company_id, code)
);

-- Orders (Sales) - TENANT-SCOPED
CREATE TABLE orders (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  company_id UUID REFERENCES companies(id) ON DELETE CASCADE,
  order_number TEXT NOT NULL, -- Auto-generated: ORD-001
  client_id UUID REFERENCES clients(id),
  store_id UUID, -- Reference to global_vars (stores)
  seller_id UUID REFERENCES profiles(id),
  current_status_id UUID, -- Reference to global_vars (order_statuses)
  status TEXT DEFAULT 'created', -- Legacy field: 'created', 'production', 'ready', 'shipped', 'delivered'
  subtotal DECIMAL(12,2) DEFAULT 0.00,
  discount_amount DECIMAL(12,2) DEFAULT 0.00,
  tax_amount DECIMAL(12,2) DEFAULT 0.00,
  total DECIMAL(12,2) NOT NULL,
  notes TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW(),
  UNIQUE(company_id, order_number)
);

-- Order items (line items) - TENANT-SCOPED
CREATE TABLE order_items (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  company_id UUID REFERENCES companies(id) ON DELETE CASCADE,
  order_id UUID REFERENCES orders(id) ON DELETE CASCADE,
  variant_id UUID REFERENCES product_variants(id),
  design_id UUID REFERENCES design_assets(id),
  quantity INTEGER NOT NULL DEFAULT 1,
  list_price DECIMAL(12,2) NOT NULL, -- Original price
  discount_percent DECIMAL(5,2) DEFAULT 0.00,
  final_price DECIMAL(12,2) NOT NULL, -- After discount/override
  line_total DECIMAL(12,2) NOT NULL, -- final_price * quantity
  notes TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Order status history (audit trail) - TENANT-SCOPED
CREATE TABLE order_status_history (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  company_id UUID REFERENCES companies(id) ON DELETE CASCADE,
  order_id UUID REFERENCES orders(id) ON DELETE CASCADE,
  status_id UUID, -- Reference to global_vars (order_statuses)
  changed_by UUID REFERENCES profiles(id),
  notes TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Payments (split payment support) - TENANT-SCOPED
CREATE TABLE payments (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  company_id UUID REFERENCES companies(id) ON DELETE CASCADE,
  order_id UUID REFERENCES orders(id) ON DELETE CASCADE,
  payment_method TEXT NOT NULL, -- Reference to global_vars
  amount DECIMAL(12,2) NOT NULL,
  reference_number TEXT, -- Transaction ID, check number, etc.
  notes TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- ============================================================================
-- MODULE 5: PRODUCTION & DISPATCH
-- ============================================================================

-- Production tasks (per order item) - TENANT-SCOPED
CREATE TABLE production_tasks (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  company_id UUID REFERENCES companies(id) ON DELETE CASCADE,
  order_item_id UUID REFERENCES order_items(id) ON DELETE CASCADE,
  status TEXT DEFAULT 'pending', -- 'pending', 'in_progress', 'ready'
  assigned_to UUID REFERENCES profiles(id),
  started_at TIMESTAMPTZ,
  completed_at TIMESTAMPTZ,
  notes TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Dispatch records - TENANT-SCOPED
CREATE TABLE dispatch_records (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  company_id UUID REFERENCES companies(id) ON DELETE CASCADE,
  order_id UUID REFERENCES orders(id) ON DELETE CASCADE,
  courier TEXT, -- Reference to global_vars
  tracking_number TEXT,
  shipping_cost DECIMAL(12,2) DEFAULT 0.00,
  shipped_at TIMESTAMPTZ DEFAULT NOW(),
  delivered_at TIMESTAMPTZ,
  recipient_name TEXT,
  recipient_phone TEXT,
  recipient_address TEXT,
  notes TEXT,
  created_by UUID REFERENCES profiles(id),
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- ============================================================================
-- MODULE 6: GLOBAL CONFIGURATIONS (TENANT-SCOPED)
-- ============================================================================

-- Global variables (dynamic configurations) - NOW TENANT-SCOPED
CREATE TABLE global_vars (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  company_id UUID REFERENCES companies(id) ON DELETE CASCADE,
  category TEXT NOT NULL, -- 'payment_methods', 'couriers', 'order_statuses', 'stores'
  value JSONB NOT NULL, -- Flexible JSON structure
  label TEXT NOT NULL,
  is_active BOOLEAN DEFAULT TRUE,
  sort_order INTEGER DEFAULT 0,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- ============================================================================
-- INDEXES FOR PERFORMANCE
-- ============================================================================

-- Tenant isolation indexes (CRITICAL for multi-tenant performance)
CREATE INDEX idx_profiles_company_id ON profiles(company_id);
CREATE INDEX idx_categories_company_id ON categories(company_id);
CREATE INDEX idx_products_company_id ON products(company_id);
CREATE INDEX idx_attributes_company_id ON attributes(company_id);
CREATE INDEX idx_attribute_values_company_id ON attribute_values(company_id);
CREATE INDEX idx_product_variants_company_id ON product_variants(company_id);
CREATE INDEX idx_inventory_movements_company_id ON inventory_movements(company_id);
CREATE INDEX idx_design_assets_company_id ON design_assets(company_id);
CREATE INDEX idx_clients_company_id ON clients(company_id);
CREATE INDEX idx_orders_company_id ON orders(company_id);
CREATE INDEX idx_order_items_company_id ON order_items(company_id);
CREATE INDEX idx_order_status_history_company_id ON order_status_history(company_id);
CREATE INDEX idx_payments_company_id ON payments(company_id);
CREATE INDEX idx_production_tasks_company_id ON production_tasks(company_id);
CREATE INDEX idx_dispatch_records_company_id ON dispatch_records(company_id);
CREATE INDEX idx_global_vars_company_id ON global_vars(company_id);

-- Existing indexes
CREATE INDEX idx_profiles_role_id ON profiles(role_id);
CREATE INDEX idx_product_variants_product_id ON product_variants(product_id);
CREATE INDEX idx_product_variants_sku ON product_variants(sku);
CREATE INDEX idx_inventory_movements_variant_id ON inventory_movements(variant_id);
CREATE INDEX idx_orders_client_id ON orders(client_id);
CREATE INDEX idx_orders_seller_id ON orders(seller_id);
CREATE INDEX idx_orders_status ON orders(status);
CREATE INDEX idx_order_items_order_id ON order_items(order_id);
CREATE INDEX idx_payments_order_id ON payments(order_id);
CREATE INDEX idx_production_tasks_order_item_id ON production_tasks(order_item_id);
CREATE INDEX idx_dispatch_records_order_id ON dispatch_records(order_id);

-- ============================================================================
-- TRIGGERS FOR AUTO-UPDATE TIMESTAMPS
-- ============================================================================

CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER update_companies_updated_at BEFORE UPDATE ON companies
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_profiles_updated_at BEFORE UPDATE ON profiles
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_roles_updated_at BEFORE UPDATE ON roles
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_categories_updated_at BEFORE UPDATE ON categories
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_products_updated_at BEFORE UPDATE ON products
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_product_variants_updated_at BEFORE UPDATE ON product_variants
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_design_assets_updated_at BEFORE UPDATE ON design_assets
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_clients_updated_at BEFORE UPDATE ON clients
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_orders_updated_at BEFORE UPDATE ON orders
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_production_tasks_updated_at BEFORE UPDATE ON production_tasks
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_global_vars_updated_at BEFORE UPDATE ON global_vars
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

-- ============================================================================
-- SEED DATA: Default Permissions
-- ============================================================================

INSERT INTO permissions (code, module, description) VALUES
-- POS Module
('pos.view', 'pos', 'View POS interface'),
('pos.create_sale', 'pos', 'Create sales'),
('pos.edit_price', 'pos', 'Override prices'),
('pos.apply_discount', 'pos', 'Apply discounts'),
('pos.view_all_sales', 'pos', 'View all sales (not just own)'),

-- Inventory Module
('inventory.view', 'inventory', 'View inventory'),
('inventory.create_product', 'inventory', 'Create products'),
('inventory.edit_product', 'inventory', 'Edit products'),
('inventory.delete_product', 'inventory', 'Delete products'),
('inventory.adjust_stock', 'inventory', 'Adjust stock levels'),

-- Assets Module
('assets.view', 'assets', 'View design assets'),
('assets.upload', 'assets', 'Upload design assets'),
('assets.edit', 'assets', 'Edit design assets'),
('assets.delete', 'assets', 'Delete design assets'),

-- Production Module
('production.view', 'production', 'View production tasks'),
('production.mark_ready', 'production', 'Mark items as ready'),

-- Dispatch Module
('dispatch.view', 'dispatch', 'View dispatch center'),
('dispatch.create_shipment', 'dispatch', 'Create shipments'),

-- Dashboard Module
('dashboard.view', 'dashboard', 'View analytics dashboard'),

-- Reports Module
('reports.view_sales', 'reports', 'View sales reports'),
('reports.view_commissions', 'reports', 'View commission reports'),
('reports.export', 'reports', 'Export reports'),

-- Settings/Admin Module
('admin.manage_roles', 'admin', 'Manage roles and permissions'),
('admin.manage_users', 'admin', 'Manage users'),
('admin.manage_settings', 'admin', 'Manage global settings');

-- ============================================================================
-- SEED DATA: Default Roles
-- ============================================================================

-- Super Admin role (system role)
INSERT INTO roles (name, description, is_system) VALUES
('Super Admin', 'Full system access', TRUE);

-- Get Super Admin role ID and grant all permissions
DO $$
DECLARE
  super_admin_id UUID;
  perm_id UUID;
BEGIN
  SELECT id INTO super_admin_id FROM roles WHERE name = 'Super Admin';
  
  FOR perm_id IN SELECT id FROM permissions LOOP
    INSERT INTO role_permissions (role_id, permission_id) VALUES (super_admin_id, perm_id);
  END LOOP;
END $$;

-- ============================================================================
-- ROW LEVEL SECURITY (RLS) - MULTI-TENANT ISOLATION
-- ============================================================================

-- Enable RLS on all tables
ALTER TABLE companies ENABLE ROW LEVEL SECURITY;
ALTER TABLE profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE roles ENABLE ROW LEVEL SECURITY;
ALTER TABLE permissions ENABLE ROW LEVEL SECURITY;
ALTER TABLE role_permissions ENABLE ROW LEVEL SECURITY;
ALTER TABLE categories ENABLE ROW LEVEL SECURITY;
ALTER TABLE global_vars ENABLE ROW LEVEL SECURITY;
ALTER TABLE products ENABLE ROW LEVEL SECURITY;
ALTER TABLE attributes ENABLE ROW LEVEL SECURITY;
ALTER TABLE attribute_values ENABLE ROW LEVEL SECURITY;
ALTER TABLE product_variants ENABLE ROW LEVEL SECURITY;
ALTER TABLE inventory_movements ENABLE ROW LEVEL SECURITY;
ALTER TABLE design_assets ENABLE ROW LEVEL SECURITY;
ALTER TABLE clients ENABLE ROW LEVEL SECURITY;
ALTER TABLE orders ENABLE ROW LEVEL SECURITY;
ALTER TABLE order_items ENABLE ROW LEVEL SECURITY;
ALTER TABLE order_status_history ENABLE ROW LEVEL SECURITY;
ALTER TABLE payments ENABLE ROW LEVEL SECURITY;
ALTER TABLE production_tasks ENABLE ROW LEVEL SECURITY;
ALTER TABLE dispatch_records ENABLE ROW LEVEL SECURITY;

-- ============================================================================
-- RLS POLICIES: SYSTEM TABLES (Roles, Permissions)
-- ============================================================================

-- System tables: Read-only for all authenticated users
CREATE POLICY "Allow all authenticated read" ON roles 
  FOR SELECT USING (auth.role() = 'authenticated');

CREATE POLICY "Allow all authenticated read" ON permissions 
  FOR SELECT USING (auth.role() = 'authenticated');

CREATE POLICY "Allow all authenticated read" ON role_permissions 
  FOR SELECT USING (auth.role() = 'authenticated');

-- ============================================================================
-- RLS POLICIES: PROFILES TABLE (Special Case)
-- ============================================================================

-- Users can see themselves OR other users in their company
CREATE POLICY "Tenant isolation self" ON profiles 
  FOR ALL USING (
    id = auth.uid() 
    OR 
    company_id = (SELECT company_id FROM profiles WHERE id = auth.uid())
  );

-- ============================================================================
-- RLS POLICIES: BUSINESS TABLES (Tenant Isolation)
-- ============================================================================

-- Helper function to get current user's company_id
CREATE OR REPLACE FUNCTION auth.user_company_id()
RETURNS UUID AS $$
  SELECT company_id FROM profiles WHERE id = auth.uid()
$$ LANGUAGE SQL STABLE;

-- Categories
CREATE POLICY "Tenant isolation" ON categories 
  FOR ALL USING (company_id = auth.user_company_id());

-- Products
CREATE POLICY "Tenant isolation" ON products 
  FOR ALL USING (company_id = auth.user_company_id());

-- Attributes
CREATE POLICY "Tenant isolation" ON attributes 
  FOR ALL USING (company_id = auth.user_company_id());

-- Attribute Values
CREATE POLICY "Tenant isolation" ON attribute_values 
  FOR ALL USING (company_id = auth.user_company_id());

-- Product Variants
CREATE POLICY "Tenant isolation" ON product_variants 
  FOR ALL USING (company_id = auth.user_company_id());

-- Inventory Movements
CREATE POLICY "Tenant isolation" ON inventory_movements 
  FOR ALL USING (company_id = auth.user_company_id());

-- Design Assets
CREATE POLICY "Tenant isolation" ON design_assets 
  FOR ALL USING (company_id = auth.user_company_id());

-- Clients
CREATE POLICY "Tenant isolation" ON clients 
  FOR ALL USING (company_id = auth.user_company_id());

-- Orders
CREATE POLICY "Tenant isolation" ON orders 
  FOR ALL USING (company_id = auth.user_company_id());

-- Order Items
CREATE POLICY "Tenant isolation" ON order_items 
  FOR ALL USING (company_id = auth.user_company_id());

-- Order Status History
CREATE POLICY "Tenant isolation" ON order_status_history 
  FOR ALL USING (company_id = auth.user_company_id());

-- Payments
CREATE POLICY "Tenant isolation" ON payments 
  FOR ALL USING (company_id = auth.user_company_id());

-- Production Tasks
CREATE POLICY "Tenant isolation" ON production_tasks 
  FOR ALL USING (company_id = auth.user_company_id());

-- Dispatch Records
CREATE POLICY "Tenant isolation" ON dispatch_records 
  FOR ALL USING (company_id = auth.user_company_id());

-- Global Variables
CREATE POLICY "Tenant isolation" ON global_vars 
  FOR ALL USING (company_id = auth.user_company_id());

-- ============================================================================
-- HELPER FUNCTIONS
-- ============================================================================

-- Function to auto-generate next code for a sequence (TENANT-AWARE)
CREATE OR REPLACE FUNCTION get_next_code(prefix TEXT, table_name TEXT, column_name TEXT, tenant_id UUID)
RETURNS TEXT AS $$
DECLARE
  max_num INTEGER;
  next_code TEXT;
BEGIN
  EXECUTE format(
    'SELECT COALESCE(MAX(CAST(SUBSTRING(%I FROM ''^%s-([0-9]+)$'') AS INTEGER)), 0) FROM %I WHERE company_id = $1', 
    column_name, prefix, table_name
  ) INTO max_num USING tenant_id;
  
  next_code := prefix || '-' || LPAD((max_num + 1)::TEXT, 3, '0');
  RETURN next_code;
END;
$$ LANGUAGE plpgsql;

-- Auto-generate design asset codes
CREATE OR REPLACE FUNCTION generate_design_code()
RETURNS TRIGGER AS $$
BEGIN
  IF NEW.code IS NULL OR NEW.code = '' THEN
    NEW.code := get_next_code('DSN', 'design_assets', 'code', NEW.company_id);
  END IF;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER trigger_generate_design_code
BEFORE INSERT ON design_assets
FOR EACH ROW EXECUTE FUNCTION generate_design_code();

-- Auto-generate client codes
CREATE OR REPLACE FUNCTION generate_client_code()
RETURNS TRIGGER AS $$
BEGIN
  IF NEW.code IS NULL OR NEW.code = '' THEN
    NEW.code := get_next_code('CLI', 'clients', 'code', NEW.company_id);
  END IF;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER trigger_generate_client_code
BEFORE INSERT ON clients
FOR EACH ROW EXECUTE FUNCTION generate_client_code();

-- Auto-generate order numbers
CREATE OR REPLACE FUNCTION generate_order_number()
RETURNS TRIGGER AS $$
BEGIN
  IF NEW.order_number IS NULL OR NEW.order_number = '' THEN
    NEW.order_number := get_next_code('ORD', 'orders', 'order_number', NEW.company_id);
  END IF;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER trigger_generate_order_number
BEFORE INSERT ON orders
FOR EACH ROW EXECUTE FUNCTION generate_order_number();

-- Auto-generate product codes
CREATE OR REPLACE FUNCTION generate_product_code()
RETURNS TRIGGER AS $$
BEGIN
  IF NEW.code IS NULL OR NEW.code = '' THEN
    NEW.code := get_next_code('PROD', 'products', 'code', NEW.company_id);
  END IF;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER trigger_generate_product_code
BEFORE INSERT ON products
FOR EACH ROW EXECUTE FUNCTION generate_product_code();

-- ============================================================================
-- SEED DATA: Example Company & Global Variables (OPTIONAL - FOR TESTING)
-- ============================================================================

-- Create a test company
-- INSERT INTO companies (name, plan, is_active) VALUES
-- ('Demo Company', 'premium', TRUE);

-- Get the company ID and insert sample global_vars
-- DO $$
-- DECLARE
--   demo_company_id UUID;
-- BEGIN
--   SELECT id INTO demo_company_id FROM companies WHERE name = 'Demo Company';
  
--   -- Payment Methods
--   INSERT INTO global_vars (company_id, category, label, value) VALUES
--   (demo_company_id, 'payment_methods', 'Efectivo', '{"type": "cash"}'),
--   (demo_company_id, 'payment_methods', 'Transferencia Bancaria', '{"type": "bank_transfer"}'),
--   (demo_company_id, 'payment_methods', 'Tarjeta de Crédito', '{"type": "credit_card"}');
  
--   -- Couriers
--   INSERT INTO global_vars (company_id, category, label, value) VALUES
--   (demo_company_id, 'couriers', 'Servientrega', '{"contact": "Local"}'),
--   (demo_company_id, 'couriers', 'Deprisa', '{"contact": "Local"}');
  
--   -- Order Statuses
--   INSERT INTO global_vars (company_id, category, label, value, sort_order) VALUES
--   (demo_company_id, 'order_statuses', 'Creado', '{"color": "#6366f1"}', 1),
--   (demo_company_id, 'order_statuses', 'En Producción', '{"color": "#f59e0b"}', 2),
--   (demo_company_id, 'order_statuses', 'Listo', '{"color": "#8b5cf6"}', 3),
--   (demo_company_id, 'order_statuses', 'Enviado', '{"color": "#3b82f6"}', 4),
--   (demo_company_id, 'order_statuses', 'Entregado', '{"color": "#10b981"}', 5);
-- END $$;
