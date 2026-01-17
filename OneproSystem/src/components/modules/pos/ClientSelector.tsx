import { useState } from 'react'
import { Search, UserPlus } from 'lucide-react'
import { toast } from 'sonner'
import { Input } from '@/components/ui/Input'
import { Button } from '@/components/ui/Button'
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/Dialog'
import { supabase } from '@/lib/supabase'
import { useAuthStore } from '@/store/authStore'
import type { Client } from '@/lib/types'

interface ClientSelectorProps {
    selectedClient: Client | null
    onClientSelect: (client: Client) => void
}

export default function ClientSelector({ selectedClient, onClientSelect }: ClientSelectorProps) {
    const [search, setSearch] = useState('')
    const [results, setResults] = useState<Client[]>([])
    const [showCreateDialog, setShowCreateDialog] = useState(false)
    const [newClient, setNewClient] = useState({
        name: '',
        phone: '',
        email: '',
        city: '',
        address: '',
        document_number: '',
    })

    const handleSearch = async (query: string) => {
        setSearch(query)
        if (query.length < 2) {
            setResults([])
            return
        }

        const { data, error } = await supabase
            .from('clients')
            .select('*')
            .or(`name.ilike.%${query}%,phone.ilike.%${query}%`)
            .limit(5)

        if (!error && data) {
            setResults(data)
        }
    }

    const handleCreateClient = async () => {
        if (!newClient.name) {
            toast.error('El nombre del cliente es obligatorio')
            return
        }

        // Get company_id from auth store
        const profile = useAuthStore.getState().profile
        if (!profile?.company_id) {
            toast.error('Sesión inválida. Por favor, inicia sesión nuevamente.')
            return
        }

        try {
            const { data, error } = await supabase
                .from('clients')
                .insert({
                    company_id: profile.company_id,
                    name: newClient.name,
                    phone: newClient.phone || null,
                    email: newClient.email || null,
                    city: newClient.city || null,
                    address: newClient.address || null,
                    document_number: newClient.document_number || null,
                } as any) // Cast to any for schema flexibility
                .select()
                .single()

            if (error) throw error

            if (data) {
                toast.success('Cliente creado exitosamente', {
                    description: data.name
                })
                onClientSelect(data)
                setShowCreateDialog(false)
                setNewClient({ name: '', phone: '', email: '', city: '', address: '', document_number: '' })
                setSearch('')
                setResults([])
            }
        } catch (error) {
            console.error('Error creating client:', error)
            toast.error('Error al crear el cliente')
        }
    }

    return (
        <div className="space-y-2">
            <label className="text-sm font-medium text-slate-700">Cliente</label>

            {selectedClient ? (
                <div className="flex items-center justify-between p-3 bg-primary/10 border border-primary/30 rounded-[0.75rem]">
                    <div>
                        <p className="font-medium text-slate-900">{selectedClient.name}</p>
                        <p className="text-sm text-slate-600">{selectedClient.phone || 'Sin teléfono'}</p>
                    </div>
                    <Button variant="ghost" size="sm" onClick={() => onClientSelect(null as any)}>
                        Cambiar
                    </Button>
                </div>
            ) : (
                <div className="relative">
                    <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
                    <Input
                        placeholder="Buscar por nombre o teléfono..."
                        value={search}
                        onChange={(e) => handleSearch(e.target.value)}
                        className="pl-10"
                    />

                    {/* Results Dropdown */}
                    {results.length > 0 && (
                        <div className="absolute top-full mt-2 w-full bg-white border border-border rounded-[0.75rem] shadow-lg z-10 overflow-hidden">
                            {results.map((client) => (
                                <button
                                    key={client.id}
                                    onClick={() => {
                                        onClientSelect(client)
                                        setSearch('')
                                        setResults([])
                                    }}
                                    className="w-full text-left px-4 py-3 hover:bg-accent transition-colors"
                                >
                                    <p className="font-medium text-slate-900">{client.name}</p>
                                    <p className="text-sm text-slate-600">{client.phone || 'Sin teléfono'}</p>
                                </button>
                            ))}
                        </div>
                    )}
                </div>
            )}

            <Button
                variant="outline"
                size="sm"
                onClick={() => setShowCreateDialog(true)}
                className="w-full"
            >
                <UserPlus className="w-4 h-4 mr-2" />
                Crear Cliente Rápido
            </Button>

            {/* Create Client Dialog */}
            <Dialog open={showCreateDialog} onOpenChange={setShowCreateDialog}>
                <DialogContent>
                    <DialogHeader>
                        <DialogTitle>Crear Nuevo Cliente</DialogTitle>
                    </DialogHeader>

                    <div className="space-y-4">
                        <div>
                            <label className="text-sm font-medium text-slate-700">Nombre *</label>
                            <Input
                                value={newClient.name}
                                onChange={(e) => setNewClient({ ...newClient, name: e.target.value })}
                                placeholder="Nombre del cliente"
                            />
                        </div>

                        <div>
                            <label className="text-sm font-medium text-slate-700">Teléfono</label>
                            <Input
                                value={newClient.phone}
                                onChange={(e) => setNewClient({ ...newClient, phone: e.target.value })}
                                placeholder="Número de teléfono"
                            />
                        </div>

                        <div>
                            <label className="text-sm font-medium text-slate-700">Email</label>
                            <Input
                                type="email"
                                value={newClient.email}
                                onChange={(e) => setNewClient({ ...newClient, email: e.target.value })}
                                placeholder="correo@ejemplo.com"
                            />
                        </div>

                        <div>
                            <label className="text-sm font-medium text-slate-700">Ciudad</label>
                            <Input
                                value={newClient.city}
                                onChange={(e) => setNewClient({ ...newClient, city: e.target.value })}
                                placeholder="Ciudad"
                            />
                        </div>

                        <div>
                            <label className="text-sm font-medium text-slate-700">Dirección de Envío</label>
                            <Input
                                value={newClient.address}
                                onChange={(e) => setNewClient({ ...newClient, address: e.target.value })}
                                placeholder="Dirección completa"
                            />
                        </div>

                        <div>
                            <label className="text-sm font-medium text-slate-700">Documento (CC/NIT)</label>
                            <Input
                                value={newClient.document_number}
                                onChange={(e) => setNewClient({ ...newClient, document_number: e.target.value })}
                                placeholder="Número de documento"
                            />
                        </div>
                    </div>

                    <DialogFooter>
                        <Button variant="outline" onClick={() => setShowCreateDialog(false)}>
                            Cancelar
                        </Button>
                        <Button onClick={handleCreateClient} disabled={!newClient.name}>
                            Crear Cliente
                        </Button>
                    </DialogFooter>
                </DialogContent>
            </Dialog>
        </div>
    )
}
