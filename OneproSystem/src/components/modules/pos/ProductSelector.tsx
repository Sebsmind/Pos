import { useState, useEffect } from 'react'
import { Search, Plus } from 'lucide-react'
import { toast } from 'sonner'
import { Input } from '@/components/ui/Input'
import { Button } from '@/components/ui/Button'
import { Badge } from '@/components/ui/Badge'
import { supabase } from '@/lib/supabase'
import { useCartStore } from '@/store/cartStore'
import type { ProductVariant, Product } from '@/lib/types'
import { formatCurrency } from '@/lib/utils'

export default function ProductSelector() {
    const [search, setSearch] = useState('')
    const [allProducts, setAllProducts] = useState<(ProductVariant & { products: Product })[]>([])
    const [filteredResults, setFilteredResults] = useState<(ProductVariant & { products: Product })[]>([])
    const [loading, setLoading] = useState(true)
    const addItem = useCartStore((state) => state.addItem)

    // Fetch all products on mount
    useEffect(() => {
        loadAllProducts()
    }, [])

    const loadAllProducts = async () => {
        setLoading(true)
        try {
            const { data, error } = await supabase
                .from('product_variants')
                .select('id, sku, list_price, stock_quantity, attributes, products!inner(id, code, name, is_active)')
                .eq('is_active', true)
                .order('sku')
                .limit(50)

            if (error) throw error

            if (data) {
                // Filter for active products in JavaScript to avoid Supabase query errors
                const validProducts = (data as any[]).filter((variant: any) =>
                    variant.products?.is_active === true
                )

                setAllProducts(validProducts)
                setFilteredResults(validProducts) // Show all products immediately
            }
        } catch (error) {
            console.error('Error loading products:', error)
            toast.error('Error al cargar productos')
        } finally {
            setLoading(false)
        }
    }

    const handleSearch = (query: string) => {
        setSearch(query)

        if (query.length < 2) {
            // Show all products when search is cleared or too short
            setFilteredResults(allProducts)
            return
        }

        // Client-side filtering
        const lowerQuery = query.toLowerCase()
        const filtered = allProducts.filter((variant) => {
            const matchesSku = variant.sku.toLowerCase().includes(lowerQuery)
            const matchesName = variant.products.name.toLowerCase().includes(lowerQuery)
            return matchesSku || matchesName
        })

        setFilteredResults(filtered)
    }

    const handleAddToCart = (variant: ProductVariant & { products: Product }) => {
        addItem({
            variant_id: variant.id,
            product_name: variant.products.name,
            variant_attributes: variant.attributes as Record<string, string>,
            sku: variant.sku,
            quantity: 1,
            list_price: variant.list_price,
            discount_percent: 0,
            final_price: variant.list_price,
            stock_quantity: variant.stock_quantity, // Pass stock for validation
        } as any)

        toast.success('Producto agregado', {
            description: variant.products.name
        })

        // Clear search but keep full product list visible
        setSearch('')
        setFilteredResults(allProducts)
    }

    return (
        <div className="space-y-3">
            <div className="relative">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
                <Input
                    placeholder="Buscar producto o SKU..."
                    value={search}
                    onChange={(e) => handleSearch(e.target.value)}
                    className="pl-10"
                    disabled={loading}
                />
            </div>

            {loading && (
                <div className="text-center py-4 text-sm text-slate-400">
                    Cargando productos...
                </div>
            )}

            {/* Results */}
            {!loading && filteredResults.length > 0 && (
                <div className="space-y-2 max-h-96 overflow-y-auto custom-scrollbar">
                    {filteredResults.map((variant) => (
                        <div
                            key={variant.id}
                            className="p-3 border border-border rounded-[0.75rem] hover:border-primary/50 transition-colors"
                        >
                            <div className="flex items-start justify-between gap-3">
                                <div className="flex-1">
                                    <p className="font-medium text-slate-900">{variant.products.name}</p>
                                    <p className="text-sm text-slate-600">{variant.sku}</p>
                                    <div className="flex flex-wrap gap-1 mt-1">
                                        {Object.entries(variant.attributes as Record<string, string>).map(
                                            ([key, value]) => (
                                                <Badge key={key} variant="secondary" className="text-xs">
                                                    {key}: {value}
                                                </Badge>
                                            )
                                        )}
                                    </div>
                                    <div className="flex items-center gap-3 mt-2">
                                        <p className="text-sm font-semibold text-primary">
                                            {formatCurrency(variant.list_price)}
                                        </p>
                                        <p className="text-xs text-slate-500">
                                            Stock: {variant.stock_quantity}
                                        </p>
                                    </div>
                                </div>
                                <Button
                                    size="sm"
                                    onClick={() => handleAddToCart(variant)}
                                    disabled={variant.stock_quantity <= 0}
                                >
                                    <Plus className="w-4 h-4" />
                                </Button>
                            </div>
                        </div>
                    ))}
                </div>
            )}

            {!loading && filteredResults.length === 0 && search.length >= 2 && (
                <div className="text-center py-8 text-sm text-slate-400">
                    No se encontraron productos
                </div>
            )}
        </div>
    )
}
