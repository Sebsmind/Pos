import { ReactNode } from 'react'
import { X } from 'lucide-react'
import { motion } from 'framer-motion'
import { Button } from '@/components/ui/Button'
import { useDashboardStore } from '@/store/dashboardStore'
import { cn } from '@/lib/utils'

interface DashboardWidgetProps {
    id: string
    children: ReactNode
    className?: string
}

export default function DashboardWidget({ id, children, className = '' }: DashboardWidgetProps) {
    const { isEditMode, removeWidget } = useDashboardStore()

    return (
        <motion.div
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            className={cn(
                'group relative bg-white rounded-3xl shadow-sm border border-slate-100 h-full w-full overflow-hidden transition-all duration-200',
                isEditMode && 'hover:shadow-lg hover:scale-[1.02] cursor-grab active:cursor-grabbing drag-handle',
                className
            )}
        >
            {/* Remove Widget Button (Edit Mode Only) */}
            {isEditMode && (
                <Button
                    size="icon"
                    variant="ghost"
                    className="absolute top-3 right-3 h-6 w-6 opacity-0 group-hover:opacity-100 transition-opacity text-slate-400 hover:text-red-500 z-10"
                    onClick={() => removeWidget(id)}
                >
                    <X className="w-3.5 h-3.5" />
                </Button>
            )}

            {/* Content */}
            <div className="h-full w-full flex flex-col p-6">
                {children}
            </div>
        </motion.div>
    )
}
