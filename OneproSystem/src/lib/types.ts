// Database Types
export interface Profile {
    id: string
    company_id: string
    email: string
    full_name?: string
    phone?: string
    commission_rate: number
    role_id?: string
    created_at: string
    updated_at: string
}

export interface Role {
    id: string
    name: string
    description?: string
    is_system: boolean
    created_at: string
    updated_at: string
}

export interface Permission {
    id: string
    code: string
    module: string
    description?: string
    created_at: string
}

export interface RolePermission {
    role_id: string
    permission_id: string
    created_at: string
}

export interface GlobalVar {
    id: string
    category: 'payment_methods' | 'couriers' | 'order_statuses' | 'stores'
    value: Record<string, any>
    label: string
    is_active: boolean
    sort_order: number
    created_at: string
    updated_at: string
}

export interface Product {
    id: string
    code: string
    name: string
    description?: string
    category?: string
    is_active: boolean
    created_at: string
    updated_at: string
}

export interface Attribute {
    id: string
    name: string
    type: 'text' | 'color' | 'number'
    created_at: string
}

export interface AttributeValue {
    id: string
    attribute_id: string
    value: string
    created_at: string
}

export interface ProductVariant {
    id: string
    product_id: string
    sku: string
    barcode?: string
    attributes: Record<string, string>
    stock_quantity: number
    reorder_point: number
    cost_price: number
    list_price: number
    is_active: boolean
    created_at: string
    updated_at: string
}

export interface InventoryMovement {
    id: string
    variant_id: string
    movement_type: 'in' | 'out' | 'adjustment'
    quantity: number
    reason: string
    reference_type?: string
    reference_id?: string
    notes?: string
    stock_before: number
    stock_after: number
    created_by?: string
    created_at: string
}

export interface DesignAsset {
    id: string
    code: string
    name: string
    description?: string
    image_url: string
    file_size?: number
    dimensions?: string
    tags?: string[]
    created_by?: string
    created_at: string
    updated_at: string
}

export interface Client {
    id: string
    code: string
    name: string
    phone?: string
    email?: string
    city?: string
    address?: string
    document_type?: string
    document_number?: string
    notes?: string
    created_by?: string
    created_at: string
    updated_at: string
}

export interface Order {
    id: string
    order_number: string
    client_id?: string
    store_id?: string
    seller_id?: string
    status: string
    subtotal: number
    discount_amount: number
    tax_amount: number
    total: number
    notes?: string
    created_at: string
    updated_at: string
}

export interface OrderItem {
    id: string
    order_id: string
    variant_id?: string
    design_id?: string
    quantity: number
    list_price: number
    discount_percent: number
    final_price: number
    line_total: number
    notes?: string
    created_at: string
}

export interface Payment {
    id: string
    order_id: string
    payment_method: string
    amount: number
    reference_number?: string
    notes?: string
    created_at: string
}

// Production Module - Extended Order with Joins
export interface ProductionOrder {
    id: string
    order_number: string
    client_id: string
    client_name: string
    client_address?: string
    client_phone?: string
    current_status_id?: string
    current_status_label?: string
    current_status_color?: string
    status: string // Legacy field
    total: number
    notes?: string
    created_at: string
    items: ProductionOrderItem[]
    // Dispatch fields
    packages_count?: number
    carrier?: string
    tracking_number?: string
    freight_cost?: number
    dispatch_status?: string
    dispatched_at?: string
    received_at?: string
}

export interface ProductionOrderItem {
    id: string
    order_id: string
    variant_id: string
    variant_sku: string
    product_name: string
    variant_attributes: Record<string, string>
    design_id?: string
    design_name?: string
    design_code?: string
    design_image_url?: string
    quantity: number
    final_price: number
    line_total: number
}

export interface ProductionTask {
    id: string
    order_item_id: string
    status: 'pending' | 'in_progress' | 'ready'
    assigned_to?: string
    started_at?: string
    completed_at?: string
    notes?: string
    created_at: string
    updated_at: string
}

export interface DispatchRecord {
    id: string
    order_id: string
    courier?: string
    tracking_number?: string
    shipping_cost: number
    shipped_at: string
    delivered_at?: string
    recipient_name?: string
    recipient_phone?: string
    recipient_address?: string
    notes?: string
    created_by?: string
    created_at: string
}

// UI Types
export interface CartItem {
    variant_id: string
    product_name: string
    variant_attributes: Record<string, string>
    sku: string
    design_id?: string
    design_code?: string
    design_name?: string
    quantity: number
    list_price: number
    discount_percent: number
    final_price: number
    line_total: number
}

export interface PaymentItem {
    method: string
    amount: number
    reference?: string
}
