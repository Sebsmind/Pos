import { create } from 'zustand'
import { supabase } from '@/lib/supabase'
import type { Profile, Permission } from '@/lib/types'

interface AuthState {
    user: Profile | null
    permissions: Set<string>
    loading: boolean
    setUser: (user: Profile | null) => void
    loadPermissions: () => Promise<void>
    signOut: () => Promise<void>
    hasPermission: (code: string) => boolean
}

export const useAuthStore = create<AuthState>((set, get) => ({
    user: null,
    permissions: new Set(),
    loading: true,

    setUser: (user) => set({ user }),

    loadPermissions: async () => {
        const { user } = get()
        if (!user || !user.role_id) {
            set({ permissions: new Set() })
            return
        }

        // Load permissions for the user's role
        const { data, error } = await supabase
            .from('role_permissions')
            .select('permission_id, permissions(code)')
            .eq('role_id', user.role_id)

        if (error) {
            console.error('Error loading permissions:', error)
            return
        }

        const permissionCodes = new Set(
            data
                .map((rp: any) => rp.permissions?.code)
                .filter(Boolean)
        )

        set({ permissions: permissionCodes })
    },

    hasPermission: (code: string) => {
        const { permissions } = get()
        return permissions.has(code)
    },

    signOut: async () => {
        await supabase.auth.signOut()
        set({ user: null, permissions: new Set() })
    },
}))
