import { create } from 'zustand'
import { supabase } from '@/lib/supabase'
import type { Profile } from '@/lib/types'

interface AuthState {
    user: any | null // Supabase auth user
    profile: Profile | null // Our profiles table data
    permissions: Set<string>
    isAuthenticated: boolean
    loading: boolean

    // Actions
    login: (email: string, password: string) => Promise<{ success: boolean; error?: string }>
    logout: () => Promise<void>
    loadPermissions: () => Promise<void>
    setUser: (user: any) => void
    setProfile: (profile: Profile | null) => void
    hasPermission: (code: string) => boolean
}

export const useAuthStore = create<AuthState>((set, get) => ({
    user: null,
    profile: null,
    permissions: new Set(),
    isAuthenticated: false,
    loading: true,

    setUser: (user) => set({ user, isAuthenticated: !!user }),

    setProfile: (profile) => set({ profile }),

    login: async (email: string, password: string) => {
        try {
            // 1. Authenticate with Supabase
            const { data: authData, error: authError } = await supabase.auth.signInWithPassword({
                email,
                password,
            })

            if (authError) {
                return {
                    success: false,
                    error: authError.message || 'Invalid credentials'
                }
            }

            if (!authData.user) {
                return { success: false, error: 'Authentication failed' }
            }

            // 2. Fetch user profile (includes company_id and role_id)
            const { data: profile, error: profileError } = await supabase
                .from('profiles')
                .select('*')
                .eq('id', authData.user.id)
                .single()

            if (profileError || !profile) {
                // Profile doesn't exist - this shouldn't happen in normal flow
                await supabase.auth.signOut()
                return {
                    success: false,
                    error: 'User profile not found. Please contact support.'
                }
            }

            // 3. Fetch permissions via role_permissions
            const { data: rolePermissions, error: permError } = await supabase
                .from('role_permissions')
                .select('permission_id, permissions(code)')
                .eq('role_id', profile.role_id || '')

            if (permError) {
                console.error('Error loading permissions:', permError)
            }

            // Extract permission codes
            const permissionCodes = new Set<string>(
                rolePermissions
                    ?.map((rp: any) => rp.permissions?.code)
                    .filter(Boolean) || []
            )

            // 4. Update state
            set({
                user: authData.user,
                profile,
                permissions: permissionCodes,
                isAuthenticated: true,
                loading: false,
            })

            return { success: true }

        } catch (error: any) {
            console.error('Login error:', error)
            return {
                success: false,
                error: error.message || 'An unexpected error occurred'
            }
        }
    },

    loadPermissions: async () => {
        const { profile } = get()
        if (!profile || !profile.role_id) {
            set({ permissions: new Set() })
            return
        }

        // Load permissions for the user's role
        const { data, error } = await supabase
            .from('role_permissions')
            .select('permission_id, permissions(code)')
            .eq('role_id', profile.role_id)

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

    logout: async () => {
        await supabase.auth.signOut()
        set({
            user: null,
            profile: null,
            permissions: new Set(),
            isAuthenticated: false
        })
    },
}))
