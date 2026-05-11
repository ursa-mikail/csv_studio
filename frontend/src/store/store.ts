import { create } from 'zustand'
import type { UploadResponse, FilterClause, SortClause, ChartConfig, SearchSuggestion, DataOverview } from '../types'

interface AppState {
  dataset: UploadResponse | null
  setDataset: (d: UploadResponse) => void
  clearDataset: () => void

  filters: FilterClause[]
  addFilter: (f: FilterClause) => void
  updateFilter: (id: string, patch: Partial<FilterClause>) => void
  removeFilter: (id: string) => void
  clearFilters: () => void

  sort: SortClause[]
  setSort: (s: SortClause[]) => void
  toggleSort: (column: string) => void

  hiddenColumns: Set<string>
  toggleColumn: (col: string) => void
  setHiddenColumns: (cols: Set<string>) => void

  globalSearch: string
  setGlobalSearch: (s: string) => void
  suggestions: SearchSuggestion[]
  setSuggestions: (s: SearchSuggestion[]) => void
  showSuggestions: boolean
  setShowSuggestions: (v: boolean) => void

  charts: ChartConfig[]
  addChart: (c: ChartConfig) => void
  removeChart: (id: string) => void
  updateChart: (id: string, patch: Partial<ChartConfig>) => void

  overview: DataOverview | null
  setOverview: (o: DataOverview) => void

  activeTab: 'explore' | 'chart' | 'stats'
  setActiveTab: (t: 'explore' | 'chart' | 'stats') => void
}

export const useStore = create<AppState>((set) => ({
  dataset: null,
  setDataset: (dataset) => set({ dataset }),
  clearDataset: () => set({ dataset: null, filters: [], charts: [], globalSearch: '', sort: [], hiddenColumns: new Set(), overview: null }),

  filters: [],
  addFilter: (f) => set((s) => ({ filters: [...s.filters, f] })),
  updateFilter: (id, patch) =>
    set((s) => ({ filters: s.filters.map((f) => (f.id === id ? { ...f, ...patch } : f)) })),
  removeFilter: (id) => set((s) => ({ filters: s.filters.filter((f) => f.id !== id) })),
  clearFilters: () => set({ filters: [] }),

  sort: [],
  setSort: (sort) => set({ sort }),
  toggleSort: (column) => set((s) => {
    const existing = s.sort.find(s => s.column === column)
    if (!existing) return { sort: [{ column, direction: 'asc' }] }
    if (existing.direction === 'asc') return { sort: [{ column, direction: 'desc' }] }
    return { sort: [] }
  }),

  hiddenColumns: new Set(),
  toggleColumn: (col) => set((s) => {
    const next = new Set(s.hiddenColumns)
    if (next.has(col)) next.delete(col)
    else next.add(col)
    return { hiddenColumns: next }
  }),
  setHiddenColumns: (hiddenColumns) => set({ hiddenColumns }),

  globalSearch: '',
  setGlobalSearch: (globalSearch) => set({ globalSearch }),
  suggestions: [],
  setSuggestions: (suggestions) => set({ suggestions }),
  showSuggestions: false,
  setShowSuggestions: (showSuggestions) => set({ showSuggestions }),

  charts: [],
  addChart: (c) => set((s) => ({ charts: [...s.charts, c] })),
  removeChart: (id) => set((s) => ({ charts: s.charts.filter((c) => c.id !== id) })),
  updateChart: (id, patch) =>
    set((s) => ({ charts: s.charts.map((c) => (c.id === id ? { ...c, ...patch } : c)) })),

  overview: null,
  setOverview: (overview) => set({ overview }),

  activeTab: 'explore',
  setActiveTab: (activeTab) => set({ activeTab }),
}))
