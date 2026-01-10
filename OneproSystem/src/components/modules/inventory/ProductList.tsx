import { useState, useEffect, Fragment } from 'react'
import {
    ChevronDown,
    ChevronRight,
    Edit2,
    DollarSign,
    Package as PackageIcon,
    Save,
    Trash2,
    ChevronLeft,
    Search,
    X
} from 'lucide-react'
import { motion } from 'framer-motion'
import { toast, Toaster } from 'sonner'
import { Button } from '@/components/ui/Button'
import { Badge } from '@/components/ui/Badge'
import { Input } from '@/components/ui/Input'
import { Checkbox } from '@/components/ui/Checkbox'
import {
    Accordion,
    AccordionContent,
    AccordionItem,
    AccordionTrigger,
} from '@/components/ui/Accordion'
import {
    Dialog,
    DialogContent,
    DialogHeader,
    DialogTitle,
    DialogFooter,
} from '@/components/ui/Dialog'
import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from '@/components/ui/Select'
import { supabase } from '@/lib/supabase'
import type { Product, ProductVariant } from '@/lib/types'

// --- Interfaces & Helpers ---

interface ProductWithVariants extends Product {
    variants?: ProductVariant[]
    variant_count?: number
}

interface ProductListProps {
    onRefresh: boolean
}

interface FilterState {
    categories: string[]
    attributes: Record<string, string[]>
}

// Loader Animado
function SoundWaveLoader() {
    return (
        <div className="flex items-center gap-1 h-4">
            <div className="w-1 h-2 bg-current animate-pulse" style={{ animationDelay: '0ms', animationDuration: '800ms' }} />
            <div className="w-1 h-4 bg-current animate-pulse" style={{ animationDelay: '150ms', animationDuration: '800ms' }} />
            <div className="w-1 h-3 bg-current animate-pulse" style={{ animationDelay: '300ms', animationDuration: '800ms' }} />
            <div className="w-1 h-4 bg-current animate-pulse" style={{ animationDelay: '450ms', animationDuration: '800ms' }} />
            <div className="w-1 h-2 bg-current animate-pulse" style={{ animationDelay: '600ms', animationDuration: '800ms' }} />
        </div>
    )
}

// --- Componente Principal ---

