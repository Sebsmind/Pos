import { useState, useEffect, useMemo } from 'react'
import { Plus } from 'lucide-react'
import { Button } from '@/components/ui/Button'
import { Badge } from '@/components/ui/Badge'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/Select'
import type { ProductVariant, Product } from '@/lib/types'
import { formatCurrency } from '@/lib/utils'

interface GroupedProduct {
    id: string
    name: string
    code: string
    variants: (ProductVariant & { products: Product })[]
}

interface POSProductCardProps {
    product: GroupedProduct
    onAddToCart: (variant: ProductVariant & { products: Product }) => void
}

export default function POSProductCard({ product, onAddToCart }: POSProductCardProps) {
    const [selectedAttributes, setSelectedAttributes] = useState<Record<string, string>>({})

    // Extract all unique attribute keys and their possible values
    const attributeOptions = useMemo(() => {
        const options: Record<string, Set<string>> = {}

        product.variants.forEach((variant) => {
            const attrs = variant.attributes as Record<string, string>
            Object.entries(attrs).forEach(([key, value]) => {
                if (!options[key]) {
                    options[key] = new Set()
                }
                options[key].add(value)
            })
        })

        // Convert Sets to sorted arrays
        const result: Record<string, string[]> = {}
        Object.entries(options).forEach(([key, valueSet]) => {
            result[key] = Array.from(valueSet).sort()
        })

        return result
    }, [product.variants])

    // Auto-select first option for each attribute on mount
    useEffect(() => {
        const initialSelection: Record<string, string> = {}
        Object.entries(attributeOptions).forEach(([key, values]) => {
            if (values.length > 0) {
                initialSelection[key] = values[0]
            }
        })
        setSelectedAttributes(initialSelection)
    }, [attributeOptions])

    // Find the current variant based on selected attributes
    const currentVariant = useMemo(() => {
        const attributeKeys = Object.keys(attributeOptions)
        const allSelected = attributeKeys.every(key => selectedAttributes[key])

        if (!allSelected) return null

        return product.variants.find((variant) => {
            const variantAttrs = variant.attributes as Record<string, string>
            return attributeKeys.every(key => variantAttrs[key] === selectedAttributes[key])
        })
    }, [product.variants, selectedAttributes, attributeOptions])

    // Calculate price range
    const priceRange = useMemo(() => {
        const prices = product.variants.map(v => v.list_price)
        const minPrice = Math.min(...prices)
        const maxPrice = Math.max(...prices)

        if (minPrice === maxPrice) {
            return formatCurrency(minPrice)
        }
        return `${formatCurrency(minPrice)} - ${formatCurrency(maxPrice)}`
    }, [product.variants])

    // Calculate total stock
    const totalStock = useMemo(() => {
        return product.variants.reduce((sum, v) => sum + v.stock_quantity, 0)
    }, [product.variants])

    const handleAttributeChange = (key: string, value: string) => {
        setSelectedAttributes(prev => ({ ...prev, [key]: value }))
    }

    const handleAddToCart = () => {
        if (currentVariant) {
            onAddToCart(currentVariant)
        }
    }

    const isOutOfStock = currentVariant ? currentVariant.stock_quantity <= 0 : totalStock <= 0
    const canAddToCart = currentVariant && currentVariant.stock_quantity > 0

    return (
        <div
            className={`bg-white border border-slate-100 rounded-xl overflow-hidden shadow-sm hover:shadow-md transition-all duration-200 flex flex-col ${isOutOfStock ? 'opacity-60 grayscale' : ''
                }`}
        >
            {/* Card Header */}
            <div className="p-4 flex-1">
                <h3 className="font-semibold text-slate-900 text-base mb-1 line-clamp-2">
                    {product.name}
                </h3>
                <p className="text-xs text-slate-500 mb-3">{product.code}</p>

                {/* Variant Selectors */}
                {Object.keys(attributeOptions).length > 0 && (
                    <div className="space-y-2 mb-3">
                        {Object.entries(attributeOptions).map(([attrKey, attrValues]) => (
                            <div key={attrKey}>
                                <label className="text-xs font-medium text-slate-600 mb-1 block capitalize">
                                    {attrKey}
                                </label>
                                <Select
                                    value={selectedAttributes[attrKey] || ''}
                                    onValueChange={(value) => handleAttributeChange(attrKey, value)}
                                >
                                    <SelectTrigger className="h-9 text-sm">
                                        <SelectValue placeholder={`Seleccionar ${attrKey}`} />
                                    </SelectTrigger>
                                    <SelectContent>
                                        {attrValues.map((value) => (
                                            <SelectItem key={value} value={value}>
                                                {value}
                                            </SelectItem>
                                        ))}
                                    </SelectContent>
                                </Select>
                            </div>
                        ))}
                    </div>
                )}

                {/* Current Variant Info */}
                {currentVariant && (
                    <div className="flex flex-wrap gap-1 mb-2">
                        <Badge variant="secondary" className="text-xs bg-slate-50 text-slate-600 border-0">
                            SKU: {currentVariant.sku}
                        </Badge>
                    </div>
                )}
            </div>

            {/* Card Footer */}
            <div className="px-4 py-3 bg-slate-50/50 border-t border-slate-100 flex items-center justify-between">
                <div>
                    <p className="text-lg font-bold text-primary">
                        {currentVariant ? formatCurrency(currentVariant.list_price) : priceRange}
                    </p>
                    <p className={`text-xs ${isOutOfStock ? 'text-red-600 font-medium' : 'text-slate-500'}`}>
                        {currentVariant
                            ? currentVariant.stock_quantity <= 0
                                ? 'Sin stock'
                                : `Stock: ${currentVariant.stock_quantity}`
                            : totalStock <= 0
                                ? 'Sin stock'
                                : `Stock total: ${totalStock}`
                        }
                    </p>
                </div>
                <Button
                    size="sm"
                    onClick={handleAddToCart}
                    disabled={!canAddToCart}
                    className="rounded-full w-10 h-10 p-0 shadow-sm hover:shadow-md"
                >
                    <Plus className="w-5 h-5" />
                </Button>
            </div>
        </div>
    )
}
