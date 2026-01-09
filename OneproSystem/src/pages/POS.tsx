import { useState } from 'react'
import { motion } from 'framer-motion'
import { ShoppingBag } from 'lucide-react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/Button'
import ClientSelector from '@/components/modules/pos/ClientSelector'
import StoreSelector from '@/components/modules/pos/StoreSelector'
import ProductSelector from '@/components/modules/pos/ProductSelector'
import Cart from '@/components/modules/pos/Cart'
import CheckoutModal from '@/components/modules/pos/CheckoutModal'
import { useCartStore } from '@/store/cartStore'
import type { Client } from '@/lib/types'

export default function POSPage() {
    const [selectedClient, setSelectedClient] = useState<Client | null>(null)
    const [showCheckout, setShowCheckout] = useState(false)
    const { storeId, setStore, setClient, items } = useCartStore()

    const handleClientSelect = (client: Client | null) => {
        setSelectedClient(client)
        setClient(client?.id || null)
    }

    const handleStoreSelect = (store: string) => {
        setStore(store)
    }

    const handleCheckoutSuccess = (orderId: string) => {
        toast.success('Venta completada exitosamente', {
            description: `Orden #${orderId}`,
            duration: 5000
        })
        setSelectedClient(null)
        // Here you could generate PDF pre-invoice
    }

    const canCheckout = items.length > 0 && selectedClient

    return (
        <div className="h-[calc(100vh-4rem)] bg-slate-50 p-4 overflow-hidden">
            <motion.div
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                className="h-full"
            >
                {/* Two-Column Grid Layout */}
                <div className="grid grid-cols-12 gap-4 h-full">
                    {/* LEFT COLUMN: Catalog Area (8 cols) */}
                    <div className="col-span-12 lg:col-span-8 flex flex-col gap-4 overflow-hidden">
                        {/* Top Bar: Client & Store Selection (Compact Horizontal) */}
                        <div className="bg-white rounded-xl shadow-sm border border-slate-100 p-4">
                            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                <ClientSelector
                                    selectedClient={selectedClient}
                                    onClientSelect={handleClientSelect}
                                />
                                <StoreSelector selectedStore={storeId} onStoreSelect={handleStoreSelect} />
                            </div>
                        </div>

                        {/* Product Catalog Panel */}
                        <div className="flex-1 bg-white rounded-xl shadow-sm border border-slate-100 overflow-hidden flex flex-col">
                            <div className="p-4 border-b border-slate-100">
                                <h2 className="text-lg font-semibold text-slate-900">Catálogo de Productos</h2>
                            </div>
                            <div className="flex-1 overflow-y-auto p-4">
                                <ProductSelector />
                            </div>
                        </div>
                    </div>

                    {/* RIGHT COLUMN: Cart Sidebar (4 cols) */}
                    <div className="col-span-12 lg:col-span-4 flex flex-col gap-4 overflow-hidden">
                        {/* Cart Panel */}
                        <div className="flex-1 bg-white rounded-2xl shadow-lg border border-slate-100 overflow-hidden flex flex-col">
                            {/* Cart Header */}
                            <div className="p-4 border-b border-slate-200 bg-gradient-to-r from-primary/5 to-accent/5">
                                <div className="flex items-center justify-between">
                                    <div className="flex items-center gap-2">
                                        <ShoppingBag className="w-5 h-5 text-primary" />
                                        <h2 className="text-lg font-bold text-slate-900">Carrito</h2>
                                    </div>
                                    <div className="text-sm text-slate-600">
                                        {items.length} {items.length === 1 ? 'item' : 'items'}
                                    </div>
                                </div>
                            </div>

                            {/* Cart Content (flex-1 for full height) */}
                            <div className="flex-1 overflow-hidden">
                                <Cart />
                            </div>

                            {/* Checkout Button (anchored at bottom) */}
                            <div className="p-4 border-t-2 border-slate-200 bg-white">
                                <Button
                                    size="lg"
                                    onClick={() => setShowCheckout(true)}
                                    disabled={!canCheckout}
                                    className="w-full h-12 text-base font-semibold"
                                >
                                    <ShoppingBag className="w-5 h-5 mr-2" />
                                    Procesar Pago
                                </Button>
                                {!selectedClient && items.length > 0 && (
                                    <p className="text-xs text-center text-amber-600 mt-2">
                                        Selecciona un cliente para continuar
                                    </p>
                                )}
                            </div>
                        </div>
                    </div>
                </div>
            </motion.div>

            {/* Checkout Modal */}
            <CheckoutModal
                open={showCheckout}
                onClose={() => setShowCheckout(false)}
                clientId={selectedClient?.id || null}
                storeId={storeId}
                onSuccess={handleCheckoutSuccess}
            />
        </div>
    )
}
