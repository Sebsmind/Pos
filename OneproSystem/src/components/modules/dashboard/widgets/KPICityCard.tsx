import { useState, useEffect } from 'react'
import { MapPin } from 'lucide-react'
import { supabase } from '@/lib/supabase'
import { useDashboardStore } from '@/store/dashboardStore'
import { formatCurrency } from '@/lib/utils'
import DashboardWidget from '../DashboardWidget'

interface CityData {
    city: string
    revenue: number
}

interface KPICardProps {
    widgetId: string
}

export default function KPICityCard({ widgetId }: KPICardProps) {
    const { config } = useDashboardStore()
    const widget = config.widgets.find(w => w.id === widgetId)
    const [data, setData] = useState<CityData | null>(null)
    const [loading, setLoading] = useState(true)

    useEffect(() => {
        loadCityData()

        // Set up refresh interval if configured
        const refreshInterval = widget?.config?.refreshInterval
        if (refreshInterval && refreshInterval > 0) {
            const interval = setInterval(loadCityData, refreshInterval * 1000)
            return () => clearInterval(interval)
        }
    }, [config.globalFilters, widget?.config])

    const loadCityData = async () => {
        setLoading(true)
        try {
            const { dateRange } = config.globalFilters

            // Fetch orders with client city data
            let query = supabase
                .from('orders')
                .select('total, clients(city)')

            if (dateRange?.start && dateRange?.end) {
                query = query
                    .gte('created_at', `${dateRange.start}T00:00:00`)
                    .lte('created_at', `${dateRange.end}T23:59:59`)
            }

            const { data: orders, error } = await query

            if (error) throw error

            // Group by city and sum revenue
            const cityRevenue: { [key: string]: number } = {}

            orders?.forEach(order => {
                const city = (order.clients as any)?.city || 'Sin Ciudad'
                const total = order.total || 0
                cityRevenue[city] = (cityRevenue[city] || 0) + total
            })

            // Find top city
            let topCity = 'Sin Ciudad'
            let maxRevenue = 0

            Object.entries(cityRevenue).forEach(([city, revenue]) => {
                if (revenue > maxRevenue) {
                    maxRevenue = revenue
                    topCity = city
                }
            })

            setData({
                city: topCity,
                revenue: maxRevenue,
            })
        } catch (error) {
            console.error('Error loading city data:', error)
            setData({
                city: 'Sin Datos',
                revenue: 0,
            })
        } finally {
            setLoading(false)
        }
    }

    const title = widget?.config?.customTitle || 'Ciudad Top'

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
                        <div className="bg-purple-500/5 p-2.5 rounded-2xl">
                            <MapPin className="w-6 h-6 text-purple-500" />
                        </div>

                        {/* City Name - Hero */}
                        <p className="text-3xl font-bold text-slate-900">
                            {data?.city || 'Sin Datos'}
                        </p>

                        {/* Revenue */}
                        <p className="text-lg font-semibold text-slate-600">
                            {formatCurrency(data?.revenue || 0)}
                        </p>
                    </div>

                    {/* Footer */}
                    <p className="text-xs text-slate-400 text-center truncate">
                        Mayor volumen de ventas
                    </p>
                </div>
            )}
        </DashboardWidget>
    )
}
