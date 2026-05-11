import { useState } from 'react'
import { Plus, X, ChevronDown, ChevronUp, Eye, EyeOff } from 'lucide-react'
import { useStore } from '../store/store'
import { api } from '../services/api'
import type { FilterClause, FilterOperator, ColumnType } from '../types'
import toast from 'react-hot-toast'

const OPERATORS: { op: FilterOperator; label: string; types: ColumnType[] }[] = [
  { op: 'eq',         label: '= equals',       types: ['string','number','category','date','boolean'] },
  { op: 'neq',        label: '≠ not equals',   types: ['string','number','category','date','boolean'] },
  { op: 'contains',   label: '⊃ contains',     types: ['string','category'] },
  { op: 'startswith', label: '▷ starts with',  types: ['string','category'] },
  { op: 'in',         label: '∈ in list',      types: ['string','category'] },
  { op: 'gt',         label: '> greater than', types: ['number','date'] },
  { op: 'gte',        label: '≥ at least',     types: ['number','date'] },
  { op: 'lt',         label: '< less than',    types: ['number','date'] },
  { op: 'lte',        label: '≤ at most',      types: ['number','date'] },
  { op: 'isnull',     label: '∅ is blank',     types: ['string','number','date','category','boolean'] },
  { op: 'notnull',    label: '✓ not blank',    types: ['string','number','date','category','boolean'] },
]

const TYPE_COLORS: Record<ColumnType, string> = {
  number:   'var(--accent)',
  date:     'var(--accent3)',
  category: 'var(--accent4)',
  string:   'var(--text-dim)',
  boolean:  'var(--accent2)',
}

