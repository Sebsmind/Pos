import { useState } from 'react'
import { motion } from 'framer-motion'
import { Calendar, Edit3, Save, RotateCcw, Plus } from 'lucide-react'
import { ResponsiveGridLayout, useContainerWidth, type Layout } from 'react-grid-layout'
import 'react-grid-layout/css/styles.css'
import 'react-resizable/css/styles.css'
import { Button } from '@/components/ui/Button'
import { Input } from '@/components/ui/Input'
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/Popover'
import { useDashboardStore, DashboardWidget as DashboardWidgetType } from '@/store/dashboardStore'
import KPIRevenueCard from '@/components/modules/dashboard/widgets/KPIRevenueCard'
import KPIOrdersCard from '@/components/modules/dashboard/widgets/KPIOrdersCard'
import KPICityCard from '@/components/modules/dashboard/widgets/KPICityCard'
import KPIEfficiencyCard from '@/components/modules/dashboard/widgets/KPIEfficiencyCard'

// v2.x API: Use useContainerWidth hook instead of WidthProvider HOC

export default function DashboardPage() {
    const { width, containerRef, mounted } = useContainerWidth()
    const { config, isEditMode, updateLayout, toggleEditMode, saveConfig, resetToDefault, setGlobalFilters } = useDashboardStore()
    const [showDatePopover, setShowDatePopover] = useState(false)
    const [customDateStart, setCustomDateStart] = useState(config.globalFilters.dateRange?.start || '')
    const [customDateEnd, setCustomDateEnd] = useState(config.globalFilters.dateRange?.end || '')

    // Convert widget config to react-grid-layout format
    const layout: Layout = config.widgets
        .filter(w => w.visible)
        .map(w => ({
            i: w.id,
            x: w.x,
            y: w.y,
            w: w.w,
            h: w.h,
            minW: w.minW,
            minH: w.minH,
            isDraggable: isEditMode && w.isDraggable,
            isResizable: isEditMode && w.isResizable,
        }))

    const handleLayoutChange = (currentLayout: Layout) => {
        if (isEditMode) {
            updateLayout(currentLayout.map(l => ({
                i: l.i,
                x: l.x,
                y: l.y,
                w: l.w,
                h: l.h,
            })))
        }
    }

    const handleSaveLayout = () => {
        saveConfig()
        toggleEditMode()
    }

    const applyDateRange = (preset: string) => {
        const end = new Date()
        let start = new Date()

        switch (preset) {
            case 'today':
                start = new Date()
                break
            case 'week':
                start.setDate(end.getDate() - 7)
                break
            case 'month':
                start.setMonth(end.getMonth() - 1)
                break
            case 'quarter':
                start.setMonth(end.getMonth() - 3)
                break
            case 'year':
                start.setFullYear(end.getFullYear() - 1)
                break
            default:
                return
        }

        setGlobalFilters({
            dateRange: {
                preset: preset as any,
                start: start.toISOString().split('T')[0],
                end: end.toISOString().split('T')[0],
            },
        })
        setShowDatePopover(false)
    }

    const applyCustomDateRange = () => {
        if (customDateStart && customDateEnd) {
            setGlobalFilters({
                dateRange: {
                    preset: 'custom',
                    start: customDateStart,
                    end: customDateEnd,
                },
            })
            setShowDatePopover(false)
        }
    }

    // Render widget based on type
    const renderWidget = (widget: DashboardWidgetType) => {
        switch (widget.type) {
            case 'kpi-revenue':
                return <KPIRevenueCard key={widget.id} widgetId={widget.id} />
            case 'kpi-orders':
                return <KPIOrdersCard key={widget.id} widgetId={widget.id} />
            case 'kpi-city':
                return <KPICityCard key={widget.id} widgetId={widget.id} />
            case 'kpi-efficiency':
                return <KPIEfficiencyCard key={widget.id} widgetId={widget.id} />
            case 'chart-revenue-trend':
            case 'chart-top-designs':
            case 'chart-revenue-by-city':
            case 'chart-seller-leaderboard':
            default:
                return (
                    <div key={widget.id} className="bg-white rounded-xl shadow-sm border border-slate-200 p-6 h-full flex items-center justify-center">
                        <div className="text-center">
                            <p className="text-sm text-slate-400 mb-2">{widget.type}</p>
                            <p className="text-xs text-slate-300">Próximamente</p>
                        </div>
                    </div>
                )
        }
    }

    const currentPreset = config.globalFilters.dateRange?.preset || 'month'

    return (
        <div className="min-h-screen bg-gradient-to-br from-slate-50 to-slate-100 p-6 pb-24">
            <motion.div
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                className="max-w-[1600px] mx-auto"
            >
                {/* Header */}
                <div className="mb-6 flex items-center justify-between">
                    <div>
                        <h1 className="text-3xl font-bold text-slate-900">Dashboard</h1>
                        <p className="text-slate-600">Análisis y métricas de rendimiento</p>
                    </div>

                    <div className="flex items-center gap-3">
                        {/* Date Range Picker */}
                        <Popover open={showDatePopover} onOpenChange={setShowDatePopover}>
                            <PopoverTrigger asChild>
                                <Button variant="outline" className="w-[200px] justify-start">
                                    <Calendar className="w-4 h-4 mr-2" />
                                    {currentPreset === 'today' && 'Hoy'}
                                    {currentPreset === 'week' && 'Últimos 7 días'}
                                    {currentPreset === 'month' && 'Último mes'}
                                    {currentPreset === 'quarter' && 'Último trimestre'}
                                    {currentPreset === 'year' && 'Último año'}
                                    {currentPreset === 'custom' && 'Rango personalizado'}
                                </Button>
                            </PopoverTrigger>
                            <PopoverContent className="w-80" align="end">
                                <div className="space-y-4">
                                    <h4 className="font-medium text-sm">Filtro de Fecha</h4>

                                    {/* Presets */}
                                    <div className="space-y-1">
                                        {[
                                            { value: 'today', label: 'Hoy' },
                                            { value: 'week', label: 'Últimos 7 días' },
                                            { value: 'month', label: 'Último mes' },
                                            { value: 'quarter', label: 'Último trimestre' },
                                            { value: 'year', label: 'Último año' },
                                        ].map((preset) => (
                                            <button
                                                key={preset.value}
                                                onClick={() => applyDateRange(preset.value)}
                                                className={`w-full text-left px-3 py-2 rounded-md text-sm transition-colors ${currentPreset === preset.value
                                                    ? 'bg-primary text-white'
                                                    : 'hover:bg-slate-100'
                                                    }`}
                                            >
                                                {preset.label}
                                            </button>
                                        ))}
                                    </div>

                                    {/* Custom Range */}
                                    <div className="pt-4 border-t border-slate-200">
                                        <p className="text-sm font-medium mb-2">Rango Personalizado</p>
                                        <div className="space-y-2">
                                            <div>
                                                <label className="text-xs text-slate-600">Desde</label>
                                                <Input
                                                    type="date"
                                                    value={customDateStart}
                                                    onChange={(e) => setCustomDateStart(e.target.value)}
                                                    className="text-sm"
                                                />
                                            </div>
                                            <div>
                                                <label className="text-xs text-slate-600">Hasta</label>
                                                <Input
                                                    type="date"
                                                    value={customDateEnd}
                                                    onChange={(e) => setCustomDateEnd(e.target.value)}
                                                    className="text-sm"
                                                />
                                            </div>
                                            <Button
                                                size="sm"
                                                className="w-full"
                                                disabled={!customDateStart || !customDateEnd}
                                                onClick={applyCustomDateRange}
                                            >
                                                Aplicar Rango
                                            </Button>
                                        </div>
                                    </div>
                                </div>
                            </PopoverContent>
                        </Popover>

                        {/* Edit Layout Toggle */}
                        {!isEditMode ? (
                            <Button onClick={toggleEditMode} variant="outline">
                                <Edit3 className="w-4 h-4 mr-2" />
                                Editar Diseño
                            </Button>
                        ) : (
                            <>
                                <Button onClick={handleSaveLayout} variant="default">
                                    <Save className="w-4 h-4 mr-2" />
                                    Guardar
                                </Button>
                                <Button onClick={resetToDefault} variant="outline">
                                    <RotateCcw className="w-4 h-4 mr-2" />
                                    Restablecer
                                </Button>
                            </>
                        )}
                    </div>
                </div>

                {/* Edit Mode Banner */}
                {isEditMode && (
                    <motion.div
                        initial={{ opacity: 0, y: -10 }}
                        animate={{ opacity: 1, y: 0 }}
                        className="mb-6 bg-primary/10 border border-primary/20 rounded-lg p-4 flex items-center justify-between"
                    >
                        <div className="flex items-center gap-2">
                            <Edit3 className="w-5 h-5 text-primary" />
                            <p className="text-sm font-medium text-primary">
                                Modo Edición: Arrastra y cambia el tamaño de los widgets para personalizar tu dashboard
                            </p>
                        </div>
                        <Button size="sm" variant="ghost" onClick={toggleEditMode}>
                            Cancelar
                        </Button>
                    </motion.div>
                )}

                {/* Grid Layout Container */}
                <div ref={containerRef as React.Ref<HTMLDivElement>} className="w-full">
                    {mounted && (
                        <ResponsiveGridLayout
                            width={width}
                            className="layout"
                            layouts={{ lg: layout }}
                            breakpoints={config.gridConfig.breakpoints}
                            cols={{ lg: 12, md: 6, sm: 4, xs: 2 }}
                            rowHeight={config.gridConfig.rowHeight}
                            onLayoutChange={handleLayoutChange}
                            dragConfig={{ enabled: isEditMode, handle: '.drag-handle' }}
                            resizeConfig={{ enabled: isEditMode, handles: ['s', 'e', 'se'] as const }}
                            containerPadding={[0, 0] as const}
                            margin={[16, 16] as const}
                        >
                            {config.widgets
                                .filter(w => w.visible)
                                .map(widget => (
                                    <div key={widget.id}>
                                        {renderWidget(widget)}
                                    </div>
                                ))}
                        </ResponsiveGridLayout>
                    )}
                </div>

                {/* Empty State */}
                {config.widgets.filter(w => w.visible).length === 0 && (
                    <div className="text-center py-20">
                        <div className="bg-slate-100 rounded-full w-20 h-20 flex items-center justify-center mx-auto mb-4">
                            <Plus className="w-10 h-10 text-slate-400" />
                        </div>
                        <h3 className="text-lg font-semibold text-slate-900 mb-2">No hay widgets visibles</h3>
                        <p className="text-slate-600 mb-4">Agrega widgets para personalizar tu dashboard</p>
                        <Button onClick={resetToDefault}>
                            <RotateCcw className="w-4 h-4 mr-2" />
                            Cargar Diseño Predeterminado
                        </Button>
                    </div>
                )}
            </motion.div>
        </div>
    )
}
