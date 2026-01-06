import { motion } from 'framer-motion'
import { LayoutDashboard } from 'lucide-react'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/Card'

export default function DashboardPage() {
    return (
        <div className="min-h-screen bg-gradient-to-br from-slate-50 to-slate-100 p-6 pb-24">
            <motion.div
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                className="max-w-7xl mx-auto"
            >
                <div className="mb-6">
                    <h1 className="text-3xl font-bold text-slate-900">Dashboard</h1>
                    <p className="text-slate-600">Métricas y analíticas operacionales</p>
                </div>

                <Card>
                    <CardHeader>
                        <CardTitle>Panel de Control</CardTitle>
                    </CardHeader>
                    <CardContent>
                        <div className="flex items-center justify-center h-64 text-slate-400">
                            <div className="text-center">
                                <LayoutDashboard className="w-16 h-16 mx-auto mb-4 opacity-50" />
                                <p className="text-lg">Dashboard operacional</p>
                                <p className="text-sm">Funcionalidad en desarrollo</p>
                            </div>
                        </div>
                    </CardContent>
                </Card>
            </motion.div>
        </div>
    )
}
