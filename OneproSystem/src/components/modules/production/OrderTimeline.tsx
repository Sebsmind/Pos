import { FileText, Settings, CheckCircle, Truck, Home } from 'lucide-react'
import type { GlobalVar } from '@/lib/types'

interface OrderTimelineProps {
    statuses: GlobalVar[]
    currentStatusId?: string
}

export default function OrderTimeline({ statuses, currentStatusId }: OrderTimelineProps) {
    const statusIcons: Record<string, any> = {
        'Creado': FileText,
        'En Producción': Settings,
        'Listo': CheckCircle,
        'Despachado': Truck,
        'Entregado': Home,
    }

    const currentIndex = statuses.findIndex(s => s.id === currentStatusId)
    const activeIndex = currentIndex >= 0 ? currentIndex : -1

    return (
        <div className="flex items-center gap-2 flex-wrap max-w-full">
            {statuses.map((status, index) => {
                const Icon = statusIcons[status.label] || FileText
                const isActive = index <= activeIndex
                const isLast = index === statuses.length - 1

                return (
                    <div key={status.id} className="flex items-center">
                        {/* Step Icon */}
                        <div
                            className={`relative flex items-center justify-center w-8 h-8 rounded-full transition-all duration-200 ${isActive
                                ? 'bg-primary text-white shadow-md'
                                : 'bg-slate-200 text-slate-400'
                                }`}
                        >
                            <Icon className="w-4 h-4" />
                        </div>

                        {/* Connecting Line */}
                        {!isLast && (
                            <div
                                className={`h-0.5 w-4 md:w-8 transition-all duration-200 ${isActive && index < activeIndex
                                    ? 'bg-primary'
                                    : 'bg-slate-200'
                                    }`}
                            />
                        )}
                    </div>
                )
            })}
        </div>
    )
}
