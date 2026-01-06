import { type ClassValue, clsx } from 'clsx'
import { twMerge } from 'tailwind-merge'

/**
 * Merge class names with Tailwind CSS
 */
export function cn(...inputs: ClassValue[]) {
    return twMerge(clsx(inputs))
}

/**
 * Format currency in Colombian Pesos (COP)
 */
export function formatCurrency(amount: number): string {
    return new Intl.NumberFormat('es-CO', {
        style: 'currency',
        currency: 'COP',
        minimumFractionDigits: 0,
        maximumFractionDigits: 0,
    }).format(amount)
}

/**
 * Format date to local string
 */
export function formatDate(date: string | Date): string {
    const d = typeof date === 'string' ? new Date(date) : date
    return new Intl.DateTimeFormat('es-CO', {
        year: 'numeric',
        month: 'long',
        day: 'numeric',
    }).format(d)
}

/**
 * Format date and time
 */
export function formatDateTime(date: string | Date): string {
    const d = typeof date === 'string' ? new Date(date) : date
    return new Intl.DateTimeFormat('es-CO', {
        year: 'numeric',
        month: 'short',
        day: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
    }).format(d)
}

/**
 * Calculate line total with discount
 */
export function calculateLineTotal(
    quantity: number,
    listPrice: number,
    discountPercent: number = 0
): { finalPrice: number; lineTotal: number } {
    const finalPrice = listPrice * (1 - discountPercent / 100)
    const lineTotal = finalPrice * quantity
    return { finalPrice, lineTotal }
}

/**
 * Calculate order totals
 */
export function calculateOrderTotals(items: Array<{ line_total: number }>) {
    const subtotal = items.reduce((sum, item) => sum + item.line_total, 0)
    return {
        subtotal,
        tax_amount: 0, // Tax calculation can be added here
        total: subtotal,
    }
}
