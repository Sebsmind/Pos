import { useState, useEffect } from 'react'
import { Check, ChevronsUpDown, Plus } from 'lucide-react'
import { Button } from '@/components/ui/Button'
import { Input } from '@/components/ui/Input'
import {
    Popover,
    PopoverContent,
    PopoverTrigger,
} from '@/components/ui/Popover'
import {
    Command,
    CommandEmpty,
    CommandGroup,
    CommandInput,
    CommandItem,
    CommandList,
} from '@/components/ui/Command'
import {
    Dialog,
    DialogContent,
    DialogHeader,
    DialogTitle,
    DialogFooter,
} from '@/components/ui/Dialog'
import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from '@/components/ui/Select'
import { supabase } from '@/lib/supabase'
import { useAuthStore } from '@/store/authStore'
import { cn } from '@/lib/utils'

interface Category {
    id: string
    name: string
    parent_id: string | null
}

interface CategorySelectorProps {
    value: string
    onChange: (value: string) => void
}

export default function CategorySelector({ value, onChange }: CategorySelectorProps) {
    const [open, setOpen] = useState(false)
    const [categories, setCategories] = useState<Category[]>([])
    const [searchQuery, setSearchQuery] = useState('')
    const [showCreateDialog, setShowCreateDialog] = useState(false)
    const [newCategoryName, setNewCategoryName] = useState('')
    const [isSubcategory, setIsSubcategory] = useState(false)
    const [selectedParentId, setSelectedParentId] = useState<string>('')

    useEffect(() => {
        loadCategories()
    }, [])

    const loadCategories = async () => {
        const { data, error } = await supabase
            .from('categories')
            .select('*')
            .order('name')

        if (!error && data) {
            setCategories(data)
        }
    }

    const getCategoryDisplay = (category: Category): string => {
        if (!category.parent_id) return category.name

        const parent = categories.find((c) => c.id === category.parent_id)
        return parent ? `${parent.name} > ${category.name}` : category.name
    }

    const handleCreateCategory = async () => {
        if (!newCategoryName.trim()) return

        try {
            const profile = useAuthStore.getState().profile
            const { data, error } = await supabase
                .from('categories')
                .insert({
                    company_id: profile?.company_id || null,
                    name: newCategoryName.trim(),
                    parent_id: isSubcategory && selectedParentId ? selectedParentId : null,
                })
                .select()
                .single()

            if (error) throw error

            // Update local state
            const newCategory = data as Category
            setCategories([...categories, newCategory])

            // Auto-select the new category
            const displayName = isSubcategory && selectedParentId
                ? `${categories.find(c => c.id === selectedParentId)?.name} > ${newCategory.name}`
                : newCategory.name

            onChange(displayName)
            setShowCreateDialog(false)
            setNewCategoryName('')
            setIsSubcategory(false)
            setSelectedParentId('')
            setOpen(false)
        } catch (error) {
            console.error('Error creating category:', error)
            alert('Error al crear la categoría')
        }
    }

    const handleSelectCategory = (category: Category) => {
        onChange(getCategoryDisplay(category))
        setOpen(false)
    }

    const filteredCategories = categories.filter((cat) =>
        getCategoryDisplay(cat).toLowerCase().includes(searchQuery.toLowerCase())
    )

    const exactMatch = filteredCategories.find(
        (cat) => getCategoryDisplay(cat).toLowerCase() === searchQuery.toLowerCase()
    )

    const rootCategories = categories.filter((c) => !c.parent_id)

    return (
        <>
            <Popover open={open} onOpenChange={setOpen}>
                <PopoverTrigger asChild>
                    <Button
                        variant="outline"
                        role="combobox"
                        aria-expanded={open}
                        className="w-full justify-between"
                    >
                        {value || "Seleccionar categoría..."}
                        <ChevronsUpDown className="ml-2 h-4 w-4 shrink-0 opacity-50" />
                    </Button>
                </PopoverTrigger>
                <PopoverContent className="w-full p-0" align="start">
                    <Command>
                        <CommandInput
                            placeholder="Buscar categoría..."
                            value={searchQuery}
                            onValueChange={setSearchQuery}
                        />
                        <CommandList>
                            <CommandEmpty>
                                <div className="py-2 px-2">
                                    <p className="text-sm text-slate-600 mb-2">No se encontró la categoría</p>
                                    <Button
                                        size="sm"
                                        onClick={() => {
                                            setNewCategoryName(searchQuery)
                                            setShowCreateDialog(true)
                                        }}
                                        className="w-full"
                                    >
                                        <Plus className="w-4 h-4 mr-2" />
                                        Crear "{searchQuery}"
                                    </Button>
                                </div>
                            </CommandEmpty>
                            <CommandGroup>
                                {filteredCategories.map((category) => {
                                    const displayName = getCategoryDisplay(category)
                                    return (
                                        <CommandItem
                                            key={category.id}
                                            value={displayName}
                                            keywords={[category.name, displayName]}
                                            onMouseDown={(e) => e.preventDefault()}
                                            onSelect={() => {
                                                onChange(displayName)
                                                setOpen(false)
                                                setSearchQuery('')
                                            }}
                                            onPointerUp={() => {
                                                onChange(displayName)
                                                setOpen(false)
                                                setSearchQuery('')
                                            }}
                                            className="cursor-pointer data-[disabled]:opacity-100 data-[disabled]:pointer-events-auto"
                                        >
                                            <Check
                                                className={cn(
                                                    "mr-2 h-4 w-4",
                                                    value === displayName ? "opacity-100" : "opacity-0"
                                                )}
                                            />
                                            {displayName}
                                        </CommandItem>
                                    )
                                })}
                            </CommandGroup>
                        </CommandList>
                    </Command>
                </PopoverContent>
            </Popover>

            {/* Create Category Dialog */}
            <Dialog open={showCreateDialog} onOpenChange={setShowCreateDialog}>
                <DialogContent>
                    <DialogHeader>
                        <DialogTitle>Crear Nueva Categoría</DialogTitle>
                    </DialogHeader>

                    <div className="space-y-4">
                        <div>
                            <label className="text-sm font-medium text-slate-700 mb-2 block">
                                Nombre de la categoría
                            </label>
                            <Input
                                value={newCategoryName}
                                onChange={(e) => setNewCategoryName(e.target.value)}
                                placeholder="Ej: Camisetas"
                            />
                        </div>

                        <div className="flex items-center space-x-2">
                            <input
                                type="checkbox"
                                id="is-subcategory"
                                checked={isSubcategory}
                                onChange={(e) => {
                                    setIsSubcategory(e.target.checked)
                                    if (!e.target.checked) setSelectedParentId('')
                                }}
                                className="w-4 h-4 rounded border-slate-300"
                            />
                            <label htmlFor="is-subcategory" className="text-sm cursor-pointer">
                                ¿Es una sub-categoría?
                            </label>
                        </div>

                        {isSubcategory && (
                            <div>
                                <label className="text-sm font-medium text-slate-700 mb-2 block">
                                    Categoría Padre
                                </label>
                                <Select value={selectedParentId} onValueChange={setSelectedParentId}>
                                    <SelectTrigger>
                                        <SelectValue placeholder="Seleccionar categoría padre" />
                                    </SelectTrigger>
                                    <SelectContent>
                                        {rootCategories.map((cat) => (
                                            <SelectItem key={cat.id} value={cat.id}>
                                                {cat.name}
                                            </SelectItem>
                                        ))}
                                    </SelectContent>
                                </Select>
                            </div>
                        )}
                    </div>

                    <DialogFooter>
                        <Button variant="outline" onClick={() => setShowCreateDialog(false)}>
                            Cancelar
                        </Button>
                        <Button onClick={handleCreateCategory} disabled={!newCategoryName.trim()}>
                            Crear Categoría
                        </Button>
                    </DialogFooter>
                </DialogContent>
            </Dialog>
        </>
    )
}
