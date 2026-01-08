import { useState } from 'react'
import { Search, Plus } from 'lucide-react'
import { Input } from '@/components/ui/Input'
import { Button } from '@/components/ui/Button'
import { Badge } from '@/components/ui/Badge'
import { supabase } from '@/lib/supabase'
import { useCartStore } from '@/store/cartStore'
import type { ProductVariant, Product } from '@/lib/types'
import { formatCurrency } from '@/lib/utils'

export default function ProductSelector() {
    const [search, setSearch] = useState('')
    const [results, setResults] = useState<(ProductVariant & { products: Product })[]>([])
    const addItem = useCartStore((state) => state.addItem)

    const handleSearch = async (query: string) => {
        setSearch(query)
        if (query.length < 2) {
            setResults([])
            return
        }

        const { data, error } = await supabase
            .from('product_variants')
            .select(`
        *,
        products!inner (
          id,
          code,
          name,
          is_active
        )
      `)
            .eq('is_active', true)
            .eq('products.is_active', true)
            .or(`sku.ilike.%${query}%,products.name.ilike.%${query}%`)
            .limit(10)

        if (!error && data) {
            setResults(data as any)
        } else {
            console.error('Product search error:', error)
            setResults([])
        }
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
        })
        setSearch('')
        setResults([])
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
                />
            </div>

            {/* Results */}
            {results.length > 0 && (
                <div className="space-y-2 max-h-96 overflow-y-auto custom-scrollbar">
                    {results.map((variant) => (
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
        </div>
    )
}
