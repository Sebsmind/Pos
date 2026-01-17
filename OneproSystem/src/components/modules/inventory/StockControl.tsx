import { useState, useEffect } from 'react'
import { Download, Upload, Save, ChevronLeft, ChevronRight, Edit2, Search, Calendar, Package } from 'lucide-react'
import { motion } from 'framer-motion'
import { Button } from '@/components/ui/Button'
import { Input } from '@/components/ui/Input'
import { Badge } from '@/components/ui/Badge'
import { Checkbox } from '@/components/ui/Checkbox'
import {
    Accordion,
    AccordionContent,
    AccordionItem,
    AccordionTrigger,
} from '@/components/ui/Accordion'
import {
    Tabs,
    TabsContent,
    TabsList,
    TabsTrigger,
} from '@/components/ui/Tabs'
import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from '@/components/ui/Select'
import {
    Dialog,
    DialogContent,
    DialogHeader,
    DialogTitle,
} from '@/components/ui/Dialog'
import { supabase } from '@/lib/supabase'
import { useAuthStore } from '@/store/authStore'
import * as XLSX from 'xlsx'

// --- Interfaces ---
interface ProductVariant {
    id: string; sku: string; stock_quantity: number; attributes: any; products: { name: string; category: string }
}

// --- Componente de Paginación (Sticky Footer) ---
const PaginationFooter = ({ p, setP, size, setSize, total }: any) => (
    <div className="p-3 border-t border-border bg-white flex items-center justify-between shrink-0 z-20 mt-auto">
        <div className="flex items-center gap-2">
            <span className="text-xs text-slate-500">Filas:</span>
            <Select value={size.toString()} onValueChange={(v) => { setSize(Number(v)); setP(0); }}>
                <SelectTrigger className="h-8 w-[70px] text-xs"><SelectValue /></SelectTrigger>
                <SelectContent>
                    <SelectItem value="10">10</SelectItem>
                    <SelectItem value="20">20</SelectItem>
                    <SelectItem value="50">50</SelectItem>
                    <SelectItem value="1000">Todas</SelectItem>
                </SelectContent>
            </Select>
            <span className="text-xs text-slate-500 ml-2">
                {p * size + 1} - {Math.min((p + 1) * size, total)} de {total}
            </span>
        </div>
        <div className="flex gap-1">
            <Button variant="outline" size="icon" className="h-8 w-8" onClick={() => setP(0)} disabled={p === 0}><ChevronLeft className="w-4 h-4" /><ChevronLeft className="w-4 h-4 -ml-2" /></Button>
            <Button variant="outline" size="icon" className="h-8 w-8" onClick={() => setP(p - 1)} disabled={p === 0}><ChevronLeft className="w-4 h-4" /></Button>
            <Button variant="outline" size="icon" className="h-8 w-8" onClick={() => setP(p + 1)} disabled={(p + 1) * size >= total}><ChevronRight className="w-4 h-4" /></Button>
            <Button variant="outline" size="icon" className="h-8 w-8" onClick={() => setP(Math.ceil(total / size) - 1)} disabled={(p + 1) * size >= total}><ChevronRight className="w-4 h-4" /><ChevronRight className="w-4 h-4 -ml-2" /></Button>
        </div>
    </div>
)

