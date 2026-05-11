import { useEffect, useState, useCallback, useRef } from 'react'
import { useStore } from '../store/store'
import { api } from '../services/api'
import type { FilterResponse, ColumnType } from '../types'
import toast from 'react-hot-toast'

const PAGE = 100

function cellClass(type: ColumnType) {
  switch (type) {
    case 'number':   return 'cell-number'
    case 'date':     return 'cell-date'
    case 'category': return 'cell-cat'
    default:         return ''
  }
}

export function DataTable() {
  const dataset     = useStore((s) => s.dataset)
  const filters     = useStore((s) => s.filters)
  const globalSearch= useStore((s) => s.globalSearch)
  const sort        = useStore((s) => s.sort)
  const toggleSort  = useStore((s) => s.toggleSort)
  const hiddenColumns = useStore((s) => s.hiddenColumns)

  const [data, setData]     = useState<FilterResponse | null>(null)
  const [loading, setLoading] = useState(false)
  const [offset, setOffset] = useState(0)
  const debounce = useRef<ReturnType<typeof setTimeout>>()

  const load = useCallback(async (off = 0) => {
    if (!dataset) return
    setLoading(true)
    try {
      const visibleCols = dataset.headers.filter(h => !hiddenColumns.has(h))
      const res = await api.filter({
        fileId: dataset.fileId,
        filters: filters.map(({ id: _id, ...f }) => f),
        search: globalSearch,
        limit: PAGE,
        offset: off,
        sort: sort.length ? sort : undefined,
        columns: hiddenColumns.size > 0 ? visibleCols : undefined,
      })
      setData(res)
      setOffset(off)
    } catch (e: unknown) {
      toast.error(e instanceof Error ? e.message : 'Load failed')
    } finally {
      setLoading(false)
    }
  }, [dataset, filters, globalSearch, sort, hiddenColumns])

  useEffect(() => {
    clearTimeout(debounce.current)
    debounce.current = setTimeout(() => load(0), 120)
  }, [load])

  const copyCell = (val: string) => {
    navigator.clipboard.writeText(val).then(() => toast.success('Copied!', { duration: 1200 }))
  }

  const handleExport = () => {
    if (!dataset) return
    const url = api.exportUrl(dataset.fileId)
    const a = document.createElement('a')
    a.href = url
    a.download = `${dataset.filename.replace('.csv','')}_export.csv`
    a.click()
  }

  if (!dataset) return null

  const headers = data?.headers ?? dataset.headers.filter(h => !hiddenColumns.has(h))
  const rows    = data?.rows ?? []
  const total   = data?.filtered ?? 0
  const allRows = data?.totalRows ?? dataset.totalRows
  const currentPage = Math.floor(offset / PAGE) + 1
  const totalPages  = Math.max(1, Math.ceil(total / PAGE))

  const colTypeMap = Object.fromEntries(dataset.columns.map(c => [c.name, c.type]))

  const getSortIcon = (col: string) => {
    const s = sort.find(s => s.column === col)
    if (!s) return <span style={{ color: 'var(--text-dim)', fontSize: 10 }}>⇅</span>
    return s.direction === 'asc'
      ? <span style={{ color: 'var(--accent)', fontSize: 11 }}>↑</span>
      : <span style={{ color: 'var(--accent)', fontSize: 11 }}>↓</span>
  }

  return (
    <div style={{ display: 'flex', flexDirection: 'column', height: '100%', overflow: 'hidden' }}>
      {/* Stats bar */}
      <div className="data-stats">
        <span>
          <span className="data-stat-value">{Math.min(offset + PAGE, total).toLocaleString()}</span>
          {' / '}
          <span className="data-stat-value">{total.toLocaleString()}</span>
          {' filtered'}
        </span>
        <span className="data-stat-sep">·</span>
        <span><span className="data-stat-value">{allRows.toLocaleString()}</span> total</span>
        {sort.length > 0 && (
          <>
            <span className="data-stat-sep">·</span>
            <span style={{ color: 'var(--accent3)' }}>
              sorted by {sort.map(s => `${s.column} ${s.direction}`).join(', ')}
            </span>
          </>
        )}
        {loading && <span style={{ color: 'var(--accent3)', fontSize: 11 }}>Loading…</span>}

        {/* Pagination + export */}
        <div style={{ marginLeft: 'auto', display: 'flex', gap: 6, alignItems: 'center' }}>
          <span style={{ fontSize: 11, color: 'var(--text-muted)' }}>
            Page {currentPage} / {totalPages}
          </span>
          <button className="table-nav-btn" disabled={offset === 0} onClick={() => load(0)}>«</button>
          <button className="table-nav-btn" disabled={offset === 0} onClick={() => load(Math.max(0, offset - PAGE))}>‹</button>
          <button className="table-nav-btn" disabled={offset + PAGE >= total} onClick={() => load(offset + PAGE)}>›</button>
          <button className="table-nav-btn" disabled={offset + PAGE >= total} onClick={() => load((totalPages - 1) * PAGE)}>»</button>
          <button className="export-btn" onClick={handleExport} title="Download full dataset as CSV">
            ↓ Export CSV
          </button>
        </div>
      </div>

      {/* Table */}
      <div className="data-table-wrap">
        <table className="data-table">
          <thead>
            <tr>
              <th style={{ width: 48 }}><div className="th-inner">#</div></th>
              {headers.map(h => (
                <th key={h} onClick={() => toggleSort(h)} style={{ cursor: 'pointer', userSelect: 'none' }}>
                  <div className="th-inner">
                    <span className={`type-dot ${colTypeMap[h] ?? 'string'}`} />
                    {h}
                    {getSortIcon(h)}
                  </div>
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {rows.map((row, ri) => (
              <tr key={ri}>
                <td style={{ color: 'var(--text-dim)', userSelect: 'none' }}>{offset + ri + 1}</td>
                {row.map((cell, ci) => {
                  const type = colTypeMap[headers[ci]] ?? 'string'
                  const isEmpty = cell === '' || cell.toLowerCase() === 'null' || cell.toLowerCase() === 'n/a'
                  return (
                    <td
                      key={ci}
                      className={isEmpty ? 'cell-null' : cellClass(type)}
                      title={`Click to copy: ${cell}`}
                      onClick={() => !isEmpty && copyCell(cell)}
                      style={{ cursor: isEmpty ? 'default' : 'pointer' }}
                    >
                      {isEmpty ? '—' : cell}
                    </td>
                  )
                })}
              </tr>
            ))}
            {rows.length === 0 && !loading && (
              <tr>
                <td colSpan={headers.length + 1}>
                  <div className="empty-state">
                    <div className="empty-icon">🔍</div>
                    <div className="empty-title">No rows match</div>
                    <div className="empty-sub">Try adjusting your filters or search query</div>
                  </div>
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  )
}
