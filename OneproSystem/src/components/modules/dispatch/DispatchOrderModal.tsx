import { useState, useRef } from 'react'
import { Printer } from 'lucide-react'
import { toast } from 'sonner'
import { useReactToPrint } from 'react-to-print'
import {
    Dialog,
    DialogContent,
    DialogHeader,
    DialogTitle,
    DialogFooter,
} from '@/components/ui/Dialog'
import { Button } from '@/components/ui/Button'
import { Badge } from '@/components/ui/Badge'
import { Input } from '@/components/ui/Input'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/Select'
import { supabase } from '@/lib/supabase'
import { formatCurrency } from '@/lib/utils'
import type { ProductionOrder, GlobalVar } from '@/lib/types'
import RemissionPrintFormat from './RemissionPrintFormat.tsx'

interface DispatchOrderModalProps {
    open: boolean
    onClose: () => void
    order: ProductionOrder
    statuses: GlobalVar[]
    onOrderUpdated: () => void
}

const DISPATCH_STATUSES = [
    { value: 'pending', label: 'Por Empacar' },
    { value: 'packing', label: 'Empacando' },
    { value: 'packed', label: 'Empacado' },
    { value: 'dispatched', label: 'Despachado' },
    { value: 'in_transit', label: 'En Tránsito' },
    { value: 'delivered', label: 'Entregado' },
]