export function Sidebar() {
  const dataset       = useStore((s) => s.dataset)
  const filters       = useStore((s) => s.filters)
  const addFilter     = useStore((s) => s.addFilter)
  const updateFilter  = useStore((s) => s.updateFilter)
  const removeFilter  = useStore((s) => s.removeFilter)
  const clearFilters  = useStore((s) => s.clearFilters)
  const hiddenColumns = useStore((s) => s.hiddenColumns)
  const toggleColumn  = useStore((s) => s.toggleColumn)
  const sort          = useStore((s) => s.sort)
  const toggleSort    = useStore((s) => s.toggleSort)

  const [colsOpen,    setColsOpen]    = useState(true)
  const [filtersOpen, setFiltersOpen] = useState(true)
  const [savedFilters, setSavedFilters] = useState<{ name: string; filters: FilterClause[] }[]>([])
  const [saveName, setSaveName] = useState('')
  const [showSave, setShowSave] = useState(false)
  const [valueOptions, setValueOptions] = useState<Record<string, string[]>>({})

  if (!dataset) return null

  const getColType = (name: string): ColumnType =>
    dataset.columns.find(c => c.name === name)?.type ?? 'string'

  const opsForCol = (name: string) =>
    OPERATORS.filter(o => o.types.includes(getColType(name)))

  const addNewFilter = () => {
    const first = dataset.columns[0]
    addFilter({
      id: Math.random().toString(36).slice(2),
      column: first?.name ?? '',
      operator: 'eq',
      value: '',
    })
  }

  const loadValueOptions = async (column: string) => {
    if (valueOptions[column]) return
    try {
      const vals = await api.values(dataset.fileId, column)
      setValueOptions(prev => ({ ...prev, [column]: vals.slice(0, 30).map(v => v.value) }))
    } catch {}
  }

  const saveCurrentFilters = () => {
    if (!saveName.trim() || filters.length === 0) return
    setSavedFilters(prev => [...prev, { name: saveName.trim(), filters }])
    setSaveName('')
    setShowSave(false)
    toast.success('Filter preset saved')
  }

  const applyPreset = (preset: { name: string; filters: FilterClause[] }) => {
    clearFilters()
    preset.filters.forEach(f => addFilter({ ...f, id: Math.random().toString(36).slice(2) }))
    toast.success(`Preset "${preset.name}" applied`)
  }

  const getSortIcon = (col: string) => {
    const s = sort.find(s => s.column === col)
    if (!s) return null
    return <span style={{ fontSize: 10, color: 'var(--accent)' }}>{s.direction === 'asc' ? '↑' : '↓'}</span>
  }

  return (
    <aside className="sidebar">
      {/* Columns */}
      <div className="sidebar-section">
        <div className="sidebar-title" style={{ cursor: 'pointer' }} onClick={() => setColsOpen(v => !v)}>
          <span>Columns ({dataset.columns.length})</span>
          <div style={{ display: 'flex', gap: 6, alignItems: 'center' }}>
            {hiddenColumns.size > 0 && (
              <span style={{ fontSize: 10, color: 'var(--accent2)' }}>{hiddenColumns.size} hidden</span>
            )}
            {colsOpen ? <ChevronUp size={12} /> : <ChevronDown size={12} />}
          </div>
        </div>
        {colsOpen && dataset.columns.map(col => {
          const isHidden = hiddenColumns.has(col.name)
          const isSorted = sort.some(s => s.column === col.name)
          return (
            <div
              key={col.name}
              className="col-pill"
              style={{ opacity: isHidden ? 0.4 : 1 }}
            >
              <div
                className="type-dot"
                style={{ background: TYPE_COLORS[col.type] }}
                title={`Type: ${col.type} · ${col.suggestedUse}`}
              />
              <span
                className="col-name"
                onClick={() => toggleSort(col.name)}
                style={{ cursor: 'pointer', flex: 1 }}
                title="Click to sort"
              >
                {col.name}
              </span>
              {isSorted && getSortIcon(col.name)}
              <button
                className="icon-btn"
                onClick={() => toggleColumn(col.name)}
                title={isHidden ? 'Show column' : 'Hide column'}
              >
                {isHidden ? <EyeOff size={11} /> : <Eye size={11} />}
              </button>
            </div>
          )
        })}
      </div>

      {/* Filters */}
      <div className="sidebar-section" style={{ flex: 1, overflow: 'hidden', display: 'flex', flexDirection: 'column' }}>
        <div className="sidebar-title" style={{ cursor: 'pointer', flexShrink: 0 }} onClick={() => setFiltersOpen(v => !v)}>
          <span>
            Filters
            {filters.length > 0 && (
              <span className="filter-count-badge" style={{ marginLeft: 6 }}>{filters.length}</span>
            )}
          </span>
          <div style={{ display: 'flex', gap: 6, alignItems: 'center' }}>
            {filters.length > 0 && (
              <>
                <button className="icon-btn" title="Save preset" onClick={e => { e.stopPropagation(); setShowSave(v => !v) }}>
                  <span style={{ fontSize: 11 }}>💾</span>
                </button>
                <button className="icon-btn" title="Clear all" onClick={e => { e.stopPropagation(); clearFilters() }}>
                  <X size={12} />
                </button>
              </>
            )}
            {filtersOpen ? <ChevronUp size={12} /> : <ChevronDown size={12} />}
          </div>
        </div>

        {filtersOpen && (
          <div style={{ flex: 1, overflowY: 'auto' }}>
            {/* Save preset UI */}
            {showSave && (
              <div style={{ display: 'flex', gap: 4, marginBottom: 8 }}>
                <input
                  className="filter-input"
                  placeholder="Preset name…"
                  value={saveName}
                  onChange={e => setSaveName(e.target.value)}
                  onKeyDown={e => e.key === 'Enter' && saveCurrentFilters()}
                  style={{ flex: 1 }}
                />
                <button
                  style={{ padding: '5px 10px', background: 'var(--accent)', color: 'var(--bg)', border: 'none', borderRadius: 5, cursor: 'pointer', fontSize: 11, fontFamily: 'var(--font-mono)', fontWeight: 700 }}
                  onClick={saveCurrentFilters}
                >Save</button>
              </div>
            )}

            {/* Saved presets */}
            {savedFilters.length > 0 && (
              <div style={{ marginBottom: 8 }}>
                <div style={{ fontSize: 10, color: 'var(--text-muted)', marginBottom: 4, textTransform: 'uppercase', letterSpacing: '0.06em' }}>Presets</div>
                {savedFilters.map((p, i) => (
                  <div key={i} style={{ display: 'flex', gap: 4, alignItems: 'center', marginBottom: 3 }}>
                    <button
                      style={{ flex: 1, textAlign: 'left', padding: '4px 8px', background: 'var(--surface2)', border: '1px solid var(--border)', borderRadius: 5, color: 'var(--text-muted)', fontSize: 11, cursor: 'pointer', fontFamily: 'var(--font-mono)' }}
                      onClick={() => applyPreset(p)}
                    >{p.name}</button>
                    <button className="icon-btn" onClick={() => setSavedFilters(prev => prev.filter((_, j) => j !== i))}>
                      <X size={10} />
                    </button>
                  </div>
                ))}
              </div>
            )}

            <div className="filter-builder">
              {filters.map((f, idx) => (
                <FilterRow
                  key={f.id}
                  clause={f}
                  columns={dataset.columns.map(c => ({ name: c.name, type: c.type }))}
                  ops={opsForCol(f.column)}
                  valueOptions={valueOptions[f.column] ?? []}
                  onFocusColumn={() => loadValueOptions(f.column)}
                  onUpdate={(patch) => updateFilter(f.id, patch)}
                  onRemove={() => {
                    removeFilter(f.id)
                    toast(`Filter removed`, {
                      duration: 2500,
                      icon: '↩',
                    })
                  }}
                  showLogic={idx > 0}
                />
              ))}
              <button className="add-filter-btn" onClick={addNewFilter}>
                <Plus size={13} /> Add filter
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Footer stats */}
      <div style={{ padding: '10px 16px', borderTop: '1px solid var(--border)', flexShrink: 0 }}>
        {dataset.columns.filter(c => c.missing > 0).slice(0, 3).map(c => (
          <div key={c.name} style={{ fontSize: 11, color: 'var(--text-dim)', marginBottom: 2, display: 'flex', justifyContent: 'space-between' }}>
            <span style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', maxWidth: 160 }}>{c.name}</span>
            <span style={{ color: 'var(--accent2)', flexShrink: 0, marginLeft: 6 }}>{c.missing} missing</span>
          </div>
        ))}
        <div style={{ fontSize: 11, color: 'var(--text-dim)', marginTop: 6, display: 'flex', justifyContent: 'space-between' }}>
          <span>{dataset.totalRows.toLocaleString()} rows</span>
          <span>{dataset.columns.length} cols</span>
        </div>
      </div>
    </aside>
  )
}

interface FilterRowProps {
  clause: FilterClause
  columns: { name: string; type: ColumnType }[]
  ops: { op: FilterOperator; label: string }[]
  valueOptions: string[]
  onFocusColumn: () => void
  onUpdate: (patch: Partial<FilterClause>) => void
  onRemove: () => void
  showLogic: boolean
}

function FilterRow({ clause, columns, ops, valueOptions, onFocusColumn, onUpdate, onRemove, showLogic }: FilterRowProps) {
  const noValue = clause.operator === 'isnull' || clause.operator === 'notnull'
  const isCat = columns.find(c => c.name === clause.column)?.type === 'category'

  return (
    <div className="filter-clause">
      {showLogic && (
        <button
          className="logic-toggle"
          onClick={() => onUpdate({ logic: clause.logic === 'OR' ? 'AND' : 'OR' })}
          title="Toggle AND/OR"
        >
          {clause.logic === 'OR' ? 'OR' : 'AND'}
        </button>
      )}
      <select
        className="filter-select"
        value={clause.column}
        onChange={e => { onUpdate({ column: e.target.value, operator: 'eq', value: '' }); }}
        style={{ gridColumn: '1' }}
      >
        {columns.map(c => (
          <option key={c.name} value={c.name}>{c.name}</option>
        ))}
      </select>

      <select
        className="filter-select"
        value={clause.operator}
        onChange={e => onUpdate({ operator: e.target.value as FilterOperator })}
        style={{ gridColumn: '2' }}
      >
        {ops.map(o => (
          <option key={o.op} value={o.op}>{o.label}</option>
        ))}
      </select>

      {noValue ? (
        <div style={{ gridColumn: '3' }} />
      ) : isCat && valueOptions.length > 0 ? (
        <select
          className="filter-select"
          value={clause.value}
          onChange={e => onUpdate({ value: e.target.value })}
          onFocus={onFocusColumn}
          style={{ gridColumn: '3' }}
        >
          <option value="">— any —</option>
          {valueOptions.map(v => <option key={v} value={v}>{v}</option>)}
        </select>
      ) : (
        <input
          className="filter-input"
          placeholder={clause.operator === 'in' ? 'a, b, c' : 'value…'}
          value={clause.value}
          onChange={e => onUpdate({ value: e.target.value })}
          onFocus={onFocusColumn}
          style={{ gridColumn: '3' }}
          title={clause.operator === 'in' ? 'Separate multiple values with commas' : undefined}
        />
      )}

      <button className="filter-remove" onClick={onRemove} title="Remove filter" style={{ gridColumn: '4' }}>
        <X size={12} />
      </button>
    </div>
  )
}
