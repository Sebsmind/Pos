import { useState, useEffect } from 'react'
import { CreditCard, Plus, Trash2 } from 'lucide-react'
import { toast } from 'sonner'
import {
    Dialog,
    DialogContent,
    DialogHeader,
    DialogTitle,
    DialogFooter,
} from '@/components/ui/Dialog'
import { Button } from '@/components/ui/Button'
import { Input } from '@/components/ui/Input'
import { Textarea } from '@/components/ui/Textarea'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/Select'
import { supabase } from '@/lib/supabase'
import { useCartStore } from '@/store/cartStore'
import { useAuthStore } from '@/store/authStore'
import { formatCurrency } from '@/lib/utils'
import type { GlobalVar, PaymentItem } from '@/lib/types'

interface CheckoutModalProps {
    open: boolean
    onClose: () => void
    clientId: string | null
    storeId: string | null
    onSuccess: (orderId: string) => void
}

export default function CheckoutModal({
    open,
    onClose,
    clientId,
    storeId,
    onSuccess,
}: CheckoutModalProps) {
    const [paymentMethods, setPaymentMethods] = useState<GlobalVar[]>([])
    const [payments, setPayments] = useState<PaymentItem[]>([])
    const [currentPayment, setCurrentPayment] = useState({ method: '', amount: 0 })
    const [orderNotes, setOrderNotes] = useState('')
    const [loading, setLoading] = useState(false)

    const { items, getCartTotal, clearCart } = useCartStore()
    const user = useAuthStore((state) => state.user)
    const cartTotal = getCartTotal()

    useEffect(() => {
        if (open) {
            loadPaymentMethods()
        }
    }, [open])

    const loadPaymentMethods = async () => {
        const { data, error } = await supabase
            .from('global_vars')
            .select('*')
            .eq('category', 'payment_methods')
            .eq('is_active', true)
            .order('label')

        if (!error && data) {
            setPaymentMethods(data)
        }
    }

    const addPayment = () => {
        if (!currentPayment.method || currentPayment.amount <= 0) return

        setPayments([...payments, currentPayment])
        setCurrentPayment({ method: '', amount: 0 })
    }

    const removePayment = (index: number) => {
        setPayments(payments.filter((_, i) => i !== index))
    }

    const getPaymentTotal = () => {
        return payments.reduce((sum, p) => sum + p.amount, 0)
    }

    const handleCheckout = async () => {
        // Debug logging FIRST - before any validation
        console.log('Checkout clicked. Params:', {
            clientId,
            storeId,
            userId: user?.id,
            paymentTotal: getPaymentTotal(),
            cartTotal,
            remaining: cartTotal - getPaymentTotal()
        })

        // Validation - Only require client (dev mode: allow anonymous users)
        if (!clientId) {
            toast.error('Debes seleccionar un cliente')
            console.log('Validation failed:', { clientId })
            return
        }

        // Payment validation
        if (getPaymentTotal() !== cartTotal) {
            toast.error('El total de pagos debe coincidir con el total del carrito')
            console.log('Payment mismatch:', { paymentTotal: getPaymentTotal(), cartTotal })
            return
        }

        console.log('Starting checkout:', {
            clientId,
            storeId,
            userId: user?.id,
            items: items.length,
            cartTotal,
            payments: payments.length
        })

        // Get company_id from profile
        const profile = useAuthStore.getState().profile
        if (!profile?.company_id) {
            toast.error('Sesión inválida. Por favor, inicia sesión nuevamente.')
            return
        }

        setLoading(true)

        try {
            // Step 1: Create order - FIXED schema alignment
            console.log('Creating order...')
            const { data: order, error: orderError } = await supabase
                .from('orders')
                .insert({
                    company_id: profile.company_id,
                    client_id: clientId,
                    total: cartTotal,
                    subtotal: cartTotal, // Using total as proxy
                    tax_amount: 0,
                    discount_amount: 0,
                    status: 'Creado',
                    notes: orderNotes || null,
                } as any)
                .select()
                .single()

            if (orderError) {
                console.error('Order creation failed:', orderError)
                throw orderError
            }
            console.log('Order created:', order.id)

            // Step 2: Create order items - FIXED schema alignment
            console.log('Creating order items...')
            const orderItems = items.map((item) => ({
                company_id: profile.company_id,
                order_id: order.id,
                variant_id: item.variant_id,
                quantity: item.quantity,
                list_price: item.list_price,
                discount_percent: item.discount_percent,
                final_price: item.final_price,
                line_total: item.line_total,
                design_id: item.design_id || null,
            }))

            const { error: itemsError } = await supabase
                .from('order_items')
                .insert(orderItems)

            if (itemsError) {
                console.error('Order items creation failed:', itemsError)
                throw itemsError
            }
            console.log('Order items created:', orderItems.length)

            // Step 3: Deduct stock (SIMPLIFIED - direct update only)
            console.log('Updating stock...')
            for (const item of items) {
                const { data: variant, error: variantError } = await supabase
                    .from('product_variants')
                    .select('stock_quantity')
                    .eq('id', item.variant_id)
                    .single()

                if (variantError) {
                    console.error('Stock read failed for variant:', item.variant_id, variantError)
                    throw variantError
                }

                if (variant) {
                    const newStock = variant.stock_quantity - item.quantity
                    console.log(`Updating stock for ${item.variant_id}: ${variant.stock_quantity} -> ${newStock}`)

                    const { error: updateError } = await supabase
                        .from('product_variants')
                        .update({ stock_quantity: newStock })
                        .eq('id', item.variant_id)

                    if (updateError) {
                        console.error('Stock update failed:', updateError)
                        throw updateError
                    }
                }
            }
            console.log('Stock updated successfully')

            // Step 4: Record inventory movements for audit trail
            console.log('Recording inventory movements...')
            for (const item of items) {
                const variant = await supabase
                    .from('product_variants')
                    .select('stock_quantity')
                    .eq('id', item.variant_id)
                    .single()

                if (variant.data) {
                    const stockBefore = variant.data.stock_quantity + item.quantity

                    const { error: movementError } = await supabase
                        .from('inventory_movements')
                        .insert({
                            company_id: profile.company_id,
                            variant_id: item.variant_id,
                            movement_type: 'out',
                            quantity: item.quantity,
                            reason: 'Sale',
                            reference_type: 'order',
                            reference_id: order.id,
                            stock_before: stockBefore,
                            stock_after: variant.data.stock_quantity,
                            created_by: user?.id || null,
                        })

                    if (movementError) {
                        console.error('Movement record failed:', movementError)
                        // Don't throw - allow order to complete even if audit fails
                    }
                }
            }
            console.log('Inventory movements recorded')

            console.log('Checkout completed successfully!')
            toast.success('Venta realizada con éxito', {
                description: `Orden #${order.id}`
            })
            clearCart()
            onSuccess(order.id)
            onClose()
        } catch (error: any) {
            console.error('Checkout failed:', {
                error,
                message: error?.message,
                details: error?.details,
                hint: error?.hint,
                code: error?.code
            })
            toast.error('Error al procesar la venta', {
                description: error?.message || 'Intente nuevamente'
            })
        } finally {
            setLoading(false)
        }
    }

    const paymentTotal = getPaymentTotal()
    const remaining = cartTotal - paymentTotal

    return (
        <Dialog open={open} onOpenChange={onClose}>
            <DialogContent className="max-w-2xl">
                <DialogHeader>
                    <DialogTitle>Procesar Pago</DialogTitle>
                </DialogHeader>

                <div className="space-y-4">
                    {/* Summary */}
                    <div className="p-4 bg-slate-50 rounded-[0.75rem]">
                        <div className="flex justify-between items-center">
                            <span className="font-medium">Total de la venta:</span>
                            <span className="text-2xl font-bold text-primary">{formatCurrency(cartTotal)}</span>
                        </div>
                    </div>

                    {/* Payment Methods */}
                    <div className="space-y-3">
                        <h3 className="font-medium text-slate-900">Métodos de Pago</h3>

                        {/* Existing Payments */}
                        {payments.map((payment, index) => {
                            const method = paymentMethods.find((m) => m.id === payment.method)
                            return (
                                <div
                                    key={index}
                                    className="flex items-center justify-between p-3 bg-green-50 border border-green-200 rounded-[0.75rem]"
                                >
                                    <div>
                                        <p className="font-medium text-slate-900">{method?.label}</p>
                                        <p className="text-sm text-slate-600">{formatCurrency(payment.amount)}</p>
                                    </div>
                                    <Button variant="ghost" size="icon" onClick={() => removePayment(index)}>
                                        <Trash2 className="w-4 h-4 text-destructive" />
                                    </Button>
                                </div>
                            )
                        })}

                        {/* Add Payment */}
                        {remaining > 0 && (
                            <div className="flex gap-2">
                                <Select
                                    value={currentPayment.method}
                                    onValueChange={(value) => setCurrentPayment({ ...currentPayment, method: value })}
                                >
                                    <SelectTrigger className="flex-1">
                                        <SelectValue placeholder="Método de pago" />
                                    </SelectTrigger>
                                    <SelectContent>
                                        {paymentMethods.map((method) => (
                                            <SelectItem key={method.id} value={method.id}>
                                                {method.label}
                                            </SelectItem>
                                        ))}
                                    </SelectContent>
                                </Select>

                                <Input
                                    type="number"
                                    step="100"
                                    min="0"
                                    placeholder="Monto"
                                    value={currentPayment.amount || ''}
                                    onChange={(e) =>
                                        setCurrentPayment({
                                            ...currentPayment,
                                            amount: parseFloat(e.target.value) || 0,
                                        })
                                    }
                                    className="w-32"
                                />

                                <Button variant="outline" size="icon" onClick={addPayment}>
                                    <Plus className="w-4 h-4" />
                                </Button>
                            </div>
                        )}
                    </div>

                    {/* Order Notes */}
                    <div className="space-y-2">
                        <label className="text-sm font-medium text-slate-900">Notas del Pedido</label>
                        <Textarea
                            value={orderNotes}
                            onChange={(e: React.ChangeEvent<HTMLTextAreaElement>) => setOrderNotes(e.target.value)}
                            placeholder="Observaciones, instrucciones especiales, detalles de producción..."
                            className="min-h-[80px] resize-none"
                        />
                    </div>

                    {/* Payment Summary */}
                    <div className="p-4 border border-border rounded-[0.75rem] space-y-2">
                        <div className="flex justify-between text-sm">
                            <span>Total pagado:</span>
                            <span className="font-medium">{formatCurrency(paymentTotal)}</span>
                        </div>
                        <div className="flex justify-between text-sm">
                            <span>Restante:</span>
                            <span
                                className={`font-medium ${remaining > 0 ? 'text-destructive' : 'text-green-600'
                                    }`}
                            >
                                {formatCurrency(remaining)}
                            </span>
                        </div>
                    </div>
                </div>

                <DialogFooter>
                    <Button variant="outline" onClick={onClose} disabled={loading}>
                        Cancelar
                    </Button>
                    <Button
                        onClick={handleCheckout}
                        disabled={loading || remaining !== 0}
                        className="min-w-32"
                    >
                        {loading ? (
                            'Procesando...'
                        ) : (
                            <>
                                <CreditCard className="w-4 h-4 mr-2" />
                                Finalizar Venta
                            </>
                        )}
                    </Button>
                </DialogFooter>
            </DialogContent>
        </Dialog>
    )
}
