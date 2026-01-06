import { create } from 'zustand'

interface UIState {
    dockExpanded: boolean
    currentModule: string
    setDockExpanded: (expanded: boolean) => void
    setCurrentModule: (module: string) => void
}

export const useUIStore = create<UIState>((set) => ({
    dockExpanded: false,
    currentModule: 'home',
    setDockExpanded: (expanded) => set({ dockExpanded: expanded }),
    setCurrentModule: (module) => set({ currentModule: module }),
}))
