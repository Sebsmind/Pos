import { create } from 'zustand'
import type { CartItem, PaymentItem } from '@/lib/types'
import { calculateLineTotal, calculateOrderTotals } from '@/lib/utils'

interface CartState {
    storeId: string | null
    clientId: string | null
    items: CartItem[]
    payments: PaymentItem[]

    setStore: (storeId: string) => void
    setClient: (clientId: string | null) => void

    addItem: (item: Omit<CartItem, 'line_total'>) => void
    updateQuantity: (variantId: string, quantity: number) => void
    updatePrice: (variantId: string, finalPrice: number) => void
    updateDiscount: (variantId: string, discountPercent: number) => void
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

    updatePrice: (variantId, finalPrice) => {
        const { items } = get()
        const newItems = items.map((item) => {
            if (item.variant_id === variantId) {
                const lineTotal = finalPrice * item.quantity
                // Recalculate discount percent based on new price
                const discountPercent = ((item.list_price - finalPrice) / item.list_price) * 100
                return { ...item, final_price: finalPrice, discount_percent: discountPercent, line_total: lineTotal }
            }
            return item
        })
        set({ items: newItems })
    },

    updateDiscount: (variantId, discountPercent) => {
        const { items } = get()
        const newItems = items.map((item) => {
            if (item.variant_id === variantId) {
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
