import { BrowserRouter, Routes, Route } from 'react-router-dom'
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

function App() {
    return (
        <BrowserRouter>
            <div className="relative min-h-screen">
                {/* Main content wrapper with bottom padding for fixed dock */}
                <div className="pb-32">
                    <Routes>
                        <Route path="/" element={<Launchpad />} />
                        <Route path="/pos" element={<POSPage />} />
                        <Route path="/inventory" element={<InventoryPage />} />
                        <Route path="/assets" element={<AssetsPage />} />
                        <Route path="/production" element={<ProductionPage />} />
                        <Route path="/dispatch" element={<DispatchPage />} />
                        <Route path="/dashboard" element={<DashboardPage />} />
                        <Route path="/reports" element={<ReportsPage />} />
                        <Route path="/settings" element={<SettingsPage />} />
                    </Routes>
                </div>

                {/* Fixed Bottom Navigation */}
                <Dock />
            </div>
        </BrowserRouter>
    )
}

export default App
