# OnePro System - ERP & POS para Textiles y DTF

Sistema ERP & POS completo para negocios de textiles y estampados DTF (Direct to Film).

## 🚀 Características

- **Módulo POS (Punto de Venta)**: Completamente funcional con carrito, clientes, split payments
- **Gestión de Inventario**: Productos con variantes dinámicas
- **Diseños Digitales**: Catálogo de assets para productos  
- **Producción**: Workflow digital de comandas
- **Despacho**: Gestión de envíos y tracking
- **Dashboard**: Métricas operacionales
- **Reportes**: Informes de ventas y comisiones
- **RBAC**: Roles y permisos dinámicos

## 🛠️ Stack Tecnológico

- **Frontend**: React 18 + Vite + TypeScript
- **Estilos**: Tailwind CSS (diseño squircle 12px radius)
- **UI**: Shadcn/UI (Radix Primitives) + Framer Motion
- **Iconos**: Lucide React
- **Backend**: Supabase (PostgreSQL + Auth + Real-time)
- **Estado**: Zustand
- **PDFs**: jsPDF + jspdf-autotable
- **Excel**: xlsx

## 📦 Instalación

### 1. Instalar Dependencias

```bash
npm install
```

### 2. Configurar Supabase

1. Crea un proyecto en [supabase.com](https://supabase.com)
2. Ejecuta el SQL schema en el SQL Editor:
   - Abre `supabase/schema.sql`
   - Copia todo el contenido
   - Pega en Supabase SQL Editor y ejecuta

3. Configura las variables de entorno:
   - Copia  `.env.local` (ya existe en el proyecto)
   - Reemplaza con tus credenciales de Supabase:

```env
VITE_SUPABASE_URL=https://tu-proyecto.supabase.co
VITE_SUPABASE_ANON_KEY=tu-anon-key
```

## 🏃 Ejecutar el Proyecto

```bash
npm run dev
```

La aplicación se abrirá en `http://localhost:5173`

## 📚 Estructura del Proyecto

```
OneproSystem/
├── src/
│   ├── components/
│   │   ├── ui/              # Componentes Shadcn/UI
│   │   ├── layout/          # Launchpad y Dock
│   │   └── modules/
│   │       └── pos/         # Componentes del POS
│   ├── pages/               # Páginas de cada módulo
│   ├── lib/                 # Utilidades y configuración
│   │   ├── supabase.ts      # Cliente Supabase
│   │   ├── types.ts         # Tipos TypeScript
│   │   └── utils.ts         # Funciones helper
│   ├── store/               # Zustand stores
│   │   ├── authStore.ts
│   │   ├── cartStore.ts
│   │   └── uiStore.ts
│   ├── App.tsx              # App principal con rutas
│   ├── main.tsx             # Entry point
│   └── index.css            # Estilos globales
├── supabase/
│   └── schema.sql           # Schema completo de BD
├── package.json
├── vite.config.ts
└── tailwind.config.js
```

## 📋 Módulos

### ✅ Módulo POS (Completo)
- Búsqueda de clientes
- Creación rápida de clientes
- Selección de tienda/marca
- Búsqueda de productos
- Carrito con control de cantidad
- Override de precios
- Descuentos por porcentaje
- Split payments (múltiples métodos de pago)
- Creación de orden
- Actualización automática de inventario
- Registro de movimientos (Kardex)

### 🚧 Otros Módulos (Scaffolding básico)
- Inventario
- Diseños Digitales
- Producción
- Despacho
- Dashboard
- Reportes
- Configuración (RBAC)

## 🎨 Diseño

El sistema utiliza un diseño **Clean Corporate Minimalist** con:
- **Squircles**: Border radius de 12px (0.75rem) en todos los elementos
- **Colores**: Deep Indigo y Violet como acentos
- **Animaciones**: Framer Motion para transiciones fluidas
- **Glassmorphism**: Efecto cristal en el Dock de navegación
- **Tipografía**: Inter font

## 🔐 Base de Datos

El schema incluye:

- **RBAC**: `profiles`, `roles`, `permissions`, `role_permissions`
- **Configuración**: `global_vars` (payment_methods, couriers, stores, statuses)
- **Inventario**: `products`, `product_variants`, `attributes`, `inventory_movements`
- **Ventas**: `clients`, `orders`, `order_items`, `payments`
- **Producción**: `production_tasks`, `dispatch_records`
- **Assets**: `design_assets`

Funciones automáticas:
- Generación de códigos (DSN-001, CLI-001, ORD-001, etc.)
- Triggers de timestamps
- RLS policies

## 🔄 Próximos Pasos

1. **Módulo de Inventario**: Wizard de creación de productos, importación Excel
2. **Módulo de Assets**: Upload y gestión de diseños
3. **Módulo de Producción**: Digital command view, mark ready
4. **Módulo de Despacho**: Generación de remisiones y etiquetas PDF
5. **Dashboard**: Kanban board con drag-and-drop
6. **Reportes**: Comisiones, exportación Excel
7. **RBAC**: Gestión de roles y permisos

## 📄 Licencia

Proyecto privado - OnePro System © 2026
