import { useEffect, useState, useRef } from 'react'
import { BrowserRouter, Routes, Route, Navigate, useLocation } from 'react-router-dom'
import { useAuthStore } from '@/store/authStore'
import { supabase } from '@/lib/supabase'
import Launchpad from '@/components/layout/Launchpad'
import Dock from '@/components/layout/Dock'
import POSPage from '@/pages/POS'
import InventoryPage from '@/pages/Inventory'
import AssetsPage from '@/pages/Assets'
import ProductionPage from '@/pages/Production'
import DispatchPage from '@/pages/Dispatch'
import DashboardPage from '@/pages/Dashboard'
import ReportsPage from '@/pages/Reports'
import SettingsPage from '@/pages/Settings'
import LoginPage from '@/pages/Login'
import { Loader2, RefreshCw, WifiOff, AlertTriangle } from 'lucide-react'
import { Button } from '@/components/ui/Button'

// Auth-aware layout wrapper
function AppLayout({ children }: { children: React.ReactNode }) {
    const location = useLocation()
    const { isAuthenticated } = useAuthStore()
    const showDock = isAuthenticated && location.pathname !== '/'
    return (
        <div className="relative min-h-screen">
            <div className={showDock ? 'pb-32' : ''}>{children}</div>
            {showDock && <Dock />}
        </div>
    )
}

// Loading screen
function LoadingScreen() {
    return (
        <div className="min-h-screen bg-slate-50 flex items-center justify-center">
            <div className="text-center">
                <Loader2 className="w-12 h-12 text-primary animate-spin mx-auto mb-4" />
                <p className="text-slate-600 font-medium">Cargando sistema...</p>
            </div>
        </div>
    )
}

// Connection Error screen (SAFE - No destruye la sesión)
function ConnectionErrorScreen({ onRetry, message }: { onRetry: () => void, message?: string }) {
    return (
        <div className="min-h-screen bg-slate-50 flex items-center justify-center p-6">
            <div className="max-w-md w-full bg-white rounded-3xl shadow-xl p-8 text-center">
                <div className="w-16 h-16 bg-amber-100 rounded-full flex items-center justify-center mx-auto mb-4">
                    <AlertTriangle className="w-8 h-8 text-amber-600" />
                </div>
                <h2 className="text-2xl font-bold text-slate-900 mb-2">Problema de Carga</h2>
                <p className="text-slate-600 mb-6">
                    {message || "Hubo un inconveniente al cargar tus datos. Tu sesión sigue activa en otras pestañas."}
                </p>
                <Button onClick={onRetry} className="w-full" size="lg">
                    <RefreshCw className="w-5 h-5 mr-2" />
                    Reintentar
                </Button>
            </div>
        </div>
    )
}

// Protected route wrapper
function ProtectedRoute({ children }: { children: React.ReactNode }) {
    const { isAuthenticated, loading } = useAuthStore()

    if (loading) return <LoadingScreen />
    if (!isAuthenticated) return <Navigate to="/login" replace />

    return <>{children}</>
}

