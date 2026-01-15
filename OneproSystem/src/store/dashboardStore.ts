import { create } from 'zustand'
import { persist } from 'zustand/middleware'

// Types based on design document
export type WidgetType =
    | 'kpi-revenue'
    | 'kpi-orders'
    | 'kpi-city'
    | 'kpi-efficiency'
    | 'chart-revenue-by-city'
    | 'chart-top-designs'
    | 'chart-shipping-analysis'
    | 'chart-seller-leaderboard'
    | 'chart-discount-impact'
    | 'chart-courier-comparison'
    | 'chart-order-funnel'
    | 'chart-revenue-trend'

export interface DashboardFilters {
    sellerIds?: string[]
    storeIds?: string[]
    cities?: string[]
    dateRange?: {
        start: string
        end: string
        preset?: 'today' | 'week' | 'month' | 'quarter' | 'year' | 'custom'
    }
    statusIds?: string[]
    couriers?: string[]
}

export interface WidgetConfig {
    chartType?: 'bar' | 'line' | 'area' | 'scatter' | 'funnel'
    dateRange?: {
        start: string
        end: string
    }
    filters?: DashboardFilters
    refreshInterval?: number
    customTitle?: string
}

export interface DashboardWidget {
    id: string
    type: WidgetType
    x: number
    y: number
    w: number
    h: number
    visible: boolean
    config?: WidgetConfig
    minW?: number
    minH?: number
    isResizable?: boolean
    isDraggable?: boolean
}

export interface GridConfig {
    cols: number
    rowHeight: number
    breakpoints?: {
        lg: number
        md: number
        sm: number
        xs: number
    }
}

export interface UserDashboardConfig {
    userId: string
    name: string
    lastModified: string
    widgets: DashboardWidget[]
    globalFilters: DashboardFilters
    gridConfig: GridConfig
    isDefault: boolean
}

interface DashboardState {
    config: UserDashboardConfig
    isEditMode: boolean

    // Actions
    updateLayout: (layout: Array<{ i: string; x: number; y: number; w: number; h: number }>) => void
    toggleWidget: (id: string) => void
    addWidget: (widget: DashboardWidget) => void
    removeWidget: (id: string) => void
    updateWidgetConfig: (id: string, config: Partial<WidgetConfig>) => void
    setGlobalFilters: (filters: Partial<DashboardFilters>) => void
    toggleEditMode: () => void
    saveConfig: () => void
    resetToDefault: () => void
}

// Default dashboard configuration
const createDefaultConfig = (): UserDashboardConfig => {
    const now = new Date().toISOString()
    const oneMonthAgo = new Date()
    oneMonthAgo.setMonth(oneMonthAgo.getMonth() - 1)

    return {
        userId: 'guest',
        name: 'Default Dashboard',
        lastModified: now,
        isDefault: true,
        globalFilters: {
            dateRange: {
                preset: 'month',
                start: oneMonthAgo.toISOString().split('T')[0],
                end: new Date().toISOString().split('T')[0],
            },
        },
        gridConfig: {
            cols: 12,
            rowHeight: 30,
            breakpoints: {
                lg: 1200,
                md: 996,
                sm: 768,
                xs: 480,
            },
        },
        widgets: [
            {
                id: 'kpi-revenue-001',
                type: 'kpi-revenue',
                x: 0,
                y: 0,
                w: 3,
                h: 6,
                visible: true,
                isResizable: true,
                isDraggable: true,
                minW: 2,
                minH: 4,
                config: {
                    customTitle: 'Ventas Totales',
                    refreshInterval: 300,
                },
            },
            {
                id: 'kpi-orders-002',
                type: 'kpi-orders',
                x: 3,
                y: 0,
                w: 2,
                h: 6,
                visible: true,
                isResizable: true,
                isDraggable: true,
                minW: 2,
                minH: 4,
                config: {
                    customTitle: 'Volumen de Pedidos',
                    refreshInterval: 300,
                },
            },
            {
                id: 'kpi-city-003',
                type: 'kpi-city',
                x: 5,
                y: 0,
                w: 2,
                h: 6,
                visible: true,
                isResizable: true,
                isDraggable: true,
                minW: 2,
                minH: 4,
                config: {
                    customTitle: 'Ciudad Principal',
                    refreshInterval: 600,
                },
            },
            {
                id: 'kpi-efficiency-004',
                type: 'kpi-efficiency',
                x: 7,
                y: 0,
                w: 2,
                h: 6,
                visible: true,
                isResizable: true,
                isDraggable: true,
                minW: 2,
                minH: 4,
                config: {
                    customTitle: 'Tiempo Promedio de Entrega',
                    refreshInterval: 600,
                },
            },
        ],
    }
}

export const useDashboardStore = create<DashboardState>()(
    persist(
        (set, get) => ({
            config: createDefaultConfig(),
            isEditMode: false,

            updateLayout: (layout) => {
                const { config } = get()
                const updatedWidgets = config.widgets.map((widget) => {
                    const layoutItem = layout.find((l) => l.i === widget.id)
                    if (layoutItem) {
                        return {
                            ...widget,
                            x: layoutItem.x,
                            y: layoutItem.y,
                            w: layoutItem.w,
                            h: layoutItem.h,
                        }
                    }
                    return widget
                })

                set({
                    config: {
                        ...config,
                        widgets: updatedWidgets,
                        lastModified: new Date().toISOString(),
                    },
                })
            },

            toggleWidget: (id) => {
                const { config } = get()
                const updatedWidgets = config.widgets.map((widget) =>
                    widget.id === id ? { ...widget, visible: !widget.visible } : widget
                )

                set({
                    config: {
                        ...config,
                        widgets: updatedWidgets,
                        lastModified: new Date().toISOString(),
                    },
                })
            },

            addWidget: (widget) => {
                const { config } = get()
                set({
                    config: {
                        ...config,
                        widgets: [...config.widgets, widget],
                        lastModified: new Date().toISOString(),
                    },
                })
            },

            removeWidget: (id) => {
                const { config } = get()
                const updatedWidgets = config.widgets.filter((w) => w.id !== id)

                set({
                    config: {
                        ...config,
                        widgets: updatedWidgets,
                        lastModified: new Date().toISOString(),
                    },
                })
            },

            updateWidgetConfig: (id, configUpdate) => {
                const { config } = get()
                const updatedWidgets = config.widgets.map((widget) =>
                    widget.id === id
                        ? { ...widget, config: { ...widget.config, ...configUpdate } }
                        : widget
                )

                set({
                    config: {
                        ...config,
                        widgets: updatedWidgets,
                        lastModified: new Date().toISOString(),
                    },
                })
            },

            setGlobalFilters: (filters) => {
                const { config } = get()
                set({
                    config: {
                        ...config,
                        globalFilters: {
                            ...config.globalFilters,
                            ...filters,
                        },
                        lastModified: new Date().toISOString(),
                    },
                })
            },

            toggleEditMode: () => {
                set({ isEditMode: !get().isEditMode })
            },

            saveConfig: () => {
                const { config } = get()
                set({
                    config: {
                        ...config,
                        lastModified: new Date().toISOString(),
                    },
                })
            },

            resetToDefault: () => {
                set({
                    config: createDefaultConfig(),
                    isEditMode: false,
                })
            },
        }),
        {
            name: 'dashboard_v1_guest',
            version: 1,
        }
    )
)