export default function ProductList({ onRefresh }: ProductListProps) {
    // Data States
    const [products, setProducts] = useState<ProductWithVariants[]>([])
    const [expandedProducts, setExpandedProducts] = useState<Set<string>>(new Set())
    const [loading, setLoading] = useState(true)
    const [searchQuery, setSearchQuery] = useState('')

    // Filters & UI
    const [sidebarCollapsed, setSidebarCollapsed] = useState(false)
    const [filters, setFilters] = useState<FilterState>({ categories: [], attributes: {} })
    const [availableCategories, setAvailableCategories] = useState<string[]>([])
    const [availableAttributes, setAvailableAttributes] = useState<Record<string, string[]>>({})
    const [showAdvanced, setShowAdvanced] = useState<Record<string, boolean>>({})
    const [editedVariants, setEditedVariants] = useState<Record<string, { stock?: number; price?: number }>>({})

    // Delete Modals
    const [deleteProductId, setDeleteProductId] = useState<string | null>(null)
    const [deleteAttrState, setDeleteAttrState] = useState<{ productId: string; attrName: string } | null>(null)
    const [isDeletingProduct, setIsDeletingProduct] = useState(false)
    const [isDeletingAttr, setIsDeletingAttr] = useState(false)

    // Pagination
    const [page, setPage] = useState(0)
    const [pageSize, setPageSize] = useState(20)
    const [totalCount, setTotalCount] = useState(0)

    const totalPages = Math.ceil(totalCount / pageSize)

    // --- Effects ---

    useEffect(() => {
        loadMetadata()
        loadProducts()
    }, [onRefresh, page, pageSize, filters])

    // --- Loaders ---

    const loadMetadata = async () => {
        const { data, error } = await supabase
            .from('product_variants')
            .select(`attributes, products!inner(category)`)
            .eq('is_active', true)
            .eq('products.is_active', true)

        if (!error && data) {
            // Categorias únicas
            const cats = [...new Set(data.map((v: any) => v.products.category).filter(Boolean))] as string[]
            setAvailableCategories(cats.sort())

            // Atributos dinámicos
            const attrMap: Record<string, Set<string>> = {}
            data.forEach((v: any) => {
                const attrs = v.attributes as Record<string, string>
                Object.entries(attrs).forEach(([key, value]) => {
                    if (!attrMap[key]) attrMap[key] = new Set()
                    attrMap[key].add(value)
                })
            })
            const attrs: Record<string, string[]> = {}
            Object.entries(attrMap).forEach(([key, val]) => {
                attrs[key] = Array.from(val).sort()
            })
            setAvailableAttributes(attrs)
        }
    }

    const loadProducts = async () => {
        setLoading(true)
        let query = supabase
            .from('products')
            .select(`*, variants:product_variants(*)`, { count: 'exact' }) // Changed to fetch all variant data for client-side filtering
            .eq('is_active', true)
            .order('created_at', { ascending: false })

        // Paginacion
        const limit = pageSize === 1000 ? 1000 : pageSize
        const from = page * limit
        const to = from + limit - 1

        const { data, error, count } = await query.range(from, to)

        if (!error && data) {
            let processed = data.map((p: any) => ({
                ...p,
                variant_count: p.variants?.length || 0,
                variants: p.variants || []  // Keep variants for filtering
            }))

            // Apply category filters client-side
            if (filters.categories.length > 0) {
                processed = processed.filter(p =>
                    filters.categories.includes(p.category || '')
                )
            }

            // Apply attribute filters client-side
            if (Object.keys(filters.attributes).length > 0) {
                processed = processed.filter(product => {
                    // Check if any variant matches ALL selected attribute filters
                    return product.variants?.some((variant: any) => {
                        return Object.entries(filters.attributes).every(([attrName, selectedValues]) => {
                            if (selectedValues.length === 0) return true
                            const variantAttrValue = variant.attributes?.[attrName]
                            return variantAttrValue && selectedValues.includes(variantAttrValue)
                        })
                    }) || false
                })
            }

            // Apply search filter client-side
            if (searchQuery.trim()) {
                const q = searchQuery.toLowerCase()
                processed = processed.filter((p) =>
                    p.name.toLowerCase().includes(q) ||
                    p.code.toLowerCase().includes(q) ||
                    (p.category && p.category.toLowerCase().includes(q))
                )
            }

            setProducts(processed)
            setTotalCount(count || 0)
        }
        setLoading(false)
    }

    const loadVariants = async (productId: string) => {
        const { data } = await supabase
            .from('product_variants')
            .select('*')
            .eq('product_id', productId)
            .eq('is_active', true)

        if (data) {
            setProducts(prev => prev.map(p => p.id === productId ? { ...p, variants: data } : p))
        }
    }

    // --- Handlers ---

    const toggleExpand = (productId: string) => {
        const next = new Set(expandedProducts)
        if (next.has(productId)) next.delete(productId)
        else {
            next.add(productId)
            // Cargar variantes si no existen
            const prod = products.find(p => p.id === productId)
            if (prod && !prod.variants) loadVariants(productId)
        }
        setExpandedProducts(next)
    }

    const handleDeleteProduct = async () => {
        if (!deleteProductId) return
        setIsDeletingProduct(true)
        try {
            // Optimistic UI
            setProducts(prev => prev.filter(p => p.id !== deleteProductId))
            setDeleteProductId(null)

            await supabase.from('product_variants').delete().eq('product_id', deleteProductId)
            await supabase.from('products').delete().eq('id', deleteProductId)

            toast.success('Producto eliminado')
            loadProducts()
        } catch (e) {
            toast.error('Error al eliminar')
            loadProducts()
        } finally {
            setIsDeletingProduct(false)
        }
    }

    const handleDeleteAttributeGroup = async () => {
        if (!deleteAttrState) return
        const { productId, attrName } = deleteAttrState
        setIsDeletingAttr(true)
        try {
            const product = products.find(p => p.id === productId)
            if (product?.variants) {
                for (const v of product.variants) {
                    const attrs = { ...(v.attributes as any) }
                    delete attrs[attrName]
                    await supabase.from('product_variants').update({ attributes: attrs }).eq('id', v.id)
                }
            }
            toast.success(`Atributo ${attrName} eliminado`)
            setDeleteAttrState(null)
            loadVariants(productId)
        } catch (e) {
            toast.error('Error al eliminar atributo')
        } finally {
            setIsDeletingAttr(false)
        }
    }

    // Delete specific attribute value (cascade delete variants with that value)
    const handleDeleteAttributeValue = async (productId: string, attrName: string, valueToDelete: string) => {
        if (!confirm(`¿Eliminar "${valueToDelete}"? Se borrarán todas las variantes con este valor.`)) return

        try {
            const product = products.find(p => p.id === productId)
            if (!product?.variants) return

            // Find variants that have this specific attribute value
            const variantsToDelete = product.variants.filter((v: any) => {
                return v.attributes?.[attrName] === valueToDelete
            })

            // Delete those variants from database
            if (variantsToDelete.length > 0) {
                const variantIds = variantsToDelete.map((v: any) => v.id)
                const { error } = await supabase
                    .from('product_variants')
                    .delete()
                    .in('id', variantIds)

                if (error) throw error
            }

            toast.success(`Eliminadas ${variantsToDelete.length} variante(s) con ${attrName}: ${valueToDelete}`)
            loadVariants(productId)
        } catch (error) {
            console.error('Error deleting attribute value:', error)
            toast.error('Error al eliminar el valor del atributo')
        }
    }

    const handleSaveVariant = async (variantId: string) => {
        const edits = editedVariants[variantId]
        if (!edits) return
        try {
            const updates: any = {}
            if (edits.stock !== undefined) updates.stock_quantity = edits.stock
            if (edits.price !== undefined) updates.list_price = edits.price

            await supabase.from('product_variants').update(updates).eq('id', variantId)

            toast.success('Variante actualizada')
            setEditedVariants(prev => {
                const copy = { ...prev }
                delete copy[variantId]
                return copy
            })
            // Recargar variantes del producto padre
            const parent = products.find(p => p.variants?.some(v => v.id === variantId))
            if (parent) loadVariants(parent.id)
        } catch (e) {
            toast.error('Error al guardar')
        }
    }

    // --- Render ---

    return (
        <>
            <Toaster position="top-right" richColors closeButton />

            <div className="flex h-[calc(100vh-14rem)] gap-4">

                {/* 1. SIDEBAR IZQUIERDO */}
                <motion.div
                    initial={false}
                    animate={{ width: sidebarCollapsed ? 60 : 280 }}
                    className="border border-border rounded-[0.75rem] bg-white overflow-hidden flex flex-col shrink-0"
                >
                    <div className="p-4 border-b border-border flex items-center justify-between">
                        {!sidebarCollapsed && <h3 className="font-semibold text-sm">Filtros</h3>}
                        <Button variant="ghost" size="icon" onClick={() => setSidebarCollapsed(!sidebarCollapsed)} className="h-8 w-8">
                            {sidebarCollapsed ? <ChevronRight className="w-4 h-4" /> : <ChevronLeft className="w-4 h-4" />}
                        </Button>
                    </div>

                    <div className="flex-1 overflow-y-auto">
                        {!sidebarCollapsed && (
                            <div className="p-3 space-y-3">
                                <Button variant="outline" size="sm" onClick={() => setFilters({ categories: [], attributes: {} })} className="w-full h-7 text-xs">
                                    Limpiar Filtros
                                </Button>

                                <Accordion type="multiple" defaultValue={['categories']}>
                                    <AccordionItem value="categories">
                                        <AccordionTrigger className="text-xs">Categorías</AccordionTrigger>
                                        <AccordionContent>
                                            <div className="space-y-1.5">
                                                {availableCategories.map(cat => (
                                                    <div key={cat} className="flex items-center space-x-2">
                                                        <Checkbox
                                                            id={`c-${cat}`}
                                                            checked={filters.categories.includes(cat)}
                                                            onCheckedChange={() => {
                                                                setFilters(prev => ({
                                                                    ...prev,
                                                                    categories: prev.categories.includes(cat)
                                                                        ? prev.categories.filter(c => c !== cat)
                                                                        : [...prev.categories, cat]
                                                                }))
                                                                setPage(0)
                                                            }}
                                                        />
                                                        <label htmlFor={`c-${cat}`} className="text-xs cursor-pointer">{cat}</label>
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
                                                        <div key={val} className="flex items-center space-x-2">
                                                            <Checkbox
                                                                id={`a-${key}-${val}`}
                                                            // Lógica de filtrado de atributos (pendiente de implementar en query real, visual por ahora)
                                                            />
                                                            <label htmlFor={`a-${key}-${val}`} className="text-xs cursor-pointer">{val}</label>
                                                        </div>
                                                    ))}
                                                </div>
                                            </AccordionContent>
                                        </AccordionItem>
                                    ))}
                                </Accordion>
                            </div>
                        )}
                    </div>
                </motion.div>

                {/* 2. PANEL DERECHO (CONTENIDO) */}
                <div className="flex-1 border border-border rounded-[0.75rem] bg-white overflow-hidden flex flex-col">

                    {/* Header: Search */}
                    <div className="p-4 border-b border-border">
                        <div className="relative">
                            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
                            <Input
                                placeholder="Buscar por código, nombre..."
                                className="pl-10 h-8 text-xs"
                                value={searchQuery}
                                onChange={(e) => setSearchQuery(e.target.value)}
                            />
                        </div>
                    </div>

                    {/* Tabla Scrolleable */}
                    <div className="flex-1 overflow-auto bg-slate-50/30">
                        {loading ? (
                            <div className="h-full flex items-center justify-center text-slate-400">Cargando...</div>
                        ) : products.length === 0 ? (
                            <div className="h-full flex flex-col items-center justify-center text-slate-400 gap-2">
                                <PackageIcon className="w-12 h-12 opacity-20" />
                                <p>No se encontraron productos</p>
                            </div>
                        ) : (
                            <table className="w-full text-xs text-left">
                                <thead className="bg-slate-50 border-b border-border sticky top-0 z-10 text-xs uppercase text-slate-500 font-semibold tracking-wider">
                                    <tr>
                                        <th className="px-3 py-2 w-10"></th>
                                        <th className="px-3 py-2">Código</th>
                                        <th className="px-3 py-2">Nombre</th>
                                        <th className="px-3 py-2">Categoría</th>
                                        <th className="px-3 py-2">Variantes</th>
                                        <th className="px-3 py-2 text-center">Acciones</th>
                                    </tr>
                                </thead>
                                <tbody className="divide-y divide-border bg-white">
                                    {products.map(product => (
                                        <Fragment key={product.id}>
                                            <tr className="hover:bg-slate-50 transition-colors">
                                                <td className="px-3 py-1.5">
                                                    <button onClick={() => toggleExpand(product.id)} className="p-0.5 hover:bg-slate-200 rounded">
                                                        {expandedProducts.has(product.id) ? <ChevronDown className="w-3.5 h-3.5" /> : <ChevronRight className="w-3.5 h-3.5" />}
                                                    </button>
                                                </td>
                                                <td className="px-3 py-1.5 font-medium text-slate-700">{product.code}</td>
                                                <td className="px-3 py-1.5">{product.name}</td>
                                                <td className="px-3 py-1.5"><Badge variant="outline" className="text-[10px] px-1.5 py-0">{product.category}</Badge></td>
                                                <td className="px-3 py-1.5 text-slate-500">{product.variant_count} SKUs</td>
                                                <td className="px-3 py-1.5 text-center">
                                                    <Button variant="ghost" size="icon" className="h-7 w-7 text-slate-400 hover:text-red-600" onClick={() => setDeleteProductId(product.id)}>
                                                        <Trash2 className="w-3.5 h-3.5" />
                                                    </Button>
                                                </td>
                                            </tr>
                                            {expandedProducts.has(product.id) && (
                                                <tr>
                                                    <td colSpan={6} className="bg-slate-50 p-3 border-b border-border shadow-inner">
                                                        {product.variants ? (
                                                            <ManagementPanel
                                                                product={product}
                                                                showAdvanced={showAdvanced[product.id] || false}
                                                                onToggleAdvanced={() => setShowAdvanced(prev => ({ ...prev, [product.id]: !prev[product.id] }))}
                                                                editedVariants={editedVariants}
                                                                onEditVariant={(vid: any, field: any, val: any) => setEditedVariants(prev => ({ ...prev, [vid]: { ...prev[vid], [field]: val } }))}
                                                                onSaveVariant={handleSaveVariant}
                                                                onDeleteAttributeGroup={(attr: string) => setDeleteAttrState({ productId: product.id, attrName: attr })}
                                                                onDeleteAttributeValue={(attrName: string, value: string) => handleDeleteAttributeValue(product.id, attrName, value)}
                                                                onReload={() => loadVariants(product.id)}
                                                            />
                                                        ) : (
                                                            <div className="text-center py-3 text-slate-400 text-xs">Cargando variantes...</div>
                                                        )}
                                                    </td>
                                                </tr>
                                            )}
                                        </Fragment>
                                    ))}
                                </tbody>
                            </table>
                        )}
                    </div>

                    {/* Footer: Paginación (Sticky Bottom) */}
                    <div className="p-3 border-t border-border bg-white flex items-center justify-between shrink-0 z-20">
                        <div className="flex items-center gap-2">
                            <span className="text-xs text-slate-500">Filas:</span>
                            <Select value={pageSize.toString()} onValueChange={(v) => { setPageSize(Number(v)); setPage(0); }}>
                                <SelectTrigger className="h-8 w-[70px] text-xs"><SelectValue /></SelectTrigger>
                                <SelectContent>
                                    <SelectItem value="10">10</SelectItem>
                                    <SelectItem value="20">20</SelectItem>
                                    <SelectItem value="50">50</SelectItem>
                                    <SelectItem value="1000">Todas</SelectItem>
                                </SelectContent>
                            </Select>
                            <span className="text-xs text-slate-500 ml-2">
                                {page * pageSize + 1} - {Math.min((page + 1) * pageSize, totalCount)} de {totalCount}
                            </span>
                        </div>
                        <div className="flex gap-1">
                            <Button variant="outline" size="icon" className="h-8 w-8" onClick={() => setPage(0)} disabled={page === 0}><ChevronLeft className="w-4 h-4" /><ChevronLeft className="w-4 h-4 -ml-2" /></Button>
                            <Button variant="outline" size="icon" className="h-8 w-8" onClick={() => setPage(page - 1)} disabled={page === 0}><ChevronLeft className="w-4 h-4" /></Button>
                            <Button variant="outline" size="icon" className="h-8 w-8" onClick={() => setPage(page + 1)} disabled={page >= totalPages - 1}><ChevronRight className="w-4 h-4" /></Button>
                            <Button variant="outline" size="icon" className="h-8 w-8" onClick={() => setPage(totalPages - 1)} disabled={page >= totalPages - 1}><ChevronRight className="w-4 h-4" /><ChevronRight className="w-4 h-4 -ml-2" /></Button>
                        </div>
                    </div>

                </div>
            </div>

            {/* Dialogs */}
            <Dialog open={!!deleteProductId} onOpenChange={() => setDeleteProductId(null)}>
                <DialogContent>
                    <DialogHeader><DialogTitle>Eliminar Producto</DialogTitle></DialogHeader>
                    <p className="text-sm text-slate-600">Se eliminarán todas las variantes y el historial asociado. ¿Continuar?</p>
                    <DialogFooter>
                        <Button variant="outline" onClick={() => setDeleteProductId(null)}>Cancelar</Button>
                        <Button variant="destructive" onClick={handleDeleteProduct} disabled={isDeletingProduct}>
                            {isDeletingProduct ? <SoundWaveLoader /> : 'Eliminar'}
                        </Button>
                    </DialogFooter>
                </DialogContent>
            </Dialog>

            <Dialog open={!!deleteAttrState} onOpenChange={() => setDeleteAttrState(null)}>
                <DialogContent>
                    <DialogHeader><DialogTitle>Eliminar Atributo</DialogTitle></DialogHeader>
                    <p className="text-sm text-slate-600">Se borrará "{deleteAttrState?.attrName}" de todas las variantes de este producto.</p>
                    <DialogFooter>
                        <Button variant="outline" onClick={() => setDeleteAttrState(null)}>Cancelar</Button>
                        <Button variant="destructive" onClick={handleDeleteAttributeGroup} disabled={isDeletingAttr}>
                            {isDeletingAttr ? <SoundWaveLoader /> : 'Eliminar'}
                        </Button>
                    </DialogFooter>
                </DialogContent>
            </Dialog>
        </>
    )
}

