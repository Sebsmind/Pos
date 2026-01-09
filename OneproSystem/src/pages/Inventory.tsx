import { useState, useEffect } from 'react'
import { motion } from 'framer-motion'
import { Plus, Upload } from 'lucide-react'
import { useSearchParams } from 'react-router-dom'
import { Button } from '@/components/ui/Button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/Card'
import ProductList from '@/components/modules/inventory/ProductList'
import ProductWizard from '@/components/modules/inventory/ProductWizard'
import StockControl from '@/components/modules/inventory/StockControl'
import DesignManager from '@/components/modules/inventory/DesignManager'

export default function InventoryPage() {
    const [showWizard, setShowWizard] = useState(false)
    const [refreshTrigger, setRefreshTrigger] = useState(false)
    const [searchParams, setSearchParams] = useSearchParams()

    const currentView = searchParams.get('view') || 'catalog'

    const handleProductCreated = () => {
        setRefreshTrigger((prev) => !prev)
    }

    // Handle URL parameters from Dock sub-menu
    useEffect(() => {
        const action = searchParams.get('action')

        if (action === 'create') {
            setShowWizard(true)
            // Clear the param
            setSearchParams({})
        }
    }, [searchParams, setSearchParams])

    // Get title and description based on view
    const getViewContent = () => {
        switch (currentView) {
            case 'kardex':
                return {
                    title: 'Kardex & Control de Stock',
                    description: 'Ajustes de inventario y registro de movimientos'
                }
            case 'designs':
                return {
                    title: 'Diseños y Referencias',
                    description: 'Gestión de diseños para producción DTF'
                }
            default:
                return {
                    title: 'Inventario',
                    description: 'Gestión de productos y variantes'
                }
        }
    }

    const { title, description } = getViewContent()

    return (
        <div className="min-h-screen bg-gradient-to-br from-slate-50 to-slate-100 p-6 pb-24">
            <motion.div
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                className="max-w-7xl mx-auto"
            >
                <div className="flex items-center justify-between mb-6">
                    <div>
                        <h1 className="text-3xl font-bold text-slate-900">{title}</h1>
                        <p className="text-slate-600">{description}</p>
                    </div>
                    {currentView === 'catalog' && (
                        <div className="flex gap-2">
                            <Button variant="outline">
                                <Upload className="w-4 h-4 mr-2" />
                                Importar Excel
                            </Button>
                            <Button onClick={() => setShowWizard(true)}>
                                <Plus className="w-4 h-4 mr-2" />
                                Crear Producto
                            </Button>
                        </div>
                    )}
                </div>

                {/* Conditional Rendering Based on View */}
                {currentView === 'kardex' ? (
                    <StockControl />
                ) : currentView === 'designs' ? (
                    <DesignManager />
                ) : (
                    <Card>
                        <CardHeader>
                            <CardTitle>Catálogo de Productos</CardTitle>
                        </CardHeader>
                        <CardContent>
                            <ProductList onRefresh={refreshTrigger} />
                        </CardContent>
                    </Card>
                )}
            </motion.div>

            {/* Product Creation Wizard */}
            <ProductWizard
                open={showWizard}
                onClose={() => setShowWizard(false)}
                onSuccess={handleProductCreated}
            />
        </div>
    )
}
