import { useState, useEffect } from 'react'
import { Truck, TrendingUp, TrendingDown } from 'lucide-react'
import { supabase } from '@/lib/supabase'
import { useDashboardStore } from '@/store/dashboardStore'
import { formatCurrency } from '@/lib/utils'
import DashboardWidget from '../DashboardWidget'

interface EfficiencyData {
    current: number
    previous: number
    change: number
    trend: 'up' | 'down' | 'neutral'
}

interface KPICardProps {
    widgetId: string
}

export default function KPIEfficiencyCard({ widgetId }: KPICardProps) {
    const { config } = useDashboardStore()
    const widget = config.widgets.find(w => w.id === widgetId)
    const [data, setData] = useState<EfficiencyData | null>(null)
    const [loading, setLoading] = useState(true)

    useEffect(() => {
        loadEfficiencyData()

        // Set up refresh interval if configured
        const refreshInterval = widget?.config?.refreshInterval
        if (refreshInterval && refreshInterval > 0) {
            const interval = setInterval(loadEfficiencyData, refreshInterval * 1000)
            return () => clearInterval(interval)
        }
    }, [config.globalFilters, widget?.config])

    const loadEfficiencyData = async () => {
        setLoading(true)
        try {
            const { dateRange } = config.globalFilters

            // Current period average shipping cost
            let currentQuery = supabase
                .from('dispatch_records')
                .select('shipping_cost')

            if (dateRange?.start && dateRange?.end) {
                currentQuery = currentQuery
                    .gte('created_at', `${dateRange.start}T00:00:00`)
                    .lte('created_at', `${dateRange.end}T23:59:59`)
            }

            const { data: currentRecords, error: currentError } = await currentQuery

            if (currentError) throw currentError

            const currentAvg = currentRecords && currentRecords.length > 0
                ? currentRecords.reduce((sum, record) => sum + (record.shipping_cost || 0), 0) / currentRecords.length
                : 0

            // Previous period average shipping cost
            let previousAvg = 0
            if (dateRange?.start && dateRange?.end) {
                const startDate = new Date(dateRange.start)
                const endDate = new Date(dateRange.end)
                const periodLength = endDate.getTime() - startDate.getTime()

                const previousStart = new Date(startDate.getTime() - periodLength)
                const previousEnd = new Date(startDate.getTime() - 1)

                const { data: previousRecords } = await supabase
                    .from('dispatch_records')
                    .select('shipping_cost')
                    .gte('created_at', previousStart.toISOString())
                    .lte('created_at', previousEnd.toISOString())

                previousAvg = previousRecords && previousRecords.length > 0
                    ? previousRecords.reduce((sum, record) => sum + (record.shipping_cost || 0), 0) / previousRecords.length
                    : 0
            }

            // Calculate change percentage (for shipping cost, down is good!)
            const change = previousAvg > 0
                ? ((currentAvg - previousAvg) / previousAvg) * 100
                : 0

            // Inverted trend logic: lower cost is better (up trend)
            const trend = change < 0 ? 'up' : change > 0 ? 'down' : 'neutral'

            setData({
                current: currentAvg,
                previous: previousAvg,
                change: Math.abs(change),
                trend,
            })
        } catch (error) {
            console.error('Error loading efficiency data:', error)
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

    const title = widget?.config?.customTitle || 'Costo Promedio Envío'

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
                        {/* Icon */}
                        <div className="bg-orange-500/5 p-2.5 rounded-2xl">
                            <Truck className="w-6 h-6 text-orange-500" />
                        </div>

                        {/* Metric */}
                        <p className="text-4xl font-bold text-slate-900">
                            {formatCurrency(data?.current || 0)}
                        </p>

                        {/* Trend (inverted: lower is better) */}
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