// --- Subcomponente ManagementPanel ---
function ManagementPanel({ product, showAdvanced, onToggleAdvanced, editedVariants, onEditVariant, onSaveVariant, onDeleteAttributeGroup, onDeleteAttributeValue, onReload }: any) {
    const [basePrice, setBasePrice] = useState('')

    // Agrupación de atributos
    const attributeGroups: Record<string, Set<string>> = {}
    product.variants.forEach((v: any) => {
        Object.entries(v.attributes).forEach(([key, val]) => {
            if (!attributeGroups[key]) attributeGroups[key] = new Set()
            attributeGroups[key].add(val as string)
        })
    })

    const handleBulkPrice = async () => {
        if (!basePrice) return
        for (const v of product.variants) {
            await supabase.from('product_variants').update({ list_price: Number(basePrice) }).eq('id', v.id)
        }
        toast.success('Precios actualizados')
        onReload()
    }

    return (
        <div className="space-y-6">
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                <div className="col-span-2 space-y-4">
                    <h4 className="font-semibold text-sm flex items-center gap-2"><Edit2 className="w-4 h-4" /> Atributos</h4>
                    <div className="grid gap-3">
                        {Object.entries(attributeGroups).map(([key, vals]) => (
                            <div key={key} className="bg-white border border-border p-3 rounded-lg flex items-center justify-between">
                                <div className="flex items-center gap-3">
                                    <span className="font-medium text-sm capitalize">{key}:</span>
                                    <div className="flex gap-1 flex-wrap">
                                        {Array.from(vals as Set<string>).map(v => (
                                            <Badge key={v} variant="secondary" className="text-xs flex items-center gap-1">
                                                {v}
                                                <X
                                                    className="w-3 h-3 ml-1 hover:text-red-500 cursor-pointer"
                                                    onClick={() => onDeleteAttributeValue(key, v)}
                                                />
                                            </Badge>
                                        ))}
                                    </div>
                                </div>
                                <Button variant="ghost" size="icon" className="h-6 w-6 text-slate-400 hover:text-red-500" onClick={() => onDeleteAttributeGroup(key)}>
                                    <Trash2 className="w-3 h-3" />
                                </Button>
                            </div>
                        ))}
                    </div>
                </div>
                <div className="space-y-4">
                    <h4 className="font-semibold text-sm flex items-center gap-2"><DollarSign className="w-4 h-4" /> Acciones Masivas</h4>
                    <div className="bg-white border border-border p-4 rounded-lg space-y-3">
                        <div className="flex gap-2">
                            <Input placeholder="Precio Base" className="h-8 text-xs" value={basePrice} onChange={e => setBasePrice(e.target.value)} type="number" />
                            <Button size="sm" className="h-8" onClick={handleBulkPrice}>Aplicar</Button>
                        </div>
                    </div>
                    <Button variant="outline" className="w-full h-9 text-xs" onClick={onToggleAdvanced}>
                        {showAdvanced ? 'Ocultar Detalle SKUs' : 'Ver Detalle SKUs'}
                    </Button>
                </div>
            </div>

            {showAdvanced && (
                <div className="border border-border rounded-lg overflow-hidden bg-white">
                    <table className="w-full text-xs">
                        <thead className="bg-slate-100">
                            <tr>
                                <th className="px-3 py-2 text-left">SKU</th>
                                <th className="px-3 py-2 text-left">Variante</th>
                                <th className="px-3 py-2 text-right">Stock</th>
                                <th className="px-3 py-2 text-right">Precio</th>
                                <th className="px-3 py-2 text-center"></th>
                            </tr>
                        </thead>
                        <tbody>
                            {product.variants.map((v: any) => {
                                const currentStock = editedVariants[v.id]?.stock ?? v.stock_quantity
                                const currentPrice = editedVariants[v.id]?.price ?? v.list_price
                                const isEdited = editedVariants[v.id] !== undefined
                                return (
                                    <tr key={v.id} className="border-t border-border">
                                        <td className="px-3 py-2 font-medium">{v.sku}</td>
                                        <td className="px-3 py-2 text-slate-500">
                                            {Object.entries(v.attributes).map(([k, val]) => `${k}: ${val}`).join(', ')}
                                        </td>
                                        <td className="px-3 py-2 text-right">
                                            <Input
                                                type="number"
                                                className="h-6 w-20 text-right ml-auto"
                                                value={currentStock}
                                                onChange={e => onEditVariant(v.id, 'stock', Number(e.target.value))}
                                            />
                                        </td>
                                        <td className="px-3 py-2 text-right">
                                            <Input
                                                type="number"
                                                className="h-6 w-24 text-right ml-auto"
                                                value={currentPrice}
                                                onChange={e => onEditVariant(v.id, 'price', Number(e.target.value))}
                                            />
                                        </td>
                                        <td className="px-3 py-2 text-center">
                                            {isEdited && (
                                                <Button size="icon" variant="ghost" className="h-6 w-6 text-green-600" onClick={() => onSaveVariant(v.id)}>
                                                    <Save className="w-3 h-3" />
                                                </Button>
                                            )}
                                        </td>
                                    </tr>
                                )
                            })}
                        </tbody>
                    </table>
                </div>
            )}
        </div>
    )
}