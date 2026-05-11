export type ColumnType = 'string' | 'number' | 'date' | 'category' | 'boolean'

export interface ColumnMeta {
  name: string
  type: ColumnType
  unique: number
  missing: number
  suggestedUse: string
  sample: string[]
  min?: number
  max?: number
}

export interface UploadResponse {
  fileId: string
  filename: string
  columns: ColumnMeta[]
  preview: string[][]
  headers: string[]
  totalRows: number
}

export interface FilterClause {
  id: string
  column: string
  operator: FilterOperator
  value: string
  logic?: 'AND' | 'OR'
}

export type FilterOperator = 'eq' | 'neq' | 'gt' | 'lt' | 'gte' | 'lte' | 'contains' | 'in' | 'isnull' | 'notnull' | 'startswith' | 'between'

export interface SortClause {
  column: string
  direction: 'asc' | 'desc'
}

export interface FilterRequest {
  fileId: string
  filters: Omit<FilterClause, 'id'>[]
  search: string
  limit: number
  offset: number
  sort?: SortClause[]
  columns?: string[]
}

export interface FilterResponse {
  rows: string[][]
  headers: string[]
  totalRows: number
  filtered: number
}

export interface ChartRequest {
  fileId: string
  xColumn: string
  yColumn: string
  groupBy?: string
  aggregation: 'sum' | 'avg' | 'count' | 'min' | 'max'
  filters: Omit<FilterClause, 'id'>[]
  limit?: number
  sortResult?: 'asc' | 'desc' | 'none'
}

export interface ChartDataPoint {
  label: string
  value: number | string
  group?: string
}

export interface ChartResponse {
  data: ChartDataPoint[]
  xLabel: string
  yLabel: string
  chartType: string
  aggregation: string
}

export type ChartType = 'bar' | 'line' | 'area' | 'pie' | 'scatter'

export interface ChartConfig {
  id: string
  type: ChartType
  xColumn: string
  yColumn: string
  groupBy?: string
  aggregation: 'sum' | 'avg' | 'count' | 'min' | 'max'
  label: string
  color?: string
  topN?: number
  sortResult?: 'asc' | 'desc' | 'none'
  data?: ChartDataPoint[]
}

export interface ChartRecommendation {
  type: ChartType
  xColumn: string
  yColumn: string
  aggregation: 'sum' | 'avg' | 'count' | 'min' | 'max'
  label: string
  icon: string
}

export interface SearchSuggestion {
  column: string
  value: string
  count: number
  type: 'value' | 'column' | 'filter'
}

export interface ColumnStats {
  name: string
  type: string
  count: number
  missing: number
  unique: number
  min?: number
  max?: number
  mean?: number
  median?: number
  stdDev?: number
  topValues: { value: string; count: number }[]
}

export interface DataOverview {
  totalRows: number
  totalCols: number
  completenessPct: number
  duplicateRows: number
  columns: ColumnStats[]
}

export interface APIResponse<T> {
  success: boolean
  data?: T
  error?: string
}
