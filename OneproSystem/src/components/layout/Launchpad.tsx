import { motion, AnimatePresence } from 'framer-motion'
import { useNavigate } from 'react-router-dom'
import { useState } from 'react'
import {
    ShoppingCart,
    Package,
    Image,
    Factory,
    Truck,
    LayoutDashboard,
    FileText,
    Settings,
    Search,
    User,
    TrendingUp,
    Clock,
    XCircle,
} from 'lucide-react'
import { useUIStore } from '@/store/uiStore'
import { useAuthStore } from '@/store/authStore'

const modules = [
    {
        id: 'pos',
        name: 'Ventas',
        icon: ShoppingCart,
        gradient: 'from-indigo-500 to-purple-600',
        path: '/pos',
    },
    {
        id: 'inventory',
        name: 'Inventario',
        icon: Package,
        gradient: 'from-blue-500 to-cyan-600',
        path: '/inventory',
    },
    {
        id: 'designs',
        name: 'Diseños',
        icon: Image,
        gradient: 'from-violet-500 to-purple-600',
        path: '/inventory?view=designs',
    },
    {
        id: 'production',
        name: 'Producción',
        icon: Factory,
        gradient: 'from-orange-500 to-red-600',
        path: '/production',
    },
    {
        id: 'dispatch',
        name: 'Despacho',
        icon: Truck,
        gradient: 'from-emerald-500 to-teal-600',
        path: '/dispatch',
    },
    {
        id: 'dashboard',
        name: 'Dashboard',
        icon: LayoutDashboard,
        gradient: 'from-pink-500 to-rose-600',
        path: '/dashboard',
    },
    {
        id: 'reports',
        name: 'Reportes',
        icon: FileText,
        gradient: 'from-slate-600 to-slate-800',
        path: '/reports',
    },
    {
        id: 'settings',
        name: 'Configuración',
        icon: Settings,
        gradient: 'from-gray-500 to-gray-700',
        path: '/settings',
    },
]

export default function Launchpad() {
    const navigate = useNavigate()
    const setCurrentModule = useUIStore((state) => state.setCurrentModule)
    const user = useAuthStore((state) => state.user)
    const [searchQuery, setSearchQuery] = useState('')
    const [showUserCard, setShowUserCard] = useState(false)

    const handleModuleClick = (module: typeof modules[0]) => {
        setCurrentModule(module.id)
        navigate(module.path)
    }

    const filteredModules = modules.filter((module) =>
        module.name.toLowerCase().includes(searchQuery.toLowerCase())
    )

    // Mock user stats
    const userStats = {
        name: user?.email?.split('@')[0] || 'Admin User',
        role: 'Manager',
        sales: '$1.2M',
        pending: 5,
        cancelled: 0,
    }

    return (
        <div className="min-h-screen bg-[radial-gradient(ellipse_at_center,_var(--tw-gradient-stops))] from-white via-slate-50 to-slate-200 p-8 md:p-12">
            <div className="max-w-7xl mx-auto">
                {/* Header - Title Left, Search Center, User Right */}
                <motion.div
                    initial={{ opacity: 0, y: -20 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.3 }}
                    className="flex items-center justify-between mb-12"
                >
                    {/* Title - Left */}
                    <div>
                        <h1 className="text-3xl md:text-4xl font-bold text-slate-900">
                            TBLCO POS
                        </h1>
                        <p className="text-sm text-slate-600 mt-1">
                            Sistema de gestión
                        </p>
                    </div>

                    {/* Search - Center */}
                    <div className="absolute left-1/2 -translate-x-1/2">
                        <div className="relative w-80">
                            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
                            <input
                                type="text"
                                placeholder="Buscar módulos..."
                                value={searchQuery}
                                onChange={(e) => setSearchQuery(e.target.value)}
                                className="w-full h-10 pl-10 pr-4 bg-white/60 backdrop-blur-sm border border-slate-200 rounded-full text-slate-700 text-sm placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-primary/30 focus:bg-white transition-all duration-200 shadow-sm"
                            />
                        </div>
                    </div>

                    {/* User Profile - Right */}
                    <div
                        className="relative"
                        onMouseEnter={() => setShowUserCard(true)}
                        onMouseLeave={() => setShowUserCard(false)}
                    >
                        <div className="w-10 h-10 bg-white shadow-md border border-slate-200 rounded-2xl flex items-center justify-center cursor-pointer hover:shadow-lg transition-all duration-200">
                            <User className="w-5 h-5 text-slate-600" />
                        </div>

                        {/* User Stats Hover Card */}
                        <AnimatePresence>
                            {showUserCard && (
                                <motion.div
                                    initial={{ opacity: 0, y: 10, scale: 0.95 }}
                                    animate={{ opacity: 1, y: 0, scale: 1 }}
                                    exit={{ opacity: 0, y: 10, scale: 0.95 }}
                                    transition={{ duration: 0.2 }}
                                    className="absolute top-12 right-0 w-72 bg-white/90 backdrop-blur-xl border border-slate-200 rounded-2xl p-4 shadow-2xl z-50"
                                >
                                    {/* Header */}
                                    <div className="mb-3 pb-3 border-b border-slate-200">
                                        <h4 className="text-slate-900 font-semibold text-base break-words">{userStats.name}</h4>
                                        <p className="text-slate-600 text-sm">{userStats.role}</p>
                                    </div>

                                    {/* Stats Grid */}
                                    <div className="grid grid-cols-3 gap-2">
                                        <div className="text-center p-2 bg-slate-50 rounded-xl border border-slate-100">
                                            <TrendingUp className="w-4 h-4 text-emerald-600 mx-auto mb-1" />
                                            <p className="text-slate-900 text-sm font-semibold break-words">{userStats.sales}</p>
                                            <p className="text-slate-600 text-xs whitespace-normal">Ventas</p>
                                        </div>
                                        <div className="text-center p-2 bg-slate-50 rounded-xl border border-slate-100">
                                            <Clock className="w-4 h-4 text-amber-600 mx-auto mb-1" />
                                            <p className="text-slate-900 text-sm font-semibold">{userStats.pending}</p>
                                            <p className="text-slate-600 text-xs whitespace-normal">Pendientes</p>
                                        </div>
                                        <div className="text-center p-2 bg-slate-50 rounded-xl border border-slate-100">
                                            <XCircle className="w-4 h-4 text-slate-400 mx-auto mb-1" />
                                            <p className="text-slate-900 text-sm font-semibold">{userStats.cancelled}</p>
                                            <p className="text-slate-600 text-xs whitespace-normal">Cancelados</p>
                                        </div>
                                    </div>
                                </motion.div>
                            )}
                        </AnimatePresence>
                    </div>
                </motion.div>

                {/* iOS/macOS App Grid */}
                <div className="grid grid-cols-4 md:grid-cols-6 lg:grid-cols-8 gap-8 md:gap-10">
                    {filteredModules.map((module, index) => {
                        const Icon = module.icon
                        return (
                            <motion.div
                                key={module.id}
                                initial={{ opacity: 0, scale: 0.8 }}
                                animate={{ opacity: 1, scale: 1 }}
                                transition={{
                                    duration: 0.3,
                                    delay: index * 0.03,
                                    type: 'spring',
                                    stiffness: 200,
                                }}
                                whileHover={{ scale: 1.1 }}
                                whileTap={{ scale: 0.95 }}
                                onClick={() => handleModuleClick(module)}
                                className="flex flex-col items-center cursor-pointer group"
                            >
                                {/* App Icon - Squircle with Gradient */}
                                <div className={`w-20 h-20 bg-gradient-to-br ${module.gradient} rounded-[1.75rem] shadow-lg group-hover:shadow-2xl flex items-center justify-center transition-all duration-300 mb-3`}>
                                    <Icon className="w-10 h-10 text-white" />
                                </div>

                                {/* App Label - Below Icon */}
                                <p className="text-slate-700 font-medium text-sm text-center max-w-[80px] leading-tight">
                                    {module.name}
                                </p>
                            </motion.div>
                        )
                    })}
                </div>

                {/* Empty State */}
                {filteredModules.length === 0 && (
                    <motion.div
                        initial={{ opacity: 0 }}
                        animate={{ opacity: 1 }}
                        className="text-center py-20"
                    >
                        <p className="text-slate-400 text-lg">
                            No se encontraron módulos
                        </p>
                    </motion.div>
                )}
            </div>
        </div>
    )
}
