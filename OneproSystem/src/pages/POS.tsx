import { useState } from 'react'
import { motion } from 'framer-motion'
import { toast } from 'sonner'
import { ShoppingBag } from 'lucide-react'
import { Button } from '@/components/ui/Button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/Card'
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
    const { storeId, setStore, setClient, items, getCartTotal } = useCartStore()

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

    const canCheckout = items.length > 0 && selectedClient && storeId

    return (
        <div className="min-h-screen bg-gradient-to-br from-slate-50 to-slate-100 p-6 pb-24">
            <motion.div
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                className="max-w-7xl mx-auto"
            >
                {/* Header */}
                <div className="flex items-center justify-between mb-6">
                    <div>
                        <h1 className="text-3xl font-bold text-slate-900">Punto de Venta</h1>
                        <p className="text-slate-600">Sistema POS</p>
                    </div>
                    <Button
                        size="lg"
                        onClick={() => setShowCheckout(true)}
                        disabled={!canCheckout}
                        className="min-w-40"
                    >
                        <ShoppingBag className="w-5 h-5 mr-2" />
                        Pagar
                    </Button>
                </div>

                <div className="grid grid-cols-12 gap-6">
                    {/* Left Sidebar - Filters & Product Search */}
                    <div className="col-span-12 lg:col-span-4 space-y-4">
                        <Card>
                            <CardHeader>
                                <CardTitle>Cliente & Tienda</CardTitle>
                            </CardHeader>
                            <CardContent className="space-y-4">
                                <ClientSelector
                                    selectedClient={selectedClient}
                                    onClientSelect={handleClientSelect}
                                />
                                <StoreSelector selectedStore={storeId} onStoreSelect={handleStoreSelect} />
                            </CardContent>
                        </Card>

                        <Card>
                            <CardHeader>
                                <CardTitle>Agregar Productos</CardTitle>
                            </CardHeader>
                            <CardContent>
                                <ProductSelector />
                            </CardContent>
                        </Card>
                    </div>

                    {/* Right - Cart */}
                    <div className="col-span-12 lg:col-span-8">
                        <Card>
                            <CardHeader>
                                <div className="flex items-center justify-between">
                                    <CardTitle>Carrito de Compra</CardTitle>
                                    <div className="text-sm text-slate-600">
                                        {items.length} {items.length === 1 ? 'producto' : 'productos'}
                                    </div>
                                </div>
                            </CardHeader>
                            <CardContent>
                                <Cart />
                            </CardContent>
                        </Card>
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
