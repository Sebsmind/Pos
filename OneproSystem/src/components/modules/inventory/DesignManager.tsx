import { useState, useEffect } from 'react'
import { Search, Plus, Trash2, Palette, Upload as UploadIcon } from 'lucide-react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/Button'
import { Input } from '@/components/ui/Input'
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/Dialog'
import { Badge } from '@/components/ui/Badge'
import { supabase } from '@/lib/supabase'
import { useAuthStore } from '@/store/authStore'
import { formatDate } from '@/lib/utils'

interface Design {
    id: string
    name: string
    code: string
    image_url: string | null
    sizes?: string[]
    is_active: boolean
    created_at: string
}

export default function DesignManager() {
    const [designs, setDesigns] = useState<Design[]>([])
    const [filteredDesigns, setFilteredDesigns] = useState<Design[]>([])
    const [search, setSearch] = useState('')
    const [loading, setLoading] = useState(true)
    const [showCreateDialog, setShowCreateDialog] = useState(false)
    const [uploading, setUploading] = useState(false)

    // Form state
    const [newDesign, setNewDesign] = useState({
        name: '',
        code: '',
        sizes: '',
        imageFile: null as File | null
    })

    useEffect(() => {
        loadDesigns()
    }, [])

    useEffect(() => {
        filterDesigns()
    }, [search, designs])

    const loadDesigns = async () => {
        try {
            const { data, error } = await supabase
                .from('design_assets')
                .select('*')
                .eq('is_active', true)
                .order('created_at', { ascending: false })

            if (error) throw error
            setDesigns(data || [])
        } catch (error) {
            console.error('Error loading designs:', error)
            toast.error('Error al cargar diseños')
        } finally {
            setLoading(false)
        }
    }

    const filterDesigns = () => {
        if (!search) {
            setFilteredDesigns(designs)
            return
        }

        const filtered = designs.filter((design) =>
            design.name.toLowerCase().includes(search.toLowerCase()) ||
            design.code.toLowerCase().includes(search.toLowerCase())
        )
        setFilteredDesigns(filtered)
    }

    const handleImageChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        const file = e.target.files?.[0]
        if (file) {
            if (file.size > 5 * 1024 * 1024) {
                toast.error('La imagen no debe superar 5MB')
                return
            }
            setNewDesign({ ...newDesign, imageFile: file })
        }
    }

    const uploadImage = async (file: File): Promise<string | null> => {
        try {
            const fileExt = file.name.split('.').pop()
            const fileName = `${Date.now()}_${Math.random().toString(36).substring(7)}.${fileExt}`
            const filePath = `${fileName}`

            const { error: uploadError } = await supabase.storage
                .from('designs')
                .upload(filePath, file)

            if (uploadError) throw uploadError

            const { data: { publicUrl } } = supabase.storage
                .from('designs')
                .getPublicUrl(filePath)

            return publicUrl
        } catch (error) {
            console.error('Upload error:', error)
            toast.error('Error al subir la imagen')
            return null
        }
    }

    const handleCreateDesign = async () => {
        if (!newDesign.name || !newDesign.code) {
            toast.error('El nombre y código son obligatorios')
            return
        }

        setUploading(true)

        // Get company_id from profile
        const profile = useAuthStore.getState().profile
        if (!profile?.company_id) {
            toast.error('Sesión inválida. Por favor, inicia sesión nuevamente.')
            setUploading(false)
            return
        }

        try {
            let imageUrl = null

            // Upload image if provided
            if (newDesign.imageFile) {
                imageUrl = await uploadImage(newDesign.imageFile)
                if (!imageUrl) {
                    setUploading(false)
                    return
                }
            }

            // Parse sizes if provided
            const sizes = newDesign.sizes
                ? newDesign.sizes.split(',').map(s => s.trim()).filter(Boolean)
                : []

            // Insert design record
            const { data, error } = await supabase
                .from('design_assets')
                .insert({
                    company_id: profile.company_id,
                    name: newDesign.name,
                    code: newDesign.code,
                    image_url: imageUrl,
                    sizes: sizes.length > 0 ? sizes : null,
                    is_active: true
                } as any)
                .select()
                .single()

            if (error) throw error

            toast.success('Diseño creado exitosamente', {
                description: data.name
            })

            // Reset form and reload
            setNewDesign({ name: '', code: '', sizes: '', imageFile: null })
            setShowCreateDialog(false)
            loadDesigns()
        } catch (error: any) {
            console.error('Error creating design:', error)
            toast.error('Error al crear el diseño', {
                description: error.message
            })
        } finally {
            setUploading(false)
        }
    }

    const handleDeleteDesign = async (id: string) => {
        if (!confirm('¿Estás seguro de eliminar este diseño?')) return

        try {
            const { error } = await supabase
                .from('design_assets')
                .update({ is_active: false })
                .eq('id', id)

            if (error) throw error

            toast.success('Diseño eliminado')
            loadDesigns()
        } catch (error) {
            console.error('Error deleting design:', error)
            toast.error('Error al eliminar diseño')
        }
    }

    return (
        <div className="space-y-4">
            {/* Header with Search and Create */}
            <div className="flex items-center justify-between gap-3">
                <div className="relative flex-1 max-w-md">
                    <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-slate-400" />
                    <Input
                        type="text"
                        placeholder="Buscar diseño por nombre o código..."
                        value={search}
                        onChange={(e) => setSearch(e.target.value)}
                        className="pl-9 h-8 text-xs"
                    />
                </div>
                <Button onClick={() => setShowCreateDialog(true)} className="h-8 text-xs">
                    <Plus className="w-3.5 h-3.5 mr-1.5" />
                    Nuevo Diseño
                </Button>
            </div>

            {/* Design Grid - POS Style */}
            {loading ? (
                <div className="text-center py-8 text-slate-400 text-xs">Cargando diseños...</div>
            ) : filteredDesigns.length === 0 ? (
                <div className="text-center py-8 text-slate-400">
                    <Palette className="w-12 h-12 mx-auto mb-2 text-slate-300" />
                    <p className="text-sm mb-1">No hay diseños</p>
                    <p className="text-xs">Crea tu primer diseño para comenzar</p>
                </div>
            ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-3">
                    {filteredDesigns.map((design) => (
                        <div
                            key={design.id}
                            className="bg-white border border-slate-100 rounded-lg overflow-hidden shadow-sm hover:shadow-md transition-all duration-200 flex flex-col"
                        >
                            {/* Image Area */}
                            <div className="aspect-square bg-slate-50 flex items-center justify-center overflow-hidden">
                                {design.image_url ? (
                                    <img
                                        src={design.image_url}
                                        alt={design.name}
                                        className="w-full h-full object-cover"
                                    />
                                ) : (
                                    <Palette className="w-12 h-12 text-slate-300" />
                                )}
                            </div>

                            {/* Card Content */}
                            <div className="p-2.5 flex-1 flex flex-col">
                                <h3 className="font-semibold text-slate-900 text-xs mb-0.5 truncate">
                                    {design.name}
                                </h3>
                                <p className="text-[10px] text-slate-500 mb-1.5">{design.code}</p>

                                {/* Sizes */}
                                {design.sizes && design.sizes.length > 0 && (
                                    <div className="flex flex-wrap gap-1 mb-2">
                                        {design.sizes.map((size, idx) => (
                                            <Badge key={idx} variant="secondary" className="text-[9px] px-1 py-0 bg-slate-100 text-slate-600 border-0">
                                                {size}
                                            </Badge>
                                        ))}
                                    </div>
                                )}

                                <div className="mt-auto pt-1.5 border-t border-slate-100 flex items-center justify-between">
                                    <p className="text-[10px] text-slate-400">
                                        {formatDate(design.created_at)}
                                    </p>
                                    <Button
                                        variant="ghost"
                                        size="icon"
                                        className="h-6 w-6 text-slate-400 hover:text-destructive"
                                        onClick={() => handleDeleteDesign(design.id)}
                                    >
                                        <Trash2 className="w-3 h-3" />
                                    </Button>
                                </div>
                            </div>
                        </div>
                    ))}
                </div>
            )}

            {/* Create Design Dialog */}
            <Dialog open={showCreateDialog} onOpenChange={setShowCreateDialog}>
                <DialogContent className="max-w-md">
                    <DialogHeader>
                        <DialogTitle className="text-base">Crear Nuevo Diseño</DialogTitle>
                    </DialogHeader>

                    <div className="space-y-3">
                        <div>
                            <label className="text-xs font-medium text-slate-700">Nombre *</label>
                            <Input
                                value={newDesign.name}
                                onChange={(e) => setNewDesign({ ...newDesign, name: e.target.value })}
                                placeholder="Nombre del diseño"
                                className="h-8 text-xs mt-1"
                            />
                        </div>

                        <div>
                            <label className="text-xs font-medium text-slate-700">Código *</label>
                            <Input
                                value={newDesign.code}
                                onChange={(e) => setNewDesign({ ...newDesign, code: e.target.value })}
                                placeholder="Código de referencia"
                                className="h-8 text-xs mt-1"
                            />
                        </div>

                        <div>
                            <label className="text-xs font-medium text-slate-700">Tallas (opcional)</label>
                            <Input
                                value={newDesign.sizes}
                                onChange={(e) => setNewDesign({ ...newDesign, sizes: e.target.value })}
                                placeholder="S, M, L, XL (separadas por coma)"
                                className="h-8 text-xs mt-1"
                            />
                            <p className="text-[10px] text-slate-500 mt-1">Separar con comas: S, M, L, XL</p>
                        </div>

                        <div>
                            <label className="text-xs font-medium text-slate-700">Imagen (opcional)</label>
                            <div className="mt-1.5">
                                <label className="flex items-center justify-center w-full h-24 px-3 border-2 border-dashed border-slate-300 rounded-lg cursor-pointer hover:border-primary transition-colors">
                                    <div className="text-center">
                                        <UploadIcon className="w-6 h-6 mx-auto mb-1.5 text-slate-400" />
                                        <p className="text-xs text-slate-600">
                                            {newDesign.imageFile ? newDesign.imageFile.name : 'Haz clic para subir'}
                                        </p>
                                        <p className="text-[10px] text-slate-400 mt-0.5">PNG, JPG (máx. 5MB)</p>
                                    </div>
                                    <input
                                        type="file"
                                        className="hidden"
                                        accept="image/png,image/jpeg,image/jpg"
                                        onChange={handleImageChange}
                                    />
                                </label>
                            </div>
                        </div>
                    </div>

                    <DialogFooter>
                        <Button variant="outline" onClick={() => setShowCreateDialog(false)} disabled={uploading} className="h-8 text-xs">
                            Cancelar
                        </Button>
                        <Button onClick={handleCreateDesign} disabled={uploading || !newDesign.name || !newDesign.code} className="h-8 text-xs">
                            {uploading ? 'Creando...' : 'Crear Diseño'}
                        </Button>
                    </DialogFooter>
                </DialogContent>
            </Dialog>
        </div>
    )
}
