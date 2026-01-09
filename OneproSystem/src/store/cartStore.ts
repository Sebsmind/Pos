import { create } from 'zustand'
import { toast } from 'sonner'
import type { CartItem, PaymentItem } from '@/lib/types'
import { calculateLineTotal, calculateOrderTotals } from '@/lib/utils'

interface CartState {
    storeId: string | null
    clientId: string | null
    items: CartItem[]
    payments: PaymentItem[]

    setStore: (storeId: string) => void
    setClient: (clientId: string | null) => void

    addItem: (item: Omit<CartItem, 'line_total'> & { stock_quantity?: number }) => void
    updateQuantity: (variantId: string, quantity: number) => void
    updatePrice: (variantId: string, finalPrice: number) => void
    updateDiscount: (variantId: string, discountPercent: number) => void
    updateDesign: (variantId: string, designId: string | null) => void
    removeItem: (variantId: string) => void

    addPayment: (payment: PaymentItem) => void
    removePayment: (index: number) => void

    getCartTotal: () => number
    getPaymentTotal: () => number

    clearCart: () => void
}

export const useCartStore = create<CartState>((set, get) => ({
    storeId: null,
    clientId: null,
    items: [],
    payments: [],

    setStore: (storeId) => set({ storeId }),

    setClient: (clientId) => set({ clientId }),

    addItem: (item) => {
        const { items } = get()

        // Check if item already exists
        const existingIndex = items.findIndex((i) => i.variant_id === item.variant_id)
        const currentInCart = existingIndex >= 0 ? items[existingIndex].quantity : 0
        const requestedQty = item.quantity
        const totalNeeded = currentInCart + requestedQty

        // Stock validation
        if (item.stock_quantity !== undefined && totalNeeded > item.stock_quantity) {
            toast.error('Stock insuficiente', {
                description: `Solo hay ${item.stock_quantity} unidades disponibles`
            })
            return
        }

        if (existingIndex >= 0) {
            // Update quantity of existing item
            const newItems = [...items]
            const existing = newItems[existingIndex]
            existing.quantity += item.quantity
            const { finalPrice, lineTotal } = calculateLineTotal(
                existing.quantity,
                existing.list_price,
                existing.discount_percent
            )
            existing.final_price = finalPrice
            existing.line_total = lineTotal
            set({ items: newItems })
        } else {
            // Add new item
            const { finalPrice, lineTotal } = calculateLineTotal(
                item.quantity,
                item.list_price,
                item.discount_percent
            )
            set({
                items: [...items, { ...item, final_price: finalPrice, line_total: lineTotal }],
            })
        }
    },

    updateQuantity: (variantId, quantity) => {
        const { items } = get()

        // Find the item to check stock
        const targetItem = items.find(i => i.variant_id === variantId)
        if (!targetItem) return

        // Stock validation - check if we have stock_quantity info
        // Note: stock_quantity is stored when item is added from ProductSelector
        const itemStock = (targetItem as any).stock_quantity
        if (itemStock !== undefined && quantity > itemStock) {
            toast.error('No puedes agregar más unidades de las disponibles', {
                description: `Stock máximo: ${itemStock} unidades`
            })
            return
        }

        const newItems = items.map((item) => {
            if (item.variant_id === variantId) {
                const { finalPrice, lineTotal } = calculateLineTotal(
                    quantity,
                    item.list_price,
                    item.discount_percent
                )
                return { ...item, quantity, final_price: finalPrice, line_total: lineTotal }
            }
            return item
        })
        set({ items: newItems })
    },

    updatePrice: (variantId, newBasePrice) => {
        const { items } = get()
        const newItems = items.map((item) => {
            if (item.variant_id === variantId) {
                // Update list_price (base price) and recalculate final_price with current discount
                const { finalPrice, lineTotal } = calculateLineTotal(
                    item.quantity,
                    newBasePrice,
                    item.discount_percent
                )
                return {
                    ...item,
                    list_price: newBasePrice,
                    final_price: finalPrice,
                    line_total: lineTotal
                }
            }
            return item
        })
        set({ items: newItems })
    },

    updateDiscount: (variantId, discountPercent) => {
        const { items } = get()
        const newItems = items.map((item) => {
            if (item.variant_id === variantId) {
                // Calculate final price from list price, not from current final_price
                const { finalPrice, lineTotal } = calculateLineTotal(
                    item.quantity,
                    item.list_price,
                    discountPercent
                )
                return { ...item, discount_percent: discountPercent, final_price: finalPrice, line_total: lineTotal }
            }
            return item
        })
        set({ items: newItems })
    },

    updateDesign: (variantId, designId) => {
        const { items } = get()
        const newItems = items.map((item) => {
            if (item.variant_id === variantId) {
                return { ...item, design_id: designId || undefined }
            }
            return item
        })
        set({ items: newItems })
    },

    removeItem: (variantId) => {
        const { items } = get()
        set({ items: items.filter((item) => item.variant_id !== variantId) })
    },

    addPayment: (payment) => {
        const { payments } = get()
        set({ payments: [...payments, payment] })
    },

    removePayment: (index) => {
        const { payments } = get()
        set({ payments: payments.filter((_, i) => i !== index) })
    },

    getCartTotal: () => {
        const { items } = get()
        return calculateOrderTotals(items).total
    },

    getPaymentTotal: () => {
        const { payments } = get()
        return payments.reduce((sum, p) => sum + p.amount, 0)
    },

    clearCart: () => set({ storeId: null, clientId: null, items: [], payments: [] }),
}))
