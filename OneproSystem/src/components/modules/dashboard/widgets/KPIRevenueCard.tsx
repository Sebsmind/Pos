import { useState, useEffect } from 'react'
import { DollarSign, TrendingUp, TrendingDown } from 'lucide-react'
import { supabase } from '@/lib/supabase'
import { useDashboardStore } from '@/store/dashboardStore'
import { formatCurrency } from '@/lib/utils'
import DashboardWidget from '../DashboardWidget'

interface RevenueData {
    current: number
    previous: number
    change: number
    trend: 'up' | 'down' | 'neutral'
}

interface KPICardProps {
    widgetId: string
}

export default function KPIRevenueCard({ widgetId }: KPICardProps) {
    const { config } = useDashboardStore()
    const widget = config.widgets.find(w => w.id === widgetId)
    const [data, setData] = useState<RevenueData | null>(null)
    const [loading, setLoading] = useState(true)

    useEffect(() => {
        loadRevenueData()

        // Set up refresh interval if configured
        const refreshInterval = widget?.config?.refreshInterval
        if (refreshInterval && refreshInterval > 0) {
            const interval = setInterval(loadRevenueData, refreshInterval * 1000)
            return () => clearInterval(interval)
        }
    }, [config.globalFilters, widget?.config])

    const loadRevenueData = async () => {
        setLoading(true)
        try {
            const { dateRange } = config.globalFilters

            // Current period revenue
            let currentQuery = supabase
                .from('orders')
                .select('total')

            if (dateRange?.start && dateRange?.end) {
                currentQuery = currentQuery
                    .gte('created_at', `${dateRange.start}T00:00:00`)
                    .lte('created_at', `${dateRange.end}T23:59:59`)
            }

            const { data: currentOrders, error: currentError } = await currentQuery

            if (currentError) throw currentError

            const currentTotal = currentOrders?.reduce((sum, order) => sum + (order.total || 0), 0) || 0

            // Previous period revenue (for comparison)
            let previousTotal = 0
            if (dateRange?.start && dateRange?.end) {
                const startDate = new Date(dateRange.start)
                const endDate = new Date(dateRange.end)
                const periodLength = endDate.getTime() - startDate.getTime()

                const previousStart = new Date(startDate.getTime() - periodLength)
                const previousEnd = new Date(startDate.getTime() - 1)

                const { data: previousOrders } = await supabase
                    .from('orders')
                    .select('total')
                    .gte('created_at', previousStart.toISOString())
                    .lte('created_at', previousEnd.toISOString())

                previousTotal = previousOrders?.reduce((sum, order) => sum + (order.total || 0), 0) || 0
            }

            // Calculate change percentage
            const change = previousTotal > 0
                ? ((currentTotal - previousTotal) / previousTotal) * 100
                : 0

            const trend = change > 0 ? 'up' : change < 0 ? 'down' : 'neutral'

            setData({
                current: currentTotal,
                previous: previousTotal,
                change: Math.abs(change),
                trend,
            })
        } catch (error) {
            console.error('Error loading revenue data:', error)
            setData({
                current: 0,
                previous: 0,
                change: 0,
                trend: 'neutral',
            })
        } finally {
            setLoading(false)
        }
    }

    const title = widget?.config?.customTitle || 'Ventas Totales'

    return (
        <DashboardWidget id={widgetId}>
            {loading ? (
                <div className="flex items-center justify-center h-full">
                    <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary"></div>
                </div>
            ) : (
                <div className="h-full flex flex-col justify-between gap-3">
                    {/* Title */}
                    <h3 className="text-sm font-semibold text-slate-600">{title}</h3>

                    {/* Main Content */}
                    <div className="flex-1 flex flex-col items-center justify-center gap-3 min-h-0">
                        {/* Icon - subtle */}
                        <div className="bg-primary/5 p-2.5 rounded-2xl">
                            <DollarSign className="w-6 h-6 text-primary" />
                        </div>

                        {/* Metric - THE HERO */}
                        <p className="text-4xl font-bold text-slate-900">
                            {formatCurrency(data?.current || 0)}
                        </p>

                        {/* Trend - compact */}
                        {data && data.previous > 0 && (
                            <div className="flex items-center gap-1.5">
                                {data.trend === 'up' ? (
                                    <TrendingUp className="w-4 h-4 text-green-500" />
                                ) : data.trend === 'down' ? (
                                    <TrendingDown className="w-4 h-4 text-red-500" />
                                ) : null}
                                <span className={`text-sm font-medium ${data.trend === 'up' ? 'text-green-500' :
                                    data.trend === 'down' ? 'text-red-500' :
                                        'text-slate-500'
                                    }`}>
                                    {data.change.toFixed(1)}%
                                </span>
                            </div>
                        )}
                    </div>

                    {/* Footer */}
                    <p className="text-xs text-slate-400 text-center truncate">
                        Anterior: {formatCurrency(data?.previous || 0)}
                    </p>
                </div>
            )}
        </DashboardWidget>
    )
}
