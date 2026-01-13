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
    Plus,
    List,
    Activity,
} from 'lucide-react'
import { cn } from '@/lib/utils'

// Perfect 3x3 symmetry around center POS button
const leftItems = [
    { id: 'home', icon: Home, label: 'Inicio', path: '/' },
    {
        id: 'inventory',
        icon: Package,
        label: 'Inventario',
        path: '/inventory',
        subMenu: [
            { label: 'Listado', icon: List, path: '/inventory' },
            { label: 'Nuevo Producto', icon: Plus, path: '/inventory?action=create' },
            { label: 'Diseños', icon: Image, path: '/inventory?view=designs' },
            { label: 'Kardex', icon: Activity, path: '/inventory?view=kardex' },
        ]
    },
    { id: 'production', icon: Factory, label: 'Producción', path: '/production' },
]

const centerItem = { id: 'pos', icon: ShoppingCart, label: 'POS', path: '/pos' }

const rightItems = [
    { id: 'dispatch', icon: Truck, label: 'Despacho', path: '/dispatch' },
    { id: 'dashboard', icon: LayoutDashboard, label: 'Dashboard', path: '/dashboard' },
    { id: 'reports', icon: FileText, label: 'Reportes', path: '/reports' },
]

export default function Dock() {
    const navigate = useNavigate()
    const location = useLocation()
    const [hoveredItem, setHoveredItem] = useState<string | null>(null)
    const [isDockHovered, setIsDockHovered] = useState(false)

    // Don't show dock on home page
    if (location.pathname === '/') {
        return null
    }

    const handleItemClick = (item: any) => {
        navigate(item.path)
    }

    const handleSubMenuClick = (path: string) => {
        navigate(path)
        setHoveredItem(null)
    }

    const renderDockItem = (item: any, isCenter = false) => {
        const Icon = item.icon
        const isActive = location.pathname === item.path || (item.path !== '/' && location.pathname.startsWith(item.path))
        const isHovered = hoveredItem === item.id

        return (
            <div key={item.id} className="relative">
                <motion.button
                    whileHover={{ scale: 1.1, y: -4 }}
                    whileTap={{ scale: 0.95 }}
                    transition={{ type: "spring", stiffness: 400, damping: 30 }}
                    onMouseEnter={() => setHoveredItem(item.id)}
                    onMouseLeave={() => setHoveredItem(null)}
                    onClick={() => handleItemClick(item)}
                    className={cn(
                        'relative flex flex-col items-center justify-center gap-0.5 transition-all duration-200',
                        isCenter
                            ? 'w-20 h-20 rounded-2xl -mt-16 ring-[6px] ring-white/80 shadow-xl shadow-primary/40 z-50'
                            : 'w-16 h-16 rounded-xl',
                        isActive
                            ? 'bg-primary text-white shadow-lg shadow-primary/30'
                            : 'text-slate-600 hover:bg-white/50'
                    )}
                >
                    <Icon className={isCenter ? 'w-7 h-7' : 'w-5 h-5'} />
                    <span className={cn(
                        "font-medium leading-none mt-0.5 w-full text-center whitespace-nowrap",
                        isCenter ? "text-[10px]" : "text-[10px]"
                    )}>
                        {item.label}
                    </span>
                </motion.button>

                {/* Sub-menu Popover - Only render if sub-menu exists */}
                {item.subMenu && item.subMenu.length > 0 && (
                    <AnimatePresence>
                        {isHovered && (
                            <motion.div
                                initial={{ opacity: 0, y: 10, x: "-50%" }}
                                animate={{ opacity: 1, y: 0, x: "-50%" }}
                                exit={{ opacity: 0, y: 10, x: "-50%" }}
                                transition={{ type: "spring", stiffness: 400, damping: 30 }}
                                className="absolute bottom-full left-1/2 mb-3 bg-white/95 backdrop-blur-md rounded-xl shadow-xl border border-white/40 py-2 min-w-[180px] z-50"
                                onMouseEnter={() => setHoveredItem(item.id)}
                                onMouseLeave={() => setHoveredItem(null)}
                            >
                                {/* Arrow pointer */}
                                <div className="absolute top-full left-1/2 -translate-x-1/2 -mt-2 w-3 h-3 bg-white/95 border-b border-r border-white/40 rotate-45" />

                                {item.subMenu.map((subItem: any) => {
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
    }

    return (
        <motion.div
            initial={{ y: 100, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            transition={{ type: "spring", stiffness: 400, damping: 30 }}
            className="fixed bottom-4 left-0 right-0 mx-auto w-fit z-50"
            onMouseEnter={() => setIsDockHovered(true)}
            onMouseLeave={() => setIsDockHovered(false)}
        >
            <motion.div
                animate={{
                    opacity: isDockHovered ? 1 : 0.4,
                    scale: isDockHovered ? 1 : 0.9,
                    y: isDockHovered ? 0 : 20,
                }}
                transition={{ type: "spring", stiffness: 400, damping: 30 }}
                style={{
                    backdropFilter: isDockHovered ? 'blur(16px)' : 'blur(2px)',
                }}
                className={cn(
                    "rounded-2xl px-8 py-2 shadow-2xl border border-white/40 transition-colors duration-300",
                    isDockHovered ? "bg-white/70" : "bg-white/40"
                )}
            >
                <div className="flex items-end gap-4">
                    {/* Left satellite items (3) */}
                    {leftItems.map((item) => renderDockItem(item, false))}

                    {/* Center hero POS button - pops dramatically out of the dock */}
                    {renderDockItem(centerItem, true)}

                    {/* Right satellite items (3) */}
                    {rightItems.map((item) => renderDockItem(item, false))}
                </div>
            </motion.div>
        </motion.div>
    )
}
