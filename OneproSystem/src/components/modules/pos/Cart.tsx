import { Trash2, Minus, Plus } from 'lucide-react'
import { Button } from '@/components/ui/Button'
import { Input } from '@/components/ui/Input'
import { Badge } from '@/components/ui/Badge'
import { useCartStore } from '@/store/cartStore'
import { formatCurrency } from '@/lib/utils'

export default function Cart() {
    const { items, updateQuantity, updatePrice, updateDiscount, removeItem, getCartTotal } =
        useCartStore()

    if (items.length === 0) {
        return (
            <div className="flex items-center justify-center h-64 text-slate-400">
                <div className="text-center">
                    <p className="text-lg">Carrito vacío</p>
                    <p className="text-sm">Agrega productos para comenzar</p>
                </div>
            </div>
        )
    }

    return (
        <div className="space-y-4">
            <div className="space-y-3 max-h-96 overflow-y-auto custom-scrollbar">
                {items.map((item) => (
                    <div
                        key={item.variant_id}
                        className="p-4 border border-border rounded-[0.75rem] hover:border-primary/30 transition-colors"
                    >
                        <div className="flex items-start justify-between gap-3">
                            <div className="flex-1">
                                <h4 className="font-medium text-slate-900">{item.product_name}</h4>
                                <p className="text-sm text-slate-600">{item.sku}</p>
                                <div className="flex flex-wrap gap-1 mt-1">
                                    {Object.entries(item.variant_attributes).map(([key, value]) => (
                                        <Badge key={key} variant="secondary" className="text-xs">
                                            {key}: {value}
                                        </Badge>
                                    ))}
                                </div>
                                {item.design_code && (
                                    <Badge variant="outline" className="mt-1">
                                        Diseño: {item.design_code}
                                    </Badge>
                                )}
                            </div>
                            <Button
                                variant="ghost"
                                size="icon"
                                onClick={() => removeItem(item.variant_id)}
                            >
                                <Trash2 className="w-4 h-4 text-destructive" />
                            </Button>
                        </div>

                        {/* Quantity Controls */}
                        <div className="flex items-center gap-2 mt-3">
                            <span className="text-sm text-slate-600 w-16">Cant:</span>
                            <div className="flex items-center gap-1">
                                <Button
                                    variant="outline"
                                    size="icon"
                                    className="h-8 w-8"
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
                                    className="h-8 w-16 text-center"
                                />
                                <Button
                                    variant="outline"
                                    size="icon"
                                    className="h-8 w-8"
                                    onClick={() => updateQuantity(item.variant_id, item.quantity + 1)}
                                >
                                    <Plus className="w-3 h-3" />
                                </Button>
                            </div>
                        </div>

                        {/* Price Override */}
                        <div className="flex items-center gap-2 mt-2">
                            <span className="text-sm text-slate-600 w-16">Precio:</span>
                            <Input
                                type="number"
                                step="100"
                                min="0"
                                value={item.list_price || 0}
                                onChange={(e) =>
                                    updatePrice(item.variant_id, Math.max(0, parseFloat(e.target.value) || 0))
                                }
                                onFocus={(e) => e.target.select()}
                                className="h-8 flex-1"
                            />
                            <span className="text-xs text-slate-500">
                                Desc: {item.discount_percent.toFixed(0)}%
                            </span>
                        </div>

                        {/* Discount */}
                        <div className="flex items-center gap-2 mt-2">
                            <span className="text-sm text-slate-600 w-16">Desc %:</span>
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
                                className="h-8 w-24"
                            />
                        </div>

                        {/* Line Total */}
                        <div className="flex items-center justify-between mt-3 pt-3 border-t border-border">
                            <span className="text-sm font-medium text-slate-700">Subtotal:</span>
                            <span className="text-lg font-bold text-primary">
                                {formatCurrency(item.line_total)}
                            </span>
                        </div>
                    </div>
                ))
                }
            </div >

            {/* Cart Total */}
            < div className="p-4 bg-gradient-to-br from-primary/10 to-accent/10 rounded-[0.75rem] border-2 border-primary/30" >
                <div className="flex items-center justify-between">
                    <span className="text-lg font-semibold text-slate-900">Total:</span>
                    <span className="text-2xl font-bold text-primary">
                        {formatCurrency(getCartTotal())}
                    </span>
                </div>
            </div >
        </div >
    )
}
