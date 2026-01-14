import { useState, useEffect } from 'react'
import { motion } from 'framer-motion'
import { Search, Calendar, Filter, Package, Eye, X } from 'lucide-react'
import { Input } from '@/components/ui/Input'
import { Button } from '@/components/ui/Button'
import { Badge } from '@/components/ui/Badge'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/Select'
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/Popover'
import { supabase } from '@/lib/supabase'
import { formatCurrency, formatDate } from '@/lib/utils'
import type { ProductionOrder, GlobalVar } from '@/lib/types'
import ProductionDetailModal from '@/components/modules/production/ProductionDetailModal'
import OrderTimeline from '@/components/modules/production/OrderTimeline'
import { toast } from 'sonner'

export default function ProductionPage() {
    const [orders, setOrders] = useState<ProductionOrder[]>([])
    const [statuses, setStatuses] = useState<GlobalVar[]>([])
    const [loading, setLoading] = useState(true)
    const [search, setSearch] = useState('')
    const [selectedStatusFilter, setSelectedStatusFilter] = useState<string>('all')
    const [dateFilterType, setDateFilterType] = useState<string>('all')
    const [customDateStart, setCustomDateStart] = useState<string>('')
    const [customDateEnd, setCustomDateEnd] = useState<string>('')
    const [showDatePopover, setShowDatePopover] = useState(false)
    const [selectedOrder, setSelectedOrder] = useState<ProductionOrder | null>(null)
    const [showDetailModal, setShowDetailModal] = useState(false)

    useEffect(() => {
        loadStatuses()
        loadOrders()
    }, [])

    const loadStatuses = async () => {
        try {
            const { data, error } = await supabase
                .from('global_vars')
                .select('*')
                .eq('category', 'order_statuses')
                .eq('is_active', true)
                .order('sort_order')

            if (error) throw error

            // Filter to only production statuses (sort_order <= 5)
            // This prevents dispatch-only statuses from appearing in Production
            const productionStatuses = (data || []).filter((s: GlobalVar) => s.sort_order <= 5)
            setStatuses(productionStatuses)
        } catch (error) {
            console.error('Error loading statuses:', error)
            toast.error('Error al cargar estados')
        }
    }

    const loadOrders = async () => {
        setLoading(true)
        try {
            // Fetch orders with client info
            const { data: ordersData, error: ordersError } = await supabase
                .from('orders')
                .select(`
                    id,
                    order_number,
                    client_id,
                    current_status_id,
                    status,
                    total,
                    notes,
                    created_at,
                    clients (
                        name,
                        address,
                        phone
                    )
                `)
                .order('created_at', { ascending: false })

            if (ordersError) throw ordersError

            // Fetch statuses for mapping
            const { data: statusesData } = await supabase
                .from('global_vars')
                .select('id, label, value')
                .eq('category', 'order_statuses')

            const statusMap = new Map(statusesData?.map(s => [s.id, s]) || [])

            // Fetch order items for each order
            const ordersWithItems = await Promise.all(
                (ordersData || []).map(async (order: any) => {
                    const { data: items } = await supabase
                        .from('order_items')
                        .select(`
                            id,
                            order_id,
                            variant_id,
                            design_id,
                            quantity,
                            final_price,
                            line_total,
                            product_variants (
                                sku,
                                attributes,
                                products (
                                    name
                                )
                            ),
                            design_assets (
                                name,
                                code,
                                image_url
                            )
                        `)
                        .eq('order_id', order.id)

                    const currentStatus = order.current_status_id
                        ? statusMap.get(order.current_status_id)
                        : null

                    return {
                        ...order,
                        client_name: order.clients?.name || 'Cliente Desconocido',
                        client_address: order.clients?.address,
                        client_phone: order.clients?.phone,
                        current_status_label: currentStatus?.label || 'Creado',
                        current_status_color: currentStatus?.value?.color || '#gray',
                        items: (items || []).map((item: any) => ({
                            id: item.id,
                            order_id: item.order_id,
                            variant_id: item.variant_id,
                            variant_sku: item.product_variants?.sku || '',
                            product_name: item.product_variants?.products?.name || 'Producto',
                            variant_attributes: item.product_variants?.attributes || {},
                            design_id: item.design_id,
                            design_name: item.design_assets?.name,
                            design_code: item.design_assets?.code,
                            design_image_url: item.design_assets?.image_url,
                            quantity: item.quantity,
                            final_price: item.final_price,
                            line_total: item.line_total,
                        })),
                    } as ProductionOrder
                })
            )

            setOrders(ordersWithItems)
        } catch (error) {
            console.error('Error loading orders:', error)
            toast.error('Error al cargar órdenes')
        } finally {
            setLoading(false)
        }
    }

    const filteredOrders = orders.filter((order) => {
        // Search filter
        const matchesSearch = order.order_number?.toLowerCase().includes(search.toLowerCase()) ||
            order.client_name.toLowerCase().includes(search.toLowerCase())

        // Status filter
        const matchesStatus = selectedStatusFilter === 'all' || order.current_status_id === selectedStatusFilter

        // Date filter
        let matchesDate = true
        if (dateFilterType !== 'all') {
            const orderDate = new Date(order.created_at)
            orderDate.setHours(0, 0, 0, 0) // Reset to start of day for comparison

            const now = new Date()
            now.setHours(0, 0, 0, 0)

            if (dateFilterType === 'today') {
                matchesDate = orderDate.getTime() === now.getTime()
            } else if (dateFilterType === '7' || dateFilterType === '30') {
                const days = parseInt(dateFilterType)
                const daysDiff = Math.floor((now.getTime() - orderDate.getTime()) / (1000 * 60 * 60 * 24))
                matchesDate = daysDiff <= days
            } else if (dateFilterType === 'custom' && customDateStart && customDateEnd) {
                const startDate = new Date(customDateStart)
                const endDate = new Date(customDateEnd)
                startDate.setHours(0, 0, 0, 0)
                endDate.setHours(23, 59, 59, 999)
                matchesDate = orderDate >= startDate && orderDate <= endDate
            }
        }

        return matchesSearch && matchesStatus && matchesDate
    })

    const handleViewOrder = (order: ProductionOrder) => {
        setSelectedOrder(order)
        setShowDetailModal(true)
    }

    const handleOrderUpdated = async () => {
        // 1. Refresh the main grid
        await loadOrders()

        // 2. Refresh the modal data explicitly if it's open
        if (selectedOrder) {
            try {
                // Fetch the fresh order with all relations
                const { data: orderData, error: orderError } = await supabase
                    .from('orders')
                    .select(`
                        id,
                        order_number,
                        client_id,
                        current_status_id,
                        status,
                        total,
                        notes,
                        created_at,
                        clients (
                            name,
                            address,
                            phone
                        )
                    `)
                    .eq('id', selectedOrder.id)
                    .single()

                if (orderError) throw orderError

                // Fetch statuses for mapping
                const { data: statusesData } = await supabase
                    .from('global_vars')
                    .select('id, label, value')
                    .eq('category', 'order_statuses')

                const statusMap = new Map(statusesData?.map(s => [s.id, s]) || [])

                // Fetch order items with design_assets
                const { data: items } = await supabase
                    .from('order_items')
                    .select(`
                        id,
                        order_id,
                        variant_id,
                        design_id,
                        quantity,
                        final_price,
                        line_total,
                        product_variants (
                            sku,
                            attributes,
                            products (
                                name
                            )
                        ),
                        design_assets (
                            name,
                            code,
                            image_url
                        )
                    `)
                    .eq('order_id', selectedOrder.id)

                const currentStatus = orderData.current_status_id
                    ? statusMap.get(orderData.current_status_id)
                    : null

                // Build the fresh order object matching ProductionOrder structure
                const freshOrder: ProductionOrder = {
                    ...orderData,
                    client_name: (orderData.clients as any)?.name || 'Cliente Desconocido',
                    client_address: (orderData.clients as any)?.address,
                    client_phone: (orderData.clients as any)?.phone,
                    current_status_label: currentStatus?.label || 'Creado',
                    current_status_color: currentStatus?.value?.color || '#gray',
                    items: (items || []).map((item: any) => ({
                        id: item.id,
                        order_id: item.order_id,
                        variant_id: item.variant_id,
                        variant_sku: item.product_variants?.sku || '',
                        product_name: item.product_variants?.products?.name || 'Producto',
                        variant_attributes: item.product_variants?.attributes || {},
                        design_id: item.design_id,
                        design_name: item.design_assets?.name,
                        design_code: item.design_assets?.code,
                        design_image_url: item.design_assets?.image_url,
                        quantity: item.quantity,
                        final_price: item.final_price,
                        line_total: item.line_total,
                    })),
                }

                // Force the modal to re-render with fresh data
                setSelectedOrder(freshOrder)
            } catch (error) {
                console.error('Error refreshing order details:', error)
                // Silent failure - the main grid is still refreshed
            }
        }
    }

    return (
        <div className="min-h-screen bg-gradient-to-br from-slate-50 to-slate-100 p-6 pb-24">
            <motion.div
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                className="max-w-7xl mx-auto"
            >
                {/* Header */}
                <div className="mb-6">
                    <h1 className="text-3xl font-bold text-slate-900">Producción</h1>
                    <p className="text-slate-600">Gestión de órdenes y workflow de producción</p>
                </div>

                {/* Stats Summary */}
                <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mb-6">
                    <div className="bg-white rounded-xl p-4 shadow-sm border border-slate-200">
                        <p className="text-sm text-slate-600 mb-1">Total Órdenes</p>
                        <p className="text-2xl font-bold text-slate-900">{filteredOrders.length}</p>
                    </div>
                    <div className="bg-white rounded-xl p-4 shadow-sm border border-slate-200">
                        <p className="text-sm text-slate-600 mb-1">En Producción</p>
                        <p className="text-2xl font-bold text-blue-600">
                            {filteredOrders.filter(o => o.current_status_label?.includes('Producción')).length}
                        </p>
                    </div>
                    <div className="bg-white rounded-xl p-4 shadow-sm border border-slate-200">
                        <p className="text-sm text-slate-600 mb-1">Listos</p>
                        <p className="text-2xl font-bold text-green-600">
                            {filteredOrders.filter(o => o.current_status_label?.includes('Listo')).length}
                        </p>
                    </div>
                    <div className="bg-white rounded-xl p-4 shadow-sm border border-slate-200">
                        <p className="text-sm text-slate-600 mb-1">Valor Total</p>
                        <p className="text-2xl font-bold text-primary">
                            {formatCurrency(filteredOrders.reduce((sum, o) => sum + o.total, 0))}
                        </p>
                    </div>
                </div>

                {/* Filters */}
                <div className="flex flex-wrap items-center gap-3 mb-6">
                    {/* Search */}
                    <div className="relative flex-1 min-w-[250px]">
                        <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
                        <Input
                            placeholder="Buscar por número de orden o cliente..."
                            value={search}
                            onChange={(e) => setSearch(e.target.value)}
                            className="pl-10"
                        />
                    </div>

                    {/* Date Filter Popover */}
                    <Popover open={showDatePopover} onOpenChange={setShowDatePopover}>
                        <PopoverTrigger asChild>
                            <Button variant="outline" className="w-[180px] justify-start">
                                <Calendar className="w-4 h-4 mr-2" />
                                {dateFilterType === 'all' && 'Todas las fechas'}
                                {dateFilterType === 'today' && 'Hoy'}
                                {dateFilterType === '7' && 'Últimos 7 días'}
                                {dateFilterType === '30' && 'Últimos 30 días'}
                                {dateFilterType === 'custom' && 'Rango personalizado'}
                            </Button>
                        </PopoverTrigger>
                        <PopoverContent className="w-80" align="start">
                            <div className="space-y-4">
                                <div className="space-y-2">
                                    <h4 className="font-medium text-sm">Filtro de Fecha</h4>

                                    {/* Presets */}
                                    <div className="space-y-1">
                                        <button
                                            onClick={() => {
                                                setDateFilterType('all')
                                                setShowDatePopover(false)
                                            }}
                                            className={`w-full text-left px-3 py-2 rounded-md text-sm transition-colors ${dateFilterType === 'all'
                                                ? 'bg-primary text-white'
                                                : 'hover:bg-slate-100'
                                                }`}
                                        >
                                            Todas las fechas
                                        </button>
                                        <button
                                            onClick={() => {
                                                setDateFilterType('today')
                                                setShowDatePopover(false)
                                            }}
                                            className={`w-full text-left px-3 py-2 rounded-md text-sm transition-colors ${dateFilterType === 'today'
                                                ? 'bg-primary text-white'
                                                : 'hover:bg-slate-100'
                                                }`}
                                        >
                                            Hoy
                                        </button>
                                        <button
                                            onClick={() => {
                                                setDateFilterType('7')
                                                setShowDatePopover(false)
                                            }}
                                            className={`w-full text-left px-3 py-2 rounded-md text-sm transition-colors ${dateFilterType === '7'
                                                ? 'bg-primary text-white'
                                                : 'hover:bg-slate-100'
                                                }`}
                                        >
                                            Últimos 7 días
                                        </button>
                                        <button
                                            onClick={() => {
                                                setDateFilterType('30')
                                                setShowDatePopover(false)
                                            }}
                                            className={`w-full text-left px-3 py-2 rounded-md text-sm transition-colors ${dateFilterType === '30'
                                                ? 'bg-primary text-white'
                                                : 'hover:bg-slate-100'
                                                }`}
                                        >
                                            Últimos 30 días
                                        </button>
                                    </div>

                                    {/* Custom Range */}
                                    <div className="pt-4 border-t border-slate-200">
                                        <p className="text-sm font-medium mb-2">Rango Personalizado</p>
                                        <div className="space-y-2">
                                            <div>
                                                <label className="text-xs text-slate-600">Desde</label>
                                                <Input
                                                    type="date"
                                                    value={customDateStart}
                                                    onChange={(e) => setCustomDateStart(e.target.value)}
                                                    className="text-sm"
                                                />
                                            </div>
                                            <div>
                                                <label className="text-xs text-slate-600">Hasta</label>
                                                <Input
                                                    type="date"
                                                    value={customDateEnd}
                                                    onChange={(e) => setCustomDateEnd(e.target.value)}
                                                    className="text-sm"
                                                />
                                            </div>
                                            <Button
                                                size="sm"
                                                className="w-full"
                                                disabled={!customDateStart || !customDateEnd}
                                                onClick={() => {
                                                    setDateFilterType('custom')
                                                    setShowDatePopover(false)
                                                }}
                                            >
                                                Aplicar Rango
                                            </Button>
                                            {dateFilterType === 'custom' && (
                                                <Button
                                                    size="sm"
                                                    variant="outline"
                                                    className="w-full"
                                                    onClick={() => {
                                                        setDateFilterType('all')
                                                        setCustomDateStart('')
                                                        setCustomDateEnd('')
                                                    }}
                                                >
                                                    <X className="w-3 h-3 mr-1" />
                                                    Limpiar
                                                </Button>
                                            )}
                                        </div>
                                    </div>
                                </div>
                            </div>
                        </PopoverContent>
                    </Popover>
                    {/* Status Filter */}
                    <Select value={selectedStatusFilter} onValueChange={setSelectedStatusFilter}>
                        <SelectTrigger className="w-[180px]">
                            <Filter className="w-4 h-4 mr-2" />
                            <SelectValue placeholder="Estado" />
                        </SelectTrigger>
                        <SelectContent>
                            <SelectItem value="all">Todos los estados</SelectItem>
                            {statuses.map((status) => (
                                <SelectItem key={status.id} value={status.id}>
                                    {status.label}
                                </SelectItem>
                            ))}
                        </SelectContent>
                    </Select>
                </div>

                {/* Orders List - Full Width Cards */}
                {loading ? (
                    <div className="text-center py-12 text-slate-400">Cargando órdenes...</div>
                ) : filteredOrders.length === 0 ? (
                    <div className="text-center py-12 text-slate-400">
                        <Package className="w-16 h-16 mx-auto mb-3 text-slate-300" />
                        <p className="text-lg">No hay órdenes de producción</p>
                    </div>
                ) : (
                    <div className="space-y-4">
                        {filteredOrders.map((order, index) => (
                            <motion.div
                                key={order.id}
                                initial={{ opacity: 0, y: 20 }}
                                animate={{ opacity: 1, y: 0 }}
                                transition={{ delay: index * 0.05 }}
                                className="bg-white border border-slate-200 rounded-xl shadow-sm hover:shadow-md transition-all duration-200 p-6 cursor-pointer"
                                onClick={() => handleViewOrder(order)}
                            >
                                <div className="grid grid-cols-1 md:grid-cols-3 gap-6 items-center">
                                    {/* Left: Order Info */}
                                    <div>
                                        <div className="flex items-center gap-3 mb-2">
                                            <h3 className="text-lg font-semibold text-slate-900">
                                                #{order.order_number || order.id.slice(-8)}
                                            </h3>
                                            <Badge
                                                variant="secondary"
                                                className="text-xs"
                                                style={{
                                                    backgroundColor: `${order.current_status_color}20`,
                                                    color: order.current_status_color
                                                }}
                                            >
                                                {order.current_status_label}
                                            </Badge>
                                        </div>
                                        <p className="text-sm text-slate-600 mb-1">{order.client_name}</p>
                                        <p className="text-xs text-slate-400">{formatDate(order.created_at)}</p>
                                    </div>

                                    {/* Center: Timeline + Items Preview */}
                                    <div className="space-y-3">
                                        {/* Timeline */}
                                        <OrderTimeline
                                            statuses={statuses}
                                            currentStatusId={order.current_status_id}
                                        />

                                        {/* Items Preview */}
                                        <div className="flex items-center gap-4">
                                            {order.items.slice(0, 3).map((item, idx) => (
                                                <div key={idx} className="relative">
                                                    {item.design_image_url ? (
                                                        <img
                                                            src={item.design_image_url}
                                                            alt={item.design_name || ''}
                                                            className="w-12 h-12 rounded-lg object-cover border border-slate-200"
                                                        />
                                                    ) : (
                                                        <div className="w-12 h-12 rounded-lg bg-slate-100 flex items-center justify-center border border-slate-200">
                                                            <Package className="w-6 h-6 text-slate-400" />
                                                        </div>
                                                    )}
                                                </div>
                                            ))}
                                            {order.items.length > 3 && (
                                                <span className="text-xs text-slate-500">
                                                    +{order.items.length - 3} más
                                                </span>
                                            )}
                                        </div>
                                    </div>

                                    {/* Right: Summary & Action */}
                                    <div className="flex items-center justify-between md:justify-end gap-6">
                                        <div className="text-right">
                                            <p className="text-xs text-slate-500 mb-1">
                                                {order.items.length} {order.items.length === 1 ? 'artículo' : 'artículos'}
                                            </p>
                                            <p className="text-xl font-bold text-primary">
                                                {formatCurrency(order.total)}
                                            </p>
                                        </div>
                                        <Button size="icon" variant="outline">
                                            <Eye className="w-4 h-4" />
                                        </Button>
                                    </div>
                                </div>
                            </motion.div>
                        ))}
                    </div>
                )}
            </motion.div>

            {/* Detail Modal */}
            {selectedOrder && (
                <ProductionDetailModal
                    open={showDetailModal}
                    onClose={() => {
                        setShowDetailModal(false)
                        setSelectedOrder(null)
                    }}
                    order={selectedOrder}
                    statuses={statuses}
                    onOrderUpdated={handleOrderUpdated}
                />
            )}
        </div>
    )
}