export default function StockControl() {
    // States
    const [variants, setVariants] = useState<ProductVariant[]>([])
    const [movements, setMovements] = useState<any[]>([])
    const [reasons, setReasons] = useState<any[]>([])

    // UI
    const [sidebarCollapsed, setSidebarCollapsed] = useState(false)
    const [loading, setLoading] = useState(true)
    const [activeTab, setActiveTab] = useState('live')
    const [searchQuery, setSearchQuery] = useState('')

    // Filters
    const [filters, setFilters] = useState<{ categories: string[], attributes: Record<string, string[]> }>({ categories: [], attributes: {} })
    const [availableCategories, setAvailableCategories] = useState<string[]>([])
    const [availableAttributes, setAvailableAttributes] = useState<Record<string, string[]>>({})

    // Pagination Live
    const [page, setPage] = useState(0)
    const [pageSize, setPageSize] = useState(20)
    const [totalCount, setTotalCount] = useState(0)

    // Pagination Audit
    const [auditPage, setAuditPage] = useState(0)
    const [auditPageSize, setAuditPageSize] = useState(20)
    const [auditTotalCount, setAuditTotalCount] = useState(0)
    const [dateFrom, setDateFrom] = useState('')
    const [dateTo, setDateTo] = useState('')

    // Edit Logic
    const [editedStocks, setEditedStocks] = useState<Record<string, number>>({})
    const [pendingAdjustment, setPendingAdjustment] = useState<any>(null)
    const [selectedReason, setSelectedReason] = useState('')
    const [movementTotals, setMovementTotals] = useState<Record<string, { in: number, out: number }>>({})

    useEffect(() => {
        loadMetadata()
        loadReasons()
    }, [])

    useEffect(() => {
        if (activeTab === 'live') loadVariants()
        else loadMovements()
    }, [activeTab, page, pageSize, auditPage, auditPageSize, filters, searchQuery, dateFrom, dateTo])

    // --- Loaders ---
    const loadMetadata = async () => {
        const { data } = await supabase.from('product_variants').select('attributes, products!inner(category)').eq('is_active', true)
        if (data) {
            setAvailableCategories([...new Set(data.map((d: any) => d.products.category).filter(Boolean))].sort())
            const attrMap: any = {}
            data.forEach((d: any) => Object.entries(d.attributes).forEach(([k, v]) => { if (!attrMap[k]) attrMap[k] = new Set(); attrMap[k].add(v) }))
            const attrs: any = {}; Object.entries(attrMap).forEach(([k, v]: any) => attrs[k] = Array.from(v).sort());
            setAvailableAttributes(attrs)
        }
    }

    const loadReasons = async () => {
        const { data } = await supabase.from('global_vars').select('label, value').eq('category', 'adjustment_reasons')
        if (data) {
            setReasons(data.map(r => ({ label: r.label, ...((typeof r.value === 'string' ? JSON.parse(r.value) : r.value)) })))
        }
    }

    const loadVariants = async () => {
        setLoading(true)
        let query = supabase.from('product_variants')
            .select(`*, products!inner(id, code, name, category)`, { count: 'exact' })
            .eq('is_active', true)

        if (filters.categories.length) query = query.in('products.category', filters.categories)

        const limit = pageSize === 1000 ? 1000 : pageSize
        const { data, count } = await query.range(page * limit, (page * limit) + limit - 1).order('sku')

        if (data) {
            let res = data
            if (searchQuery) {
                const q = searchQuery.toLowerCase()
                res = res.filter((v: any) => v.sku.toLowerCase().includes(q) || v.products.name.toLowerCase().includes(q))
            }
            // Client side attr filter (simplified)
            Object.entries(filters.attributes).forEach(([k, vals]) => {
                if (vals.length) res = res.filter((v: any) => vals.includes(v.attributes[k]))
            })
            setVariants(res)
            setTotalCount(count || 0)

            // Fetch movement totals for displayed variants
            if (res.length > 0) {
                const variantIds = res.map((v: any) => v.id)
                await loadMovementTotals(variantIds)
            }
        }
        setLoading(false)
    }

    const loadMovementTotals = async (variantIds: string[]) => {
        const { data } = await supabase
            .from('inventory_movements')
            .select('variant_id, quantity, movement_type')
            .in('variant_id', variantIds)

        if (data) {
            const totals: Record<string, { in: number, out: number }> = {}

            // Initialize all variants
            variantIds.forEach(id => {
                totals[id] = { in: 0, out: 0 }
            })

            // Aggregate movements - Trust movement_type, not quantity sign
            data.forEach((movement: any) => {
                if (!totals[movement.variant_id]) {
                    totals[movement.variant_id] = { in: 0, out: 0 }
                }

                // Always use absolute value for summation to avoid sign errors
                const qty = Math.abs(movement.quantity)

                // Trust the type, not the sign
                if (movement.movement_type === 'out') {
                    totals[movement.variant_id].out += qty
                } else {
                    // 'in', 'adjustment' (positive), etc.
                    totals[movement.variant_id].in += qty
                }
            })

            setMovementTotals(totals)
        }
    }

    const loadMovements = async () => {
        setLoading(true)
        let query = supabase.from('inventory_movements').select(`*, product_variants(sku, products(name))`, { count: 'exact' }).order('created_at', { ascending: false })
        if (dateFrom) query = query.gte('created_at', dateFrom)
        if (dateTo) query = query.lte('created_at', dateTo)

        const limit = auditPageSize === 1000 ? 1000 : auditPageSize
        const { data, count } = await query.range(auditPage * limit, (auditPage * limit) + limit - 1)

        if (data) {
            setMovements(data)
            setAuditTotalCount(count || 0)
        }
        setLoading(false)
    }

    const handleConfirm = async () => {
        if (!pendingAdjustment || !selectedReason) return
        const reason = reasons.find(r => r.code === selectedReason)
        const diff = pendingAdjustment.newStock - pendingAdjustment.oldStock

        const profile = useAuthStore.getState().profile
        await supabase.from('product_variants').update({ stock_quantity: pendingAdjustment.newStock }).eq('id', pendingAdjustment.variantId)
        await supabase.from('inventory_movements').insert({
            company_id: profile?.company_id || null,
            variant_id: pendingAdjustment.variantId,
            movement_type: reason.type,
            quantity: diff, // Preserve sign: positive for increase, negative for reduction
            reason: reason.label,
            stock_before: pendingAdjustment.oldStock,
            stock_after: pendingAdjustment.newStock
        })

        setPendingAdjustment(null)
        setEditedStocks(prev => { const c = { ...prev }; delete c[pendingAdjustment.variantId]; return c })
        loadVariants()
    }

    const handleExportExcel = () => {
        const exportData = variants.map((v) => ({
            SKU: v.sku,
            'Nombre Producto': v.products.name,
            'Categoría': v.products.category,
            'Stock Actual': v.stock_quantity,
            ...v.attributes
        }))

        const ws = XLSX.utils.json_to_sheet(exportData)
        const wb = XLSX.utils.book_new()
        XLSX.utils.book_append_sheet(wb, ws, 'Inventario')
        XLSX.writeFile(wb, `control_stock_${new Date().toISOString().split('T')[0]}.xlsx`)
    }

    return (
        <div className="flex h-[calc(100vh-12rem)] gap-4">
            {/* Sidebar Filters */}
            <motion.div initial={false} animate={{ width: sidebarCollapsed ? 60 : 280 }} className="border border-border rounded-[0.75rem] bg-white overflow-hidden flex flex-col shrink-0">
                <div className="p-3 border-b border-border flex items-center justify-between">
                    {!sidebarCollapsed && <h3 className="font-semibold text-sm">Filtros</h3>}
                    <Button variant="ghost" size="icon" onClick={() => setSidebarCollapsed(!sidebarCollapsed)} className="h-7 w-7">
                        {sidebarCollapsed ? <ChevronRight className="w-4 h-4" /> : <ChevronLeft className="w-4 h-4" />}
                    </Button>
                </div>
                {!sidebarCollapsed && (
                    <div className="p-3 overflow-y-auto flex-1 space-y-3">
                        <Button variant="outline" size="sm" onClick={() => setFilters({ categories: [], attributes: {} })} className="w-full h-7 text-xs">Limpiar</Button>
                        <Accordion type="multiple" defaultValue={['cats']}>
                            <AccordionItem value="cats">
                                <AccordionTrigger className="text-xs">Categorías</AccordionTrigger>
                                <AccordionContent>
                                    <div className="space-y-1.5">
                                        {availableCategories.map(c => (
                                            <div key={c} className="flex items-center gap-2">
                                                <Checkbox checked={filters.categories.includes(c)} onCheckedChange={() => setFilters(prev => ({ ...prev, categories: prev.categories.includes(c) ? prev.categories.filter(x => x !== c) : [...prev.categories, c] }))} />
                                                <span className="text-xs">{c}</span>
                                            </div>
                                        ))}
                                    </div>
                                </AccordionContent>
                            </AccordionItem>
                            {Object.entries(availableAttributes).map(([key, vals]) => (
                                <AccordionItem key={key} value={key}>
                                    <AccordionTrigger className="text-xs capitalize">{key}</AccordionTrigger>
                                    <AccordionContent>
                                        <div className="space-y-1.5">
                                            {vals.map(val => (
                                                <div key={val} className="flex items-center gap-2">
                                                    <Checkbox
                                                        checked={(filters.attributes[key] || []).includes(val)}
                                                        onCheckedChange={() => setFilters(prev => {
                                                            const current = prev.attributes[key] || []
                                                            const updated = current.includes(val) ? current.filter(v => v !== val) : [...current, val]
                                                            return { ...prev, attributes: { ...prev.attributes, [key]: updated } }
                                                        })}
                                                    />
                                                    <span className="text-xs">{val}</span>
                                                </div>
                                            ))}
                                        </div>
                                    </AccordionContent>
                                </AccordionItem>
                            ))}
                        </Accordion>
                    </div>
                )}
            </motion.div>

            {/* Main Panel */}
            <div className="flex-1 border border-border rounded-[0.75rem] bg-white overflow-hidden flex flex-col">
                <div className="p-3 border-b border-border flex justify-between items-center bg-white">
                    <h2 className="text-base font-semibold">Control de Stock</h2>
                    <div className="flex gap-2">
                        <Button variant="outline" size="sm" onClick={handleExportExcel} className="h-7 text-xs"><Download className="w-3.5 h-3.5 mr-1.5" /> Exportar</Button>
                        <Button variant="outline" size="sm" className="h-7 text-xs"><Upload className="w-3.5 h-3.5 mr-1.5" /> Importar</Button>
                    </div>
                </div>

                <Tabs value={activeTab} onValueChange={setActiveTab} className="flex-1 flex flex-col min-h-0">
                    <div className="px-4 pt-4 border-b border-border bg-slate-50/50">
                        {/* ESTILO CORREGIDO: Inline-flex para que sean burbujas */}
                        <TabsList className="inline-flex h-10 items-center justify-center rounded-full bg-slate-100 p-1 text-slate-500">
                            <TabsTrigger value="live" className="rounded-full px-4 py-1.5 text-sm font-medium transition-all data-[state=active]:bg-white data-[state=active]:text-slate-950 data-[state=active]:shadow-sm">Stock en Vivo</TabsTrigger>
                            <TabsTrigger value="audit" className="rounded-full px-4 py-1.5 text-sm font-medium transition-all data-[state=active]:bg-white data-[state=active]:text-slate-950 data-[state=active]:shadow-sm">Historial (Kardex)</TabsTrigger>
                        </TabsList>
                    </div>

                    {/* LIVE TAB */}
                    <TabsContent value="live" className="flex-1 flex-col min-h-0 overflow-hidden m-0 data-[state=active]:flex">
                        <div className="p-3 border-b border-border bg-white shrink-0">
                            <div className="relative">
                                <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
                                <Input placeholder="Buscar SKU..." className="pl-10 h-8 text-xs" value={searchQuery} onChange={e => setSearchQuery(e.target.value)} />
                            </div>
                        </div>

                        <div className="flex-1 overflow-auto bg-slate-50/30 p-3">
                            <div className="border border-border rounded-lg bg-white overflow-hidden shadow-sm">
                                <table className="w-full text-xs text-left">
                                    <thead className="bg-slate-50 border-b border-border">
                                        <tr>
                                            <th className="px-3 py-2 font-semibold text-slate-500">SKU</th>
                                            <th className="px-3 py-2 font-semibold text-slate-500">Producto</th>
                                            <th className="px-3 py-2 font-semibold text-slate-500">Variante</th>
                                            <th className="px-3 py-2 font-semibold text-slate-500 text-right">Entradas</th>
                                            <th className="px-3 py-2 font-semibold text-slate-500 text-right">Salidas</th>
                                            <th className="px-3 py-2 font-semibold text-slate-500 text-right">Stock</th>
                                            <th className="px-3 py-2 font-semibold text-slate-500"></th>
                                        </tr>
                                    </thead>
                                    <tbody className="divide-y divide-border">
                                        {variants.map(v => (
                                            <tr key={v.id} className="hover:bg-slate-50 transition-colors">
                                                <td className="px-3 py-1.5 font-medium text-slate-700">{v.sku}</td>
                                                <td className="px-3 py-1.5">{v.products.name}</td>
                                                <td className="px-3 py-1.5">
                                                    <div className="flex gap-1 flex-wrap">{Object.entries(v.attributes).map(([k, val]: any) => <Badge key={k} variant="secondary" className="text-[10px] font-normal px-1.5 py-0">{val}</Badge>)}</div>
                                                </td>
                                                <td className="px-3 py-1.5 text-right">
                                                    <span className="text-green-600 font-medium">+{movementTotals[v.id]?.in || 0}</span>
                                                </td>
                                                <td className="px-3 py-1.5 text-right">
                                                    <span className="text-red-600 font-medium">-{movementTotals[v.id]?.out || 0}</span>
                                                </td>
                                                <td className="px-3 py-1.5 text-right">
                                                    <Input
                                                        type="number"
                                                        className="h-7 w-20 text-right ml-auto font-bold text-blue-600 text-xs"
                                                        value={editedStocks[v.id] ?? v.stock_quantity}
                                                        onChange={e => setEditedStocks(prev => ({ ...prev, [v.id]: Number(e.target.value) }))}
                                                    />
                                                </td>
                                                <td className="px-3 py-1.5 text-center">
                                                    {editedStocks[v.id] !== undefined && (
                                                        <Button size="icon" variant="ghost" className="h-7 w-7 text-green-600 hover:text-green-700 hover:bg-green-50" onClick={() => setPendingAdjustment({ variantId: v.id, oldStock: v.stock_quantity, newStock: editedStocks[v.id] })}>
                                                            <Save className="w-3.5 h-3.5" />
                                                        </Button>
                                                    )}
                                                </td>
                                            </tr>
                                        ))}
                                    </tbody>
                                </table>
                            </div>
                        </div>
                        <PaginationFooter p={page} setP={setPage} size={pageSize} setSize={setPageSize} total={totalCount} />
                    </TabsContent>

                    {/* AUDIT TAB */}
                    <TabsContent value="audit" className="flex-1 flex-col min-h-0 overflow-hidden m-0 data-[state=active]:flex">
                        <div className="p-3 border-b border-border bg-white shrink-0 flex gap-2">
                            <Input type="date" value={dateFrom} onChange={e => setDateFrom(e.target.value)} className="h-7 text-xs" />
                            <Input type="date" value={dateTo} onChange={e => setDateTo(e.target.value)} className="h-7 text-xs" />
                        </div>
                        <div className="flex-1 overflow-auto bg-slate-50/30 p-3">
                            <div className="border border-border rounded-lg bg-white overflow-hidden shadow-sm">
                                <table className="w-full text-xs text-left">
                                    <thead className="bg-slate-50 border-b border-border">
                                        <tr>
                                            <th className="px-3 py-2 font-semibold text-slate-500">Fecha</th>
                                            <th className="px-3 py-2 font-semibold text-slate-500">Tipo</th>
                                            <th className="px-3 py-2 font-semibold text-slate-500">Razón</th>
                                            <th className="px-3 py-2 font-semibold text-slate-500">SKU</th>
                                            <th className="px-3 py-2 font-semibold text-slate-500">Producto</th>
                                            <th className="px-3 py-2 font-semibold text-slate-500 text-right">Cantidad</th>
                                            <th className="px-3 py-2 font-semibold text-slate-500 text-right">Antes</th>
                                            <th className="px-3 py-2 font-semibold text-slate-500 text-right">Después</th>
                                        </tr>
                                    </thead>
                                    <tbody className="divide-y divide-border">
                                        {movements.map(m => (
                                            <tr key={m.id} className="hover:bg-slate-50">
                                                <td className="px-3 py-1.5 text-slate-600">{new Date(m.created_at).toLocaleString('es-CO', { dateStyle: 'short', timeStyle: 'short' })}</td>
                                                <td className="px-3 py-1.5"><Badge variant={m.movement_type === 'in' ? 'default' : 'destructive'} className="text-[10px]">{m.movement_type}</Badge></td>
                                                <td className="px-3 py-1.5">{m.reason}</td>
                                                <td className="px-3 py-1.5 font-medium">{(m.product_variants as any)?.sku || 'N/A'}</td>
                                                <td className="px-3 py-1.5">{(m.product_variants as any)?.products?.name || 'N/A'}</td>
                                                <td className="px-3 py-1.5 text-right font-medium">{m.quantity > 0 ? `+${m.quantity}` : m.quantity}</td>
                                                <td className="px-3 py-1.5 text-right">{m.stock_before}</td>
                                                <td className="px-3 py-1.5 text-right">{m.stock_after}</td>
                                            </tr>
                                        ))}
                                    </tbody>
                                </table>
                            </div>
                        </div>
                        <PaginationFooter p={auditPage} setP={setAuditPage} size={auditPageSize} setSize={setAuditPageSize} total={auditTotalCount} />
                    </TabsContent>
                </Tabs>
            </div>

            {/* Modal de Ajuste */}
            <Dialog open={!!pendingAdjustment} onOpenChange={() => setPendingAdjustment(null)}>
                <DialogContent>
                    <DialogHeader><DialogTitle>Razón del Ajuste</DialogTitle></DialogHeader>
                    <div className="space-y-4">
                        <div className="p-4 bg-slate-50 rounded-lg text-center border border-border">
                            <div className="text-sm text-slate-500 mb-1">Cambio de Stock</div>
                            <div className="text-2xl font-bold flex justify-center items-center gap-4">
                                <span className="text-slate-400">{pendingAdjustment?.oldStock}</span>
                                <ChevronRight className="w-5 h-5 text-slate-300" />
                                <span className="text-slate-900">{pendingAdjustment?.newStock}</span>
                            </div>
                        </div>
                        <Select value={selectedReason} onValueChange={setSelectedReason}>
                            <SelectTrigger><SelectValue placeholder="Seleccione motivo..." /></SelectTrigger>
                            <SelectContent>
                                {reasons.filter(r => (pendingAdjustment?.newStock - pendingAdjustment?.oldStock >= 0 ? r.type === 'in' : r.type === 'out')).map(r => (
                                    <SelectItem key={r.code} value={r.code}>{r.label}</SelectItem>
                                ))}
                            </SelectContent>
                        </Select>
                        <Button className="w-full" onClick={handleConfirm} disabled={!selectedReason}>Confirmar</Button>
                    </div>
                </DialogContent>
            </Dialog>
        </div>
    )
}