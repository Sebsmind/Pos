import { useState, useEffect, useMemo } from 'react'
import { Search } from 'lucide-react'
import { toast } from 'sonner'
import { Input } from '@/components/ui/Input'
import { supabase } from '@/lib/supabase'
import { useCartStore } from '@/store/cartStore'
import type { ProductVariant, Product } from '@/lib/types'
import POSProductCard from './POSProductCard'

interface GroupedProduct {
    id: string
    name: string
    code: string
    variants: (ProductVariant & { products: Product })[]
}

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

    // Group variants by product
    const groupedProducts = useMemo(() => {
        const groups: Record<string, GroupedProduct> = {}

        filteredResults.forEach((variant) => {
            const productId = variant.products.id
            if (!groups[productId]) {
                groups[productId] = {
                    id: productId,
                    name: variant.products.name,
                    code: variant.products.code,
                    variants: []
                }
            }
            groups[productId].variants.push(variant)
        })

        return Object.values(groups)
    }, [filteredResults])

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


            {/* Results - Grouped Products */}
            {!loading && groupedProducts.length > 0 && (
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 max-h-[600px] overflow-y-auto custom-scrollbar">
                    {groupedProducts.map((product) => (
                        <POSProductCard
                            key={product.id}
                            product={product}
                            onAddToCart={handleAddToCart}
                        />
                    ))}
                </div>
            )}

            {!loading && groupedProducts.length === 0 && search.length >= 2 && (
                <div className="text-center py-12 text-sm text-slate-400">
                    <p className="text-lg mb-1">No se encontraron productos</p>
                    <p>Intenta con otra búsqueda</p>
                </div>
            )}
        </div>
    )
}
