import { useState, useEffect } from 'react'
import { Search, Image as ImageIcon } from 'lucide-react'
import { toast } from 'sonner'
import { Input } from '@/components/ui/Input'
import { Button } from '@/components/ui/Button'
import { supabase } from '@/lib/supabase'

interface Design {
    id: string
    name: string
    code: string
    image_url: string | null
}

interface DesignSelectorProps {
    onSelect: (designId: string) => void
    onCancel: () => void
}

export default function DesignSelector({ onSelect, onCancel }: DesignSelectorProps) {
    const [designs, setDesigns] = useState<Design[]>([])
    const [filteredDesigns, setFilteredDesigns] = useState<Design[]>([])
    const [search, setSearch] = useState('')
    const [loading, setLoading] = useState(true)

    useEffect(() => {
        loadDesigns()
    }, [])

    useEffect(() => {
        if (search.length < 2) {
            setFilteredDesigns(designs)
        } else {
            const lowerQuery = search.toLowerCase()
            setFilteredDesigns(
                designs.filter(
                    (d) =>
                        d.name.toLowerCase().includes(lowerQuery) ||
                        d.code.toLowerCase().includes(lowerQuery)
                )
            )
        }
    }, [search, designs])

    const loadDesigns = async () => {
        setLoading(true)
        try {
            const { data, error } = await supabase
                .from('design_assets')
                .select('id, name, code, image_url')
                .order('name')

            if (error) throw error

            setDesigns(data || [])
            setFilteredDesigns(data || [])
        } catch (error) {
            console.error('Error loading designs:', error)
            toast.error('Error al cargar diseños')
        } finally {
            setLoading(false)
        }
    }

    return (
        <div className="flex flex-col h-full">
            {/* Search */}
            <div className="mb-4">
                <div className="relative">
                    <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
                    <Input
                        placeholder="Buscar diseño por nombre o código..."
                        value={search}
                        onChange={(e) => setSearch(e.target.value)}
                        className="pl-10"
                    />
                </div>
            </div>

            {/* Design Grid */}
            {loading ? (
                <div className="text-center py-12 text-sm text-slate-400">
                    Cargando diseños...
                </div>
            ) : filteredDesigns.length === 0 ? (
                <div className="text-center py-12 text-sm text-slate-400">
                    <ImageIcon className="w-12 h-12 mx-auto mb-3 text-slate-300" />
                    <p>No se encontraron diseños</p>
                </div>
            ) : (
                <div className="grid grid-cols-3 gap-3 overflow-y-auto max-h-[400px] custom-scrollbar">
                    {filteredDesigns.map((design) => (
                        <button
                            key={design.id}
                            onClick={() => onSelect(design.id)}
                            className="group relative bg-white border border-slate-200 rounded-lg overflow-hidden hover:border-primary hover:shadow-md transition-all duration-200"
                        >
                            {/* Image */}
                            <div className="aspect-square bg-slate-100 flex items-center justify-center">
                                {design.image_url ? (
                                    <img
                                        src={design.image_url}
                                        alt={design.name}
                                        className="w-full h-full object-cover"
                                    />
                                ) : (
                                    <ImageIcon className="w-8 h-8 text-slate-300" />
                                )}
                            </div>

                            {/* Info */}
                            <div className="p-2 bg-white">
                                <p className="text-xs font-medium text-slate-900 truncate">
                                    {design.name}
                                </p>
                                <p className="text-[10px] text-slate-500 truncate">
                                    {design.code}
                                </p>
                            </div>

                            {/* Hover Overlay */}
                            <div className="absolute inset-0 bg-primary/10 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center">
                                <span className="text-xs font-medium text-primary bg-white px-3 py-1 rounded-full shadow-sm">
                                    Seleccionar
                                </span>
                            </div>
                        </button>
                    ))}
                </div>
            )}

            {/* Actions */}
            <div className="mt-4 pt-4 border-t border-slate-200 flex justify-end gap-2">
                <Button variant="outline" onClick={onCancel}>
                    Cancelar
                </Button>
            </div>
        </div>
    )
}