export default function DispatchOrderModal({
    open,
    onClose,
    order,
    statuses,
    onOrderUpdated,
}: DispatchOrderModalProps) {
    const printRef = useRef<HTMLDivElement>(null)

    const [dispatchStatus, setDispatchStatus] = useState(order.dispatch_status || 'pending')
    const [carrier, setCarrier] = useState(order.carrier || '')
    const [trackingNumber, setTrackingNumber] = useState(order.tracking_number || '')
    const [packagesCount, setPackagesCount] = useState(order.packages_count || 1)
    const [freightCost, setFreightCost] = useState(order.freight_cost || 0)
    const [dispatchedAt, setDispatchedAt] = useState(
        order.dispatched_at ? new Date(order.dispatched_at).toISOString().split('T')[0] : ''
    )
    const [receivedAt, setReceivedAt] = useState(
        order.received_at ? new Date(order.received_at).toISOString().split('T')[0] : ''
    )
    const [saving, setSaving] = useState(false)

    const handlePrint = useReactToPrint({
        contentRef: printRef,
        documentTitle: `Remision-${order.order_number}`,
    })

    const handleSave = async () => {
        setSaving(true)
        try {
            // Find the matching global status based on dispatch status
            let currentStatusId = order.current_status_id

            // Map dispatch_status to current_status_id
            const statusMapping: Record<string, string> = {
                'pending': 'Listo para Despacho',
                'packing': 'En Despacho',
                'packed': 'Empacado',
                'dispatched': 'Despachado',
                'in_transit': 'Despachado',
                'delivered': 'Entregado',
            }

            const targetLabel = statusMapping[dispatchStatus]
            if (targetLabel) {
                const matchingStatus = statuses.find(s => s.label === targetLabel)
                if (matchingStatus) {
                    currentStatusId = matchingStatus.id
                }
            }

            const { error } = await supabase
                .from('orders')
                .update({
                    current_status_id: currentStatusId,
                    dispatch_status: dispatchStatus,
                    carrier: carrier || null,
                    tracking_number: trackingNumber || null,
                    packages_count: packagesCount,
                    freight_cost: freightCost,
                    dispatched_at: dispatchedAt || null,
                    received_at: receivedAt || null,
                })
                .eq('id', order.id)

            if (error) throw error

            toast.success('Información de despacho actualizada')
            onOrderUpdated()
        } catch (error: any) {
            console.error('Error updating dispatch info:', error)
            toast.error('Error al actualizar', {
                description: error.message
            })
        } finally {
            setSaving(false)
        }
    }

    const canPrint = packagesCount > 0 && carrier && trackingNumber

    // Concatenate item attributes into description
    const getItemDescription = (item: any) => {
        const parts = [item.product_name]

        if (item.variant_attributes && Object.keys(item.variant_attributes).length > 0) {
            Object.entries(item.variant_attributes).forEach(([key, value]) => {
                parts.push(`${key}: ${value}`)
            })
        }

        if (item.design_code) {
            parts.push(`Diseño: ${item.design_code}`)
        }

        return parts.join(' - ')
    }

    return (
        <>
            <Dialog open={open} onOpenChange={onClose}>
                <DialogContent className="max-w-4xl max-h-[90vh] overflow-hidden flex flex-col">
                    <DialogHeader>
                        <DialogTitle className="flex items-center justify-between">
                            <span>Despacho - Orden #{order.order_number || order.id.slice(-8)}</span>
                            <Badge
                                variant="secondary"
                                style={{
                                    backgroundColor: `${order.current_status_color}20`,
                                    color: order.current_status_color
                                }}
                            >
                                {order.current_status_label}
                            </Badge>
                        </DialogTitle>
                    </DialogHeader>

                    <div className="flex-1 overflow-y-auto space-y-6 py-4">
                        {/* Client Info - Read Only */}
                        <div className="bg-slate-50 rounded-xl p-4">
                            <h3 className="font-semibold text-slate-900 mb-2">Información del Cliente</h3>
                            <div className="grid grid-cols-2 gap-4 text-sm">
                                <div>
                                    <p className="text-slate-600">Nombre</p>
                                    <p className="font-medium text-slate-900">{order.client_name}</p>
                                </div>
                                <div>
                                    <p className="text-slate-600">Teléfono</p>
                                    <p className="font-medium text-slate-900">{order.client_phone || 'N/A'}</p>
                                </div>
                                <div className="col-span-2">
                                    <p className="text-slate-600">Dirección</p>
                                    <p className="font-medium text-slate-900">{order.client_address || 'N/A'}</p>
                                </div>
                            </div>
                        </div>

                        {/* Product List - Simplified Table */}
                        <div>
                            <h3 className="font-semibold text-slate-900 mb-3">Artículos del Pedido</h3>
                            <div className="border border-slate-200 rounded-xl overflow-hidden">
                                <table className="w-full text-sm">
                                    <thead className="bg-slate-50">
                                        <tr>
                                            <th className="text-left p-3 font-medium text-slate-700">Cant.</th>
                                            <th className="text-left p-3 font-medium text-slate-700">Descripción</th>
                                            <th className="text-right p-3 font-medium text-slate-700">Subtotal</th>
                                        </tr>
                                    </thead>
                                    <tbody>
                                        {order.items.map((item) => (
                                            <tr key={item.id} className="border-t border-slate-100">
                                                <td className="p-3 text-slate-900 font-medium">{item.quantity}</td>
                                                <td className="p-3 text-slate-700">{getItemDescription(item)}</td>
                                                <td className="p-3 text-slate-900 font-medium text-right">
                                                    {formatCurrency(item.line_total)}
                                                </td>
                                            </tr>
                                        ))}
                                    </tbody>
                                    <tfoot className="bg-slate-50 border-t border-slate-200">
                                        <tr>
                                            <td colSpan={2} className="p-3 font-semibold text-slate-900">Total</td>
                                            <td className="p-3 font-bold text-primary text-right">
                                                {formatCurrency(order.total)}
                                            </td>
                                        </tr>
                                    </tfoot>
                                </table>
                            </div>
                        </div>

                        {/* Logistics Input Section */}
                        <div className="border-t border-slate-200 pt-4">
                            <h3 className="font-semibold text-slate-900 mb-4">Información de Despacho</h3>

                            <div className="space-y-4">
                                {/* Row 1: Status, Carrier, Tracking */}
                                <div className="grid grid-cols-3 gap-4">
                                    <div>
                                        <label className="text-sm font-medium text-slate-700 mb-2 block">
                                            Estado de Despacho
                                        </label>
                                        <Select value={dispatchStatus} onValueChange={setDispatchStatus}>
                                            <SelectTrigger>
                                                <SelectValue />
                                            </SelectTrigger>
                                            <SelectContent>
                                                {DISPATCH_STATUSES.map((status) => (
                                                    <SelectItem key={status.value} value={status.value}>
                                                        {status.label}
                                                    </SelectItem>
                                                ))}
                                            </SelectContent>
                                        </Select>
                                    </div>
                                    <div>
                                        <label className="text-sm font-medium text-slate-700 mb-2 block">
                                            Transportadora
                                        </label>
                                        <Input
                                            value={carrier}
                                            onChange={(e) => setCarrier(e.target.value)}
                                            placeholder="Ej: Servientrega"
                                        />
                                    </div>
                                    <div>
                                        <label className="text-sm font-medium text-slate-700 mb-2 block">
                                            Número de Guía
                                        </label>
                                        <Input
                                            value={trackingNumber}
                                            onChange={(e) => setTrackingNumber(e.target.value)}
                                            placeholder="Ej: 12345678"
                                        />
                                    </div>
                                </div>

                                {/* Row 2: Packages Count, Freight Cost */}
                                <div className="grid grid-cols-2 gap-4">
                                    <div>
                                        <label className="text-sm font-medium text-slate-700 mb-2 block">
                                            Cantidad de Paquetes *
                                        </label>
                                        <Input
                                            type="number"
                                            min="1"
                                            value={packagesCount}
                                            onChange={(e) => setPackagesCount(parseInt(e.target.value) || 1)}
                                            placeholder="1"
                                        />
                                        <p className="text-xs text-slate-500 mt-1">
                                            Necesario para generar etiquetas
                                        </p>
                                    </div>
                                    <div>
                                        <label className="text-sm font-medium text-slate-700 mb-2 block">
                                            Costo de Envío
                                        </label>
                                        <Input
                                            type="number"
                                            step="0.01"
                                            min="0"
                                            value={freightCost}
                                            onChange={(e) => setFreightCost(parseFloat(e.target.value) || 0)}
                                            placeholder="0.00"
                                        />
                                    </div>
                                </div>

                                {/* Row 3: Dates */}
                                <div className="grid grid-cols-2 gap-4">
                                    <div>
                                        <label className="text-sm font-medium text-slate-700 mb-2 block">
                                            Fecha de Despacho
                                        </label>
                                        <Input
                                            type="date"
                                            value={dispatchedAt}
                                            onChange={(e) => setDispatchedAt(e.target.value)}
                                        />
                                    </div>
                                    <div>
                                        <label className="text-sm font-medium text-slate-700 mb-2 block">
                                            Fecha de Recepción
                                        </label>
                                        <Input
                                            type="date"
                                            value={receivedAt}
                                            onChange={(e) => setReceivedAt(e.target.value)}
                                        />
                                    </div>
                                </div>
                            </div>
                        </div>
                    </div>

                    <DialogFooter className="flex items-center justify-between">
                        <Button
                            variant="outline"
                            onClick={handlePrint}
                            disabled={!canPrint}
                            className="gap-2"
                        >
                            <Printer className="w-4 h-4" />
                            Imprimir Remisión
                        </Button>
                        <div className="flex gap-2">
                            <Button variant="outline" onClick={onClose} disabled={saving}>
                                Cancelar
                            </Button>
                            <Button onClick={handleSave} disabled={saving}>
                                {saving ? 'Guardando...' : 'Actualizar Despacho'}
                            </Button>
                        </div>
                    </DialogFooter>
                </DialogContent>
            </Dialog>

            {/* Hidden Print Component */}
            <div style={{ display: 'none' }}>
                <RemissionPrintFormat
                    ref={printRef}
                    order={order}
                    packagesCount={packagesCount}
                    carrier={carrier}
                    trackingNumber={trackingNumber}
                    freightCost={freightCost}
                    getItemDescription={getItemDescription}
                />
            </div>
        </>
    )
}
