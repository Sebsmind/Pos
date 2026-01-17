import { useState } from 'react'
import { X, ChevronRight, AlertCircle, Image as ImageIcon } from 'lucide-react'
import { toast } from 'sonner'
import {
    Dialog,
    DialogContent,
    DialogHeader,
    DialogTitle,
    DialogFooter,
} from '@/components/ui/Dialog'
import { Button } from '@/components/ui/Button'
import { Badge } from '@/components/ui/Badge'
import { Textarea } from '@/components/ui/Textarea'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/Select'
import { supabase } from '@/lib/supabase'
import { useAuthStore } from '@/store/authStore'
import { formatCurrency, formatDate } from '@/lib/utils'
import type { ProductionOrder, GlobalVar } from '@/lib/types'
import DesignSelector from '@/components/modules/inventory/DesignSelector'

interface ProductionDetailModalProps {
    open: boolean
    onClose: () => void
    order: ProductionOrder
    statuses: GlobalVar[]
    onOrderUpdated: () => void
}

export default function ProductionDetailModal({
    open,
    onClose,
    order,
    statuses,
    onOrderUpdated,
}: ProductionDetailModalProps) {
    const user = useAuthStore((state) => state.user)
    const [selectedStatusId, setSelectedStatusId] = useState(order.current_status_id || '')
    const [statusNotes, setStatusNotes] = useState('')
    const [saving, setSaving] = useState(false)
    const [editingItemId, setEditingItemId] = useState<string | null>(null)
    const [updatingDesign, setUpdatingDesign] = useState(false)

    // Find current status index
    const currentStatusIndex = statuses.findIndex(s => s.id === order.current_status_id)
    const selectedStatus = statuses.find(s => s.id === selectedStatusId)
    const isCancellation = selectedStatus?.label?.toLowerCase().includes('cancel')

    // Get available next statuses (current + 1, or all if no current status)
    const availableStatuses = currentStatusIndex === -1
        ? statuses
        : statuses.filter((_, idx) => idx >= currentStatusIndex)

    const handleDesignUpdate = async (designId: string) => {
        if (!editingItemId) return

        setUpdatingDesign(true)
        try {
            const { error } = await supabase
                .from('order_items')
                .update({ design_id: designId })
                .eq('id', editingItemId)

            if (error) throw error

            toast.success('Diseño asignado correctamente')
            setEditingItemId(null)
            onOrderUpdated() // Refresh order data
        } catch (error: any) {
            console.error('Error updating design:', error)
            toast.error('Error al asignar diseño', {
                description: error.message
            })
        } finally {
            setUpdatingDesign(false)
        }
    }

    const handleSave = async () => {
        if (!selectedStatusId) {
            toast.error('Selecciona un estado')
            return
        }

        if (isCancellation && !statusNotes.trim()) {
            toast.error('Debes proporcionar un motivo de cancelación')
            return
        }

        setSaving(true)
        try {
            // Update order status
            const { error: orderError } = await supabase
                .from('orders')
                .update({ current_status_id: selectedStatusId })
                .eq('id', order.id)

            if (orderError) throw orderError

            // Insert into status history
            const profile = useAuthStore.getState().profile
            const { error: historyError } = await supabase
                .from('order_status_history')
                .insert({
                    company_id: profile?.company_id || null,
                    order_id: order.id,
                    new_status_id: selectedStatusId,
                    changed_by: user?.id,
                    notes: statusNotes.trim() || null,
                })

            if (historyError) throw historyError

            toast.success('Estado actualizado correctamente')
            onOrderUpdated()
            onClose()
        } catch (error: any) {
            console.error('Error updating status:', error)
            toast.error('Error al actualizar el estado', {
                description: error.message
            })
        } finally {
            setSaving(false)
        }
    }

    return (
        <Dialog open={open} onOpenChange={onClose}>
            <DialogContent className="max-w-4xl max-h-[90vh] overflow-hidden flex flex-col">
                <DialogHeader>
                    <DialogTitle className="flex items-center justify-between">
                        <span>Orden #{order.order_number || order.id.slice(-8)}</span>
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
                    {/* Client Info */}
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

                    {/* Order Items */}
                    <div>
                        <h3 className="font-semibold text-slate-900 mb-3">Artículos del Pedido</h3>
                        <div className="space-y-3">
                            {order.items.map((item) => (
                                <div key={item.id} className="bg-white border border-slate-200 rounded-xl p-4">
                                    <div className="flex gap-4">
                                        {/* Design Image */}
                                        <div className="shrink-0">
                                            {item.design_image_url ? (
                                                <img
                                                    src={item.design_image_url}
                                                    alt={item.design_name || ''}
                                                    className="w-20 h-20 rounded-lg object-cover border border-slate-200"
                                                />
                                            ) : (
                                                <div className="w-20 h-20 rounded-lg bg-slate-100 flex items-center justify-center border border-slate-200">
                                                    <span className="text-slate-400 text-xs">Sin imagen</span>
                                                </div>
                                            )}
                                        </div>

                                        {/* Item Details */}
                                        <div className="flex-1">
                                            <h4 className="font-semibold text-slate-900 mb-1">{item.product_name}</h4>
                                            <p className="text-sm text-slate-600 mb-2">SKU: {item.variant_sku}</p>

                                            {/* Variant Attributes */}
                                            <div className="flex flex-wrap gap-1 mb-2">
                                                {Object.entries(item.variant_attributes).map(([key, value]) => (
                                                    <Badge key={key} variant="secondary" className="text-xs">
                                                        {key}: {value}
                                                    </Badge>
                                                ))}
                                            </div>

                                            {/* Design Info */}
                                            {item.design_code && (
                                                <Badge variant="outline" className="text-xs">
                                                    Diseño: {item.design_code}
                                                </Badge>
                                            )}
                                        </div>

                                        {/* Quantity & Price */}
                                        <div className="text-right">
                                            <p className="text-sm text-slate-600">Cantidad</p>
                                            <p className="text-lg font-bold text-slate-900">{item.quantity}</p>
                                            <p className="text-sm text-slate-600 mt-2">Subtotal</p>
                                            <p className="text-lg font-bold text-primary">{formatCurrency(item.line_total)}</p>
                                        </div>
                                    </div>

                                    {/* Design Selection Button */}
                                    <div className="mt-3 flex justify-end">
                                        <Button
                                            variant="outline"
                                            size="sm"
                                            onClick={() => setEditingItemId(item.id)}
                                            className="h-8 text-xs"
                                        >
                                            <ImageIcon className="w-3 h-3 mr-1" />
                                            {item.design_id ? 'Cambiar Diseño' : 'Seleccionar Diseño'}
                                        </Button>
                                    </div>
                                </div>
                            ))}
                        </div>
                    </div>

                    {/* Order Notes */}
                    {order.notes && (
                        <div className="bg-amber-50 border border-amber-200 rounded-xl p-4">
                            <h3 className="font-semibold text-slate-900 mb-2 flex items-center gap-2">
                                <AlertCircle className="w-4 h-4 text-amber-600" />
                                Notas del Vendedor
                            </h3>
                            <p className="text-sm text-slate-700">{order.notes}</p>
                        </div>
                    )}

                    {/* Status Management */}
                    <div className="border-t border-slate-200 pt-4">
                        <h3 className="font-semibold text-slate-900 mb-3">Actualizar Estado</h3>

                        <div className="space-y-4">
                            {/* Status Selector */}
                            <div>
                                <label className="text-sm font-medium text-slate-700 mb-2 block">
                                    Siguiente Estado
                                </label>
                                <Select
                                    value={selectedStatusId}
                                    onValueChange={setSelectedStatusId}
                                >
                                    <SelectTrigger>
                                        <SelectValue placeholder="Seleccionar estado" />
                                    </SelectTrigger>
                                    <SelectContent>
                                        {availableStatuses.map((status) => (
                                            <SelectItem key={status.id} value={status.id}>
                                                <div className="flex items-center gap-2">
                                                    <div
                                                        className="w-3 h-3 rounded-full"
                                                        style={{ backgroundColor: status.value?.color || '#gray' }}
                                                    />
                                                    {status.label}
                                                </div>
                                            </SelectItem>
                                        ))}
                                    </SelectContent>
                                </Select>
                            </div>

                            {/* Notes - Mandatory for Cancellation */}
                            <div>
                                <label className="text-sm font-medium text-slate-700 mb-2 block">
                                    {isCancellation ? 'Motivo de Cancelación *' : 'Notas (opcional)'}
                                </label>
                                <Textarea
                                    value={statusNotes}
                                    onChange={(e: React.ChangeEvent<HTMLTextAreaElement>) => setStatusNotes(e.target.value)}
                                    placeholder={
                                        isCancellation
                                            ? 'Debes especificar el motivo de la cancelación...'
                                            : 'Observaciones sobre el cambio de estado...'
                                    }
                                    className="min-h-[80px] resize-none"
                                />
                                {isCancellation && !statusNotes.trim() && (
                                    <p className="text-xs text-destructive mt-1">Este campo es obligatorio para cancelaciones</p>
                                )}
                            </div>
                        </div>
                    </div>

                    {/* Order Summary */}
                    <div className="bg-slate-50 rounded-xl p-4">
                        <div className="flex items-center justify-between">
                            <span className="font-semibold text-slate-900">Total del Pedido</span>
                            <span className="text-2xl font-bold text-primary">{formatCurrency(order.total)}</span>
                        </div>
                        <p className="text-xs text-slate-500 mt-1">
                            Fecha de creación: {formatDate(order.created_at)}
                        </p>
                    </div>
                </div>

                <DialogFooter>
                    <Button variant="outline" onClick={onClose} disabled={saving}>
                        Cancelar
                    </Button>
                    <Button onClick={handleSave} disabled={saving || !selectedStatusId}>
                        {saving ? 'Guardando...' : 'Actualizar Estado'}
                        {!saving && <ChevronRight className="w-4 h-4 ml-1" />}
                    </Button>
                </DialogFooter>
            </DialogContent>

            {/* Design Selector Dialog */}
            <Dialog open={!!editingItemId} onOpenChange={() => setEditingItemId(null)}>
                <DialogContent className="max-w-3xl">
                    <DialogHeader>
                        <DialogTitle>Seleccionar Diseño</DialogTitle>
                    </DialogHeader>
                    {editingItemId && (
                        <DesignSelector
                            onSelect={handleDesignUpdate}
                            onCancel={() => setEditingItemId(null)}
                        />
                    )}
                </DialogContent>
            </Dialog>
        </Dialog>
    )
}
