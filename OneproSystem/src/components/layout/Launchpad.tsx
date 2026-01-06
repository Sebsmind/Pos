import { motion } from 'framer-motion'
import { useNavigate } from 'react-router-dom'
import {
    ShoppingCart,
    Package,
    Image,
    Factory,
    Truck,
    LayoutDashboard,
    FileText,
    Settings,
} from 'lucide-react'
import { useUIStore } from '@/store/uiStore'

const modules = [
    {
        id: 'pos',
        name: 'POS & Ventas',
        description: 'Punto de venta y gestión de pedidos',
        icon: ShoppingCart,
        color: 'from-indigo-500 to-purple-600',
        path: '/pos',
    },
    {
        id: 'inventory',
        name: 'Inventario',
        description: 'Productos, variantes y stock',
        icon: Package,
        color: 'from-blue-500 to-cyan-600',
        path: '/inventory',
    },
    {
        id: 'assets',
        name: 'Diseños',
        description: 'Catálogo de assets digitales',
        icon: Image,
        color: 'from-violet-500 to-purple-600',
        path: '/assets',
    },
    {
        id: 'production',
        name: 'Producción',
        description: 'Comandas y workflow',
        icon: Factory,
        color: 'from-amber-500 to-orange-600',
        path: '/production',
    },
    {
        id: 'dispatch',
        name: 'Despacho',
        description: 'Envíos y logística',
        icon: Truck,
        color: 'from-emerald-500 to-teal-600',
        path: '/dispatch',
    },
    {
        id: 'dashboard',
        name: 'Dashboard',
        description: 'Métricas y analíticas',
        icon: LayoutDashboard,
        color: 'from-pink-500 to-rose-600',
        path: '/dashboard',
    },
    {
        id: 'reports',
        name: 'Reportes',
        description: 'Informes y comisiones',
        icon: FileText,
        color: 'from-slate-600 to-slate-800',
        path: '/reports',
    },
    {
        id: 'settings',
        name: 'Configuración',
        description: 'Roles, permisos y ajustes',
        icon: Settings,
        color: 'from-gray-500 to-gray-700',
        path: '/settings',
    },
]

export default function Launchpad() {
    const navigate = useNavigate()
    const setCurrentModule = useUIStore((state) => state.setCurrentModule)

    const handleModuleClick = (module: typeof modules[0]) => {
        setCurrentModule(module.id)
        navigate(module.path)
    }

    return (
        <div className="min-h-screen bg-gradient-to-br from-slate-50 to-slate-100 p-8">
            <div className="max-w-7xl mx-auto">
                {/* Header */}
                <motion.div
                    initial={{ opacity: 0, y: -20 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.4 }}
                    className="text-center mb-12"
                >
                    <h1 className="text-5xl font-bold text-slate-900 mb-4">
                        OnePro System
                    </h1>
                    <p className="text-xl text-slate-600">
                        ERP & POS para Textiles y Estampados DTF
                    </p>
                </motion.div>

                {/* Module Grid */}
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
                    {modules.map((module, index) => {
                        const Icon = module.icon
                        return (
                            <motion.div
                                key={module.id}
                                initial={{ opacity: 0, y: 20 }}
                                animate={{ opacity: 1, y: 0 }}
                                transition={{ duration: 0.4, delay: index * 0.05 }}
                                whileHover={{ scale: 1.02, y: -5 }}
                                whileTap={{ scale: 0.98 }}
                                onClick={() => handleModuleClick(module)}
                                className="module-card group cursor-pointer overflow-hidden relative"
                            >
                                {/* Gradient Background */}
                                <div
                                    className={`absolute inset-0 bg-gradient-to-br ${module.color} opacity-0 group-hover:opacity-10 transition-opacity duration-300`}
                                />

                                {/* Content */}
                                <div className="relative z-10">
                                    <div
                                        className={`w-14 h-14 rounded-[0.75rem] bg-gradient-to-br ${module.color} flex items-center justify-center mb-4 group-hover:shadow-lg transition-shadow duration-300`}
                                    >
                                        <Icon className="w-7 h-7 text-white" />
                                    </div>

                                    <h3 className="text-xl font-semibold text-slate-900 mb-2">
                                        {module.name}
                                    </h3>
                                    <p className="text-sm text-slate-600">{module.description}</p>
                                </div>

                                {/* Hover Indicator */}
                                <motion.div
                                    className="absolute bottom-0 left-0 right-0 h-1 bg-gradient-to-r from-transparent via-primary to-transparent opacity-0 group-hover:opacity-100"
                                    initial={{ scaleX: 0 }}
                                    whileHover={{ scaleX: 1 }}
                                    transition={{ duration: 0.3 }}
                                />
                            </motion.div>
                        )
                    })}
                </div>

                {/* Footer Info */}
                <motion.div
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    transition={{ duration: 0.4, delay: 0.5 }}
                    className="mt-16 text-center"
                >
                    <p className="text-sm text-slate-500">
                        Selecciona un módulo para comenzar
                    </p>
                </motion.div>
            </div>
        </div>
    )
}
