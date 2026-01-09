import { Trash2, Minus, Plus, ShoppingCart, Palette } from 'lucide-react'
import { Button } from '@/components/ui/Button'
import { Input } from '@/components/ui/Input'
import { Badge } from '@/components/ui/Badge'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/Select'
import { useCartStore } from '@/store/cartStore'
import { formatCurrency } from '@/lib/utils'
import { supabase } from '@/lib/supabase'
import { useEffect, useState } from 'react'

interface Design {
    id: string
    name: string
    code: string
}

export default function Cart() {
    const { items, updateQuantity, updatePrice, updateDiscount, updateDesign, removeItem, getCartTotal } =
        useCartStore()
    const [designs, setDesigns] = useState<Design[]>([])

    // Fetch available designs on mount
    useEffect(() => {
        const fetchDesigns = async () => {
            const { data, error } = await supabase
                .from('design_assets')
                .select('id, name, code')
                .eq('is_active', true)
                .order('name')

            if (!error && data) {
                setDesigns(data)
            }
        }
        fetchDesigns()
    }, [])

    if (items.length === 0) {
        return (
            <div className="flex items-center justify-center h-64 text-slate-400">
                <div className="text-center">
                    <ShoppingCart className="w-16 h-16 mx-auto mb-3 text-slate-300" />
                    <p className="text-lg font-medium">Carrito vacío</p>
                    <p className="text-sm">Agrega productos para comenzar</p>
                </div>
            </div>
        )
    }

    return (
        <div className="flex flex-col h-full">
            {/* Cart Items List */}
            <div className="flex-1 overflow-y-auto custom-scrollbar space-y-0">
                {items.map((item, index) => (
                    <div
                        key={item.variant_id}
                        className={`p-4 ${index !== items.length - 1 ? 'border-b border-slate-100' : ''} hover:bg-slate-50/50 transition-colors`}
                    >
                        <div className="flex items-start justify-between gap-3 mb-3">
                            <div className="flex-1 min-w-0">
                                <h4 className="font-semibold text-slate-900 text-sm mb-1 truncate">{item.product_name}</h4>
                                <p className="text-xs text-slate-500 mb-2">{item.sku}</p>
                                <div className="flex flex-wrap gap-1">
                                    {Object.entries(item.variant_attributes).map(([key, value]) => (
                                        <Badge key={key} variant="secondary" className="text-xs bg-slate-100 text-slate-600 border-0">
                                            {key}: {value}
                                        </Badge>
                                    ))}
                                </div>
                                {item.design_code && (
                                    <Badge variant="outline" className="mt-1 text-xs">
                                        Diseño: {item.design_code}
                                    </Badge>
                                )}
                            </div>
                            <Button
                                variant="ghost"
                                size="icon"
                                onClick={() => removeItem(item.variant_id)}
                                className="h-8 w-8 text-slate-400 hover:text-destructive"
                            >
                                <Trash2 className="w-4 h-4" />
                            </Button>
                        </div>

                        {/* Design Selector */}
                        <div className="flex items-center gap-2 mb-2">
                            <Palette className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                            <Select
                                value={item.design_id || 'none'}
                                onValueChange={(value) => updateDesign(item.variant_id, value === 'none' ? null : value)}
                            >
                                <SelectTrigger className="h-8 text-xs flex-1">
                                    <SelectValue placeholder="Seleccionar diseño" />
                                </SelectTrigger>
                                <SelectContent>
                                    <SelectItem value="none">Sin diseño</SelectItem>
                                    {designs.map((design) => (
                                        <SelectItem key={design.id} value={design.id}>
                                            {design.code} - {design.name}
                                        </SelectItem>
                                    ))}
                                </SelectContent>
                            </Select>
                        </div>

                        {/* Quantity Controls - Unified Group */}
                        <div className="flex items-center gap-2 mb-2">
                            <span className="text-xs text-slate-600 w-14 shrink-0">Cant:</span>
                            <div className="flex items-center gap-0 border border-slate-200 rounded-lg overflow-hidden bg-white">
                                <Button
                                    variant="ghost"
                                    size="icon"
                                    className="h-8 w-8 rounded-none hover:bg-slate-100"
                                    onClick={() => updateQuantity(item.variant_id, Math.max(1, item.quantity - 1))}
                                >
                                    <Minus className="w-3 h-3" />
                                </Button>
                                <Input
                                    type="number"
                                    min="1"
                                    value={item.quantity || 1}
                                    onChange={(e) =>
                                        updateQuantity(item.variant_id, Math.max(1, parseInt(e.target.value) || 1))
                                    }
                                    onFocus={(e) => e.target.select()}
                                    className="h-8 w-14 text-center border-0 border-x border-slate-200 rounded-none text-sm font-medium"
                                />
                                <Button
                                    variant="ghost"
                                    size="icon"
                                    className="h-8 w-8 rounded-none hover:bg-slate-100"
                                    onClick={() => updateQuantity(item.variant_id, item.quantity + 1)}
                                >
                                    <Plus className="w-3 h-3" />
                                </Button>
                            </div>
                        </div>

                        {/* Price Override */}
                        <div className="flex items-center gap-2 mb-2">
                            <span className="text-xs text-slate-600 w-14 shrink-0">Precio:</span>
                            <Input
                                type="number"
                                step="100"
                                min="0"
                                value={item.list_price || 0}
                                onChange={(e) =>
                                    updatePrice(item.variant_id, Math.max(0, parseFloat(e.target.value) || 0))
                                }
                                onFocus={(e) => e.target.select()}
                                className="h-8 flex-1 text-sm"
                            />
                            <span className="text-xs text-slate-500 whitespace-nowrap">
                                Desc: {item.discount_percent.toFixed(0)}%
                            </span>
                        </div>

                        {/* Discount */}
                        <div className="flex items-center gap-2 mb-3">
                            <span className="text-xs text-slate-600 w-14 shrink-0">Desc %:</span>
                            <Input
                                type="number"
                                step="1"
                                min="0"
                                max="100"
                                value={item.discount_percent || 0}
                                onChange={(e) =>
                                    updateDiscount(
                                        item.variant_id,
                                        Math.max(0, Math.min(100, parseFloat(e.target.value) || 0))
                                    )
                                }
                                onFocus={(e) => e.target.select()}
                                className="h-8 w-20 text-sm"
                            />
                        </div>

                        {/* Line Total */}
                        <div className="flex items-center justify-between pt-2 border-t border-slate-100">
                            <span className="text-xs font-medium text-slate-600">Subtotal:</span>
                            <span className="text-base font-bold text-primary">
                                {formatCurrency(item.line_total)}
                            </span>
                        </div>
                    </div>
                ))}
            </div>

            {/* Cart Total - Anchored Footer */}
            <div className="shrink-0 border-t-2 border-slate-200 bg-gradient-to-br from-primary/5 to-accent/5 p-4">
                <div className="flex items-center justify-between mb-1">
                    <span className="text-sm font-medium text-slate-700">Total:</span>
                    <span className="text-3xl font-bold text-primary">
                        {formatCurrency(getCartTotal())}
                    </span>
                </div>
                <p className="text-xs text-slate-500 text-right">{items.length} {items.length === 1 ? 'artículo' : 'artículos'}</p>
            </div>
        </div>
    )
}
