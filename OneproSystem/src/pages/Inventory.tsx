import { motion } from 'framer-motion'
import { Package, Plus, Upload } from 'lucide-react'
import { Button } from '@/components/ui/Button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/Card'

export default function InventoryPage() {
    return (
        <div className="min-h-screen bg-gradient-to-br from-slate-50 to-slate-100 p-6 pb-24">
            <motion.div
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                className="max-w-7xl mx-auto"
            >
                <div className="flex items-center justify-between mb-6">
                    <div>
                        <h1 className="text-3xl font-bold text-slate-900">Inventario</h1>
                        <p className="text-slate-600">Gestión de productos y variantes</p>
                    </div>
                    <div className="flex gap-2">
                        <Button variant="outline">
                            <Upload className="w-4 h-4 mr-2" />
                            Importar Excel
                        </Button>
                        <Button>
                            <Plus className="w-4 h-4 mr-2" />
                            Crear Producto
                        </Button>
                    </div>
                </div>

                <Card>
                    <CardHeader>
                        <CardTitle>Catálogo de Productos</CardTitle>
                    </CardHeader>
                    <CardContent>
                        <div className="flex items-center justify-center h-64 text-slate-400">
                            <div className="text-center">
                                <Package className="w-16 h-16 mx-auto mb-4 opacity-50" />
                                <p className="text-lg">Módulo de inventario</p>
                                <p className="text-sm">Funcionalidad en desarrollo</p>
                            </div>
                        </div>
                    </CardContent>
                </Card>
            </motion.div>
        </div>
    )
}
