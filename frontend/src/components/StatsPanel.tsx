import { useEffect, useState } from 'react'
import { useStore } from '../store/store'
import { api } from '../services/api'
import type { ColumnStats } from '../types'

function fmt(n?: number, decimals = 1) {
  if (n === undefined || n === null) return '—'
  return n.toLocaleString(undefined, { maximumFractionDigits: decimals })
}

function MiniBar({ pct, color = 'var(--accent)' }: { pct: number; color?: string }) {
  return (
    <div style={{ width: '100%', height: 4, background: 'var(--surface3)', borderRadius: 2, overflow: 'hidden' }}>
      <div style={{ width: `${Math.min(100, pct)}%`, height: '100%', background: color, borderRadius: 2, transition: 'width 0.4s ease' }} />
    </div>
  )
}

function ColCard({ col, totalRows }: { col: ColumnStats; totalRows: number }) {
  const [expanded, setExpanded] = useState(false)
  const missingPct = totalRows > 0 ? (col.missing / totalRows) * 100 : 0
  const fillPct    = 100 - missingPct

  return (
    <div style={{
      background: 'var(--surface)',
      border: '1px solid var(--border)',
      borderRadius: 10,
      overflow: 'hidden',
      cursor: 'pointer',
    }} onClick={() => setExpanded(v => !v)}>
      <div style={{ padding: '12px 14px' }}>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 8 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <span className={`type-dot ${col.type}`} />
            <span style={{ fontFamily: 'var(--font-display)', fontSize: 13, fontWeight: 700, color: 'var(--text)' }}>
              {col.name}
            </span>
          </div>
          <span style={{
            fontSize: 10,
            padding: '2px 7px',
            borderRadius: 10,
            background: 'var(--surface2)',
            border: '1px solid var(--border2)',
            color: 'var(--text-muted)',
            textTransform: 'uppercase',
            letterSpacing: '0.05em',
          }}>{col.type}</span>
        </div>

        {/* Completeness bar */}
        <div style={{ marginBottom: 6 }}>
          <MiniBar pct={fillPct} color={fillPct > 90 ? 'var(--accent)' : fillPct > 70 ? 'var(--accent4)' : 'var(--accent2)'} />
        </div>

        {/* Quick stats row */}
        <div style={{ display: 'flex', gap: 12, fontSize: 11 }}>
          <span style={{ color: 'var(--text-muted)' }}>
            <span style={{ color: 'var(--accent)' }}>{col.unique.toLocaleString()}</span> unique
          </span>
          {col.missing > 0 && (
            <span style={{ color: 'var(--accent2)' }}>{col.missing.toLocaleString()} missing</span>
          )}
          {col.mean !== undefined && (
            <span style={{ color: 'var(--text-muted)' }}>avg <span style={{ color: 'var(--text)' }}>{fmt(col.mean)}</span></span>
          )}
        </div>
      </div>

      {/* Expanded detail */}
      {expanded && (
        <div style={{ borderTop: '1px solid var(--border)', padding: '12px 14px', background: 'var(--surface2)' }}>
          {col.min !== undefined && (
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: 8, marginBottom: 12 }}>
              {[
                { label: 'Min',    val: fmt(col.min) },
                { label: 'Max',    val: fmt(col.max) },
                { label: 'Mean',   val: fmt(col.mean) },
                { label: 'Median', val: fmt(col.median) },
                { label: 'Std Dev',val: fmt(col.stdDev) },
                { label: 'Fill %', val: `${fmt(fillPct)}%` },
              ].map(({ label, val }) => (
                <div key={label} style={{ background: 'var(--surface)', border: '1px solid var(--border)', borderRadius: 6, padding: '7px 10px' }}>
                  <div style={{ fontSize: 10, color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.06em', marginBottom: 2 }}>{label}</div>
                  <div style={{ fontSize: 13, color: 'var(--accent)', fontFamily: 'var(--font-mono)' }}>{val}</div>
                </div>
              ))}
            </div>
          )}

          {col.topValues.length > 0 && (
            <div>
              <div style={{ fontSize: 10, color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.06em', marginBottom: 6 }}>
                Top values
              </div>
              {col.topValues.slice(0, 5).map((kv, i) => {
                const maxCount = col.topValues[0]?.count ?? 1
                const pct = (kv.count / maxCount) * 100
                return (
                  <div key={i} style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 5 }}>
                    <span style={{ fontSize: 11, color: 'var(--text)', minWidth: 0, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', flex: 1 }}>
                      {kv.value}
                    </span>
                    <div style={{ width: 80, flexShrink: 0 }}>
                      <MiniBar pct={pct} />
                    </div>
                    <span style={{ fontSize: 11, color: 'var(--text-muted)', flexShrink: 0, minWidth: 32, textAlign: 'right' }}>
                      {kv.count.toLocaleString()}
                    </span>
                  </div>
                )
              })}
            </div>
          )}
        </div>
      )}
    </div>
  )
}

export function StatsPanel() {
  const dataset  = useStore((s) => s.dataset)
  const overview = useStore((s) => s.overview)
  const setOverview = useStore((s) => s.setOverview)
  const [loading, setLoading] = useState(false)

  useEffect(() => {
    if (!dataset || overview) return
    setLoading(true)
    api.stats(dataset.fileId)
      .then(setOverview)
      .catch(() => {})
      .finally(() => setLoading(false))
  }, [dataset, overview, setOverview])

  if (!dataset) return null

  if (loading) {
    return (
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', flex: 1 }}>
        <div className="spinner" />
      </div>
    )
  }

  if (!overview) return null

  const completeColor = overview.completenessPct > 90
    ? 'var(--accent)'
    : overview.completenessPct > 70 ? 'var(--accent4)' : 'var(--accent2)'

  return (
    <div style={{ flex: 1, overflowY: 'auto', padding: 20 }}>
      {/* Overview cards */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: 10, marginBottom: 20 }}>
        {[
          { label: 'Total rows',    val: overview.totalRows.toLocaleString(),               color: 'var(--accent)' },
          { label: 'Columns',       val: overview.totalCols.toString(),                     color: 'var(--accent3)' },
          { label: 'Completeness',  val: `${overview.completenessPct}%`,                    color: completeColor },
          { label: 'Duplicate rows',val: overview.duplicateRows.toLocaleString(),            color: overview.duplicateRows > 0 ? 'var(--accent2)' : 'var(--accent)' },
        ].map(({ label, val, color }) => (
          <div key={label} style={{
            background: 'var(--surface)',
            border: '1px solid var(--border)',
            borderRadius: 10,
            padding: '14px 16px',
          }}>
            <div style={{ fontSize: 11, color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.08em', marginBottom: 6 }}>{label}</div>
            <div style={{ fontSize: 22, fontFamily: 'var(--font-display)', fontWeight: 800, color }}>{val}</div>
          </div>
        ))}
      </div>

      {/* Column cards */}
      <div style={{ fontSize: 13, color: 'var(--text-muted)', marginBottom: 12 }}>
        Click any column card to see detailed stats
      </div>
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(280px, 1fr))', gap: 10 }}>
        {overview.columns.map(col => (
          <ColCard key={col.name} col={col} totalRows={overview.totalRows} />
        ))}
      </div>
    </div>
  )
}
