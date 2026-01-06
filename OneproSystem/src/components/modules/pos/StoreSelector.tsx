import { useEffect, useState } from 'react'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/Select'
import { supabase } from '@/lib/supabase'
import type { GlobalVar } from '@/lib/types'

interface StoreSelectorProps {
    selectedStore: string | null
    onStoreSelect: (storeId: string) => void
}

export default function StoreSelector({ selectedStore, onStoreSelect }: StoreSelectorProps) {
    const [stores, setStores] = useState<GlobalVar[]>([])

    useEffect(() => {
        loadStores()
    }, [])

    const loadStores = async () => {
        const { data, error } = await supabase
            .from('global_vars')
            .select('*')
            .eq('category', 'stores')
            .eq('is_active', true)
            .order('label')

        if (!error && data) {
            setStores(data)
        }
    }

    return (
        <div className="space-y-2">
            <label className="text-sm font-medium text-slate-700">Tienda / Marca</label>
            <Select value={selectedStore || undefined} onValueChange={onStoreSelect}>
                <SelectTrigger>
                    <SelectValue placeholder="Selecciona una tienda" />
                </SelectTrigger>
                <SelectContent>
                    {stores.map((store) => (
                        <SelectItem key={store.id} value={store.id}>
                            {store.label}
                        </SelectItem>
                    ))}
                </SelectContent>
            </Select>
        </div>
    )
}