function App() {
    const { setUser, setProfile, loadPermissions, loading } = useAuthStore()
    const [connectionError, setConnectionError] = useState<{ show: boolean, msg: string }>({ show: false, msg: '' })

    // Usamos useRef para evitar bucles de renderizado en el useEffect
    const isInitializing = useRef(false)

    // Lógica principal de inicio
    const initAuth = async () => {
        // Evitar doble ejecución si ya está corriendo
        if (isInitializing.current) return
        isInitializing.current = true

        try {
            setConnectionError({ show: false, msg: '' })

            // 1. Obtener sesión
            const { data: { session }, error: sessionError } = await supabase.auth.getSession()

            if (sessionError) {
                console.error('[App] Session Error:', sessionError)
                // SOLO cerrar sesión si el token es inválido explícitamente (400/401)
                // Cualquier otro error (red, timeout) NO debe cerrar sesión
                if (sessionError.status === 400 || sessionError.status === 401) {
                    await supabase.auth.signOut()
                    return
                }
                throw new Error("Error verificando sesión")
            }

            if (session?.user) {
                // 2. Obtener Perfil
                const { data: profile, error: profileError } = await supabase
                    .from('profiles')
                    .select('*')
                    .eq('id', session.user.id)
                    .single()

                if (profileError) {
                    console.error('[App] Profile Fetch Error:', profileError)
                    // CRÍTICO: NO CERRAR SESIÓN AQUÍ.
                    // Si falla el perfil, solo mostramos error en ESTA pestaña.
                    // Cerrar sesión aquí mataría la Pestaña A.
                    throw new Error("No se pudo cargar el perfil de usuario.")
                }

                if (!profile) {
                    // Perfil no existe
                    throw new Error("Perfil de usuario no encontrado.")
                }

                // 3. Cargar datos al store
                setUser(session.user)
                setProfile(profile)
                await loadPermissions()
            }
        } catch (error: any) {
            console.error('[App] Init Failed:', error)
            // En lugar de sacar al usuario, mostramos pantalla de reintento
            setConnectionError({ show: true, msg: error.message || 'Error de conexión' })
        } finally {
            isInitializing.current = false
            useAuthStore.setState({ loading: false })
        }
    }

    useEffect(() => {
        // Ejecutar UNA sola vez al montar
        initAuth()

        // Escuchar eventos de Supabase
        const { data: { subscription } } = supabase.auth.onAuthStateChange(async (event, session) => {
            console.log('[Auth Event]', event)

            // DEDUPLICACIÓN: Si es el mismo usuario, ignorar SIGNED_IN (evita recargas al cambiar pestaña)
            const currentUser = useAuthStore.getState().user
            if (event === 'SIGNED_IN' && currentUser?.id === session?.user?.id) {
                return
            }

            // SOLO reaccionar si cambia el usuario real o cerramos sesión
            if (event === 'SIGNED_OUT') {
                useAuthStore.setState({
                    user: null,
                    profile: null,
                    permissions: new Set(),
                    isAuthenticated: false,
                    loading: false
                })
            } else if (event === 'SIGNED_IN' && session?.user) {
                // Si es un usuario nuevo/diferente, recargar todo
                // (Normalmente esto pasa en el login, no en cambio de pestaña)
                useAuthStore.setState({ loading: true })
                isInitializing.current = false // Permitir initAuth de nuevo
                initAuth()
            }
            // IGNORAR TOKEN_REFRESHED explícitamente para no causar conflictos
        })

        return () => subscription.unsubscribe()
    }, []) // Array vacío: Solo al montar

    // Renderizado de UI
    if (connectionError.show && !loading) {
        return <ConnectionErrorScreen
            message={connectionError.msg}
            onRetry={() => {
                useAuthStore.setState({ loading: true })
                isInitializing.current = false
                initAuth()
            }}
        />
    }

    if (loading) {
        return <LoadingScreen />
    }

    return (
        <BrowserRouter>
            <AppLayout>
                <Routes>
                    <Route path="/login" element={<LoginPage />} />
                    <Route path="/" element={<ProtectedRoute><Launchpad /></ProtectedRoute>} />
                    <Route path="/pos" element={<ProtectedRoute><POSPage /></ProtectedRoute>} />
                    <Route path="/inventory" element={<ProtectedRoute><InventoryPage /></ProtectedRoute>} />
                    <Route path="/assets" element={<ProtectedRoute><AssetsPage /></ProtectedRoute>} />
                    <Route path="/production" element={<ProtectedRoute><ProductionPage /></ProtectedRoute>} />
                    <Route path="/dispatch" element={<ProtectedRoute><DispatchPage /></ProtectedRoute>} />
                    <Route path="/dashboard" element={<ProtectedRoute><DashboardPage /></ProtectedRoute>} />
                    <Route path="/reports" element={<ProtectedRoute><ReportsPage /></ProtectedRoute>} />
                    <Route path="/settings" element={<ProtectedRoute><SettingsPage /></ProtectedRoute>} />
                </Routes>
            </AppLayout>
        </BrowserRouter>
    )
}

export default App