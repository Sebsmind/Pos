import { motion, AnimatePresence } from 'framer-motion'
import { useNavigate, useLocation } from 'react-router-dom'
import { useState } from 'react'
import {
    Home,
    ShoppingCart,
    Package,
    Image,
    Factory,
    Truck,
    LayoutDashboard,
    FileText,
    Settings,
    Plus,
    List,
    Activity,
    History,
} from 'lucide-react'
import { cn } from '@/lib/utils'

const dockItems = [
    { id: 'home', icon: Home, label: 'Inicio', path: '/' },
    {
        id: 'pos',
        icon: ShoppingCart,
        label: 'POS',
        path: '/pos',
        subMenu: [
            { label: 'Nueva Venta', icon: Plus, path: '/pos' },
            { label: 'Historial', icon: History, path: '/pos?view=history' },
        ]
    },
    {
        id: 'inventory',
        icon: Package,
        label: 'Inventario',
        path: '/inventory',
        subMenu: [
            { label: 'Listado', icon: List, path: '/inventory' },
            { label: 'Nuevo Producto', icon: Plus, path: '/inventory?action=create' },
            { label: 'Kardex', icon: Activity, path: '/inventory?view=kardex' },
        ]
    },
    { id: 'assets', icon: Image, label: 'Diseños', path: '/assets' },
    { id: 'production', icon: Factory, label: 'Producción', path: '/production' },
    { id: 'dispatch', icon: Truck, label: 'Despacho', path: '/dispatch' },
    { id: 'dashboard', icon: LayoutDashboard, label: 'Dashboard', path: '/dashboard' },
    { id: 'reports', icon: FileText, label: 'Reportes', path: '/reports' },
    { id: 'settings', icon: Settings, label: 'Config', path: '/settings' },
]

export default function Dock() {
    const navigate = useNavigate()
    const location = useLocation()
    const [hoveredItem, setHoveredItem] = useState<string | null>(null)

    // Don't show dock on home page
    if (location.pathname === '/') {
        return null
    }

    const handleItemClick = (item: typeof dockItems[0]) => {
        navigate(item.path)
    }

    const handleSubMenuClick = (path: string) => {
        navigate(path)
        setHoveredItem(null)
    }

    return (
        <motion.div
            initial={{ x: 100, opacity: 0 }}
            animate={{ x: 0, opacity: 1 }}
            transition={{ duration: 0.4, delay: 0.2 }}
            className="fixed bottom-6 right-6 z-50"
        >
            <div className="bg-white/60 backdrop-blur-md rounded-[1rem] p-3 shadow-xl border border-white/40">
                <div className="flex items-center gap-2">
                    {dockItems.map((item, index) => {
                        const Icon = item.icon
                        const isActive = location.pathname === item.path
                        const isHovered = hoveredItem === item.id

                        return (
                            <div key={item.id} className="relative">
                                <motion.button
                                    initial={{ scale: 0 }}
                                    animate={{ scale: 1 }}
                                    transition={{ duration: 0.2, delay: index * 0.03 }}
                                    whileHover={{ scale: 1.2, y: -8 }}
                                    whileTap={{ scale: 0.95 }}
                                    onMouseEnter={() => setHoveredItem(item.id)}
                                    onMouseLeave={() => setHoveredItem(null)}
                                    onClick={() => handleItemClick(item)}
                                    className={cn(
                                        'relative w-12 h-12 rounded-[0.75rem] flex items-center justify-center transition-all duration-200',
                                        isActive
                                            ? 'bg-primary text-primary-foreground shadow-lg shadow-primary/40'
                                            : 'bg-white/50 text-slate-700 hover:bg-white/80'
                                    )}
                                >
                                    <Icon className="w-5 h-5" />

                                    {/* Active Indicator */}
                                    {isActive && (
                                        <motion.div
                                            layoutId="activeIndicator"
                                            className="absolute -bottom-1 left-1/2 -translate-x-1/2 w-1 h-1 rounded-full bg-primary"
                                            transition={{ type: 'spring', stiffness: 300, damping: 30 }}
                                        />
                                    )}
                                </motion.button>

                                {/* Tooltip - Only show if no submenu */}
                                {!item.subMenu && (
                                    <AnimatePresence>
                                        {isHovered && (
                                            <motion.div
                                                initial={{ opacity: 0, y: 10, x: "-50%" }}
                                                animate={{ opacity: 1, y: 0, x: "-50%" }}
                                                exit={{ opacity: 0, y: 10, x: "-50%" }}
                                                transition={{ duration: 0.15 }}
                                                className="absolute bottom-full left-1/2 mb-3 px-2 py-1 bg-slate-900 text-white text-xs rounded-md whitespace-nowrap pointer-events-none"
                                            >
                                                {item.label}
                                                <div className="absolute top-full left-1/2 -translate-x-1/2 -mt-1 w-2 h-2 bg-slate-900 rotate-45" />
                                            </motion.div>
                                        )}
                                    </AnimatePresence>
                                )}

                                {/* Sub-menu Popover - Only render if sub-menu exists */}
                                {item.subMenu && item.subMenu.length > 0 && (
                                    <AnimatePresence>
                                        {isHovered && (
                                            <motion.div
                                                initial={{ opacity: 0, y: 10, x: "-50%" }}
                                                animate={{ opacity: 1, y: 0, x: "-50%" }}
                                                exit={{ opacity: 0, y: 10, x: "-50%" }}
                                                transition={{ duration: 0.2 }}
                                                className="absolute bottom-full left-1/2 mb-3 bg-white/95 backdrop-blur-md rounded-[0.75rem] shadow-xl border border-white/40 py-2 min-w-[180px]"
                                                onMouseEnter={() => setHoveredItem(item.id)}
                                                onMouseLeave={() => setHoveredItem(null)}
                                            >
                                                {/* Arrow pointer */}
                                                <div className="absolute top-full left-1/2 -translate-x-1/2 -mt-2 w-3 h-3 bg-white/95 border-b border-r border-white/40 rotate-45" />

                                                {item.subMenu.map((subItem) => {
                                                    const SubIcon = subItem.icon
                                                    return (
                                                        <button
                                                            key={subItem.path}
                                                            onClick={(e) => {
                                                                e.stopPropagation()
                                                                handleSubMenuClick(subItem.path)
                                                            }}
                                                            className="w-full px-4 py-2 flex items-center gap-3 hover:bg-primary/10 transition-colors text-left"
                                                        >
                                                            <SubIcon className="w-4 h-4 text-slate-600" />
                                                            <span className="text-sm text-slate-900">{subItem.label}</span>
                                                        </button>
                                                    )
                                                })}
                                            </motion.div>
                                        )}
                                    </AnimatePresence>
                                )}
                            </div>
                        )
                    })}
                </div>
            </div>
        </motion.div>
    )
}
