import type {
  UploadResponse, FilterRequest, FilterResponse,
  ChartRequest, ChartResponse, ChartRecommendation,
  ColumnType, SearchSuggestion, APIResponse, DataOverview
} from '../types'

const BASE = '/api'

async function request<T>(url: string, opts?: RequestInit): Promise<T> {
  const res = await fetch(url, opts)
  const json: APIResponse<T> = await res.json()
  if (!json.success) throw new Error(json.error || 'Request failed')
  return json.data as T
}

export const api = {
  upload: (file: File): Promise<UploadResponse> => {
    const form = new FormData()
    form.append('file', file)
    return request(`${BASE}/upload`, { method: 'POST', body: form })
  },
  filter: (req: FilterRequest): Promise<FilterResponse> =>
    request(`${BASE}/filter`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(req),
    }),
  chart: (req: ChartRequest): Promise<ChartResponse> =>
    request(`${BASE}/chart`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(req),
    }),
  recommend: (fileId: string): Promise<ChartRecommendation[]> =>
    request(`${BASE}/recommend?fileId=${fileId}`),
  updateColumnType: (fileId: string, column: string, type: ColumnType) =>
    request(`${BASE}/column-type`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ fileId, column, type }),
    }),
  suggest: (fileId: string, q: string): Promise<SearchSuggestion[]> =>
    request(`${BASE}/search/suggest?fileId=${encodeURIComponent(fileId)}&q=${encodeURIComponent(q)}`),
  values: (fileId: string, column: string): Promise<{ value: string; count: number }[]> =>
    request(`${BASE}/values?fileId=${encodeURIComponent(fileId)}&column=${encodeURIComponent(column)}`),
  stats: (fileId: string): Promise<DataOverview> =>
    request(`${BASE}/stats?fileId=${encodeURIComponent(fileId)}`),
  exportUrl: (fileId: string) =>
    `${BASE}/export?fileId=${encodeURIComponent(fileId)}`,
}
