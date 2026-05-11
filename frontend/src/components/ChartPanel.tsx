import { useState, useEffect, useCallback, useRef } from 'react'
import {
  BarChart, Bar, LineChart, Line, AreaChart, Area,
  PieChart, Pie, Cell, ScatterChart, Scatter,
  XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Legend
} from 'recharts'
import { Plus, Trash2, RefreshCw, Download } from 'lucide-react'
import { useStore } from '../store/store'
import { api } from '../services/api'
import type { ChartConfig, ChartType, ChartDataPoint, ChartRecommendation } from '../types'
import toast from 'react-hot-toast'

const COLORS = ['#4fffb0','#6b8fff','#ff6b6b','#ffd93d','#ff9f43','#a29bfe','#fd79a8','#00cec9','#55efc4','#fdcb6e']

function renderChart(type: ChartType, data: ChartDataPoint[], color = '#4fffb0') {
  const formatted = data.map(d => ({ name: String(d.label).length > 18 ? String(d.label).slice(0,16)+'…' : d.label, value: Number(d.value) || 0 }))
  const tooltipStyle = { background:'var(--surface2)', border:'1px solid var(--border2)', borderRadius:8, fontFamily:'var(--font-mono)', fontSize:12 }
  const axisStyle = { fill:'var(--text-muted)', fontSize:11 }

  switch (type) {
    case 'bar': return (
      <BarChart data={formatted} margin={{ top:4, right:8, left:0, bottom:40 }}>
        <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" />
        <XAxis dataKey="name" tick={{ ...axisStyle }} stroke="var(--border)" angle={-30} textAnchor="end" interval={0} />
        <YAxis tick={{ ...axisStyle }} stroke="var(--border)" />
        <Tooltip contentStyle={tooltipStyle} />
        <Bar dataKey="value" fill={color} radius={[4,4,0,0]} />
      </BarChart>
    )
    case 'line': return (
      <LineChart data={formatted} margin={{ top:4, right:8, left:0, bottom:40 }}>
        <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" />
        <XAxis dataKey="name" tick={{ ...axisStyle }} stroke="var(--border)" angle={-30} textAnchor="end" interval={0} />
        <YAxis tick={{ ...axisStyle }} stroke="var(--border)" />
        <Tooltip contentStyle={tooltipStyle} />
        <Line type="monotone" dataKey="value" stroke={color} strokeWidth={2} dot={{ fill:color, r:3 }} />
      </LineChart>
    )
    case 'area': return (
      <AreaChart data={formatted} margin={{ top:4, right:8, left:0, bottom:40 }}>
        <defs>
          <linearGradient id="agrad" x1="0" y1="0" x2="0" y2="1">
            <stop offset="5%" stopColor={color} stopOpacity={0.3} />
            <stop offset="95%" stopColor={color} stopOpacity={0} />
          </linearGradient>
        </defs>
        <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" />
        <XAxis dataKey="name" tick={{ ...axisStyle }} stroke="var(--border)" angle={-30} textAnchor="end" interval={0} />
        <YAxis tick={{ ...axisStyle }} stroke="var(--border)" />
        <Tooltip contentStyle={tooltipStyle} />
        <Area type="monotone" dataKey="value" stroke={color} fill="url(#agrad)" strokeWidth={2} />
      </AreaChart>
    )
    case 'pie': return (
      <PieChart>
        <Pie data={formatted} dataKey="value" nameKey="name" cx="50%" cy="48%" outerRadius={100}
          label={({ name, percent }) => percent > 0.04 ? `${name} ${(percent*100).toFixed(0)}%` : ''}
          labelLine={false}>
          {formatted.map((_, i) => <Cell key={i} fill={COLORS[i % COLORS.length]} />)}
        </Pie>
        <Tooltip contentStyle={tooltipStyle} />
        <Legend wrapperStyle={{ fontFamily:'var(--font-mono)', fontSize:11, color:'var(--text-muted)' }} />
      </PieChart>
    )
    case 'scatter': return (
      <ScatterChart margin={{ top:4, right:8, left:0, bottom:8 }}>
        <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" />
        <XAxis dataKey="name" type="category" tick={{ ...axisStyle }} />
        <YAxis dataKey="value" tick={{ ...axisStyle }} />
        <Tooltip contentStyle={tooltipStyle} />
        <Scatter data={formatted} fill={color} />
      </ScatterChart>
    )
    default: return null
  }
}

export function ChartPanel() {
  const dataset     = useStore((s) => s.dataset)
  const charts      = useStore((s) => s.charts)
  const addChart    = useStore((s) => s.addChart)
  const removeChart = useStore((s) => s.removeChart)
  const updateChart = useStore((s) => s.updateChart)
  const filters     = useStore((s) => s.filters)

  const [recs, setRecs]         = useState<ChartRecommendation[]>([])
  const [chartData, setChartData] = useState<Record<string, ChartDataPoint[]>>({})

  useEffect(() => {
    if (!dataset) return
    api.recommend(dataset.fileId).then(setRecs).catch(() => {})
  }, [dataset])

  const loadChartData = useCallback(async (chart: ChartConfig) => {
    if (!dataset) return
    try {
      let data = await api.chart({
        fileId: dataset.fileId,
        xColumn: chart.xColumn,
        yColumn: chart.yColumn,
        groupBy: chart.groupBy,
        aggregation: chart.aggregation,
        filters: filters.map(({ id: _id, ...f }) => f),
        limit: chart.topN ?? 50,
      })
      let pts = data.data
      if (chart.sortResult && chart.sortResult !== 'none') {
        pts = [...pts].sort((a, b) => {
          const va = Number(a.value) || 0, vb = Number(b.value) || 0
          return chart.sortResult === 'asc' ? va - vb : vb - va
        })
      }
      if (chart.topN) pts = pts.slice(0, chart.topN)
      setChartData(prev => ({ ...prev, [chart.id]: pts }))
    } catch (e: unknown) {
      toast.error(e instanceof Error ? e.message : 'Chart failed')
    }
  }, [dataset, filters])

  const addFromRec = (rec: ChartRecommendation) => {
    const id = Math.random().toString(36).slice(2)
    const chart: ChartConfig = {
      id, type: rec.type as ChartType,
      xColumn: rec.xColumn, yColumn: rec.yColumn,
      aggregation: rec.aggregation, label: rec.label,
      color: COLORS[charts.length % COLORS.length],
      topN: 20, sortResult: 'desc',
    }
    addChart(chart)
    loadChartData(chart)
  }

  const addBlankChart = () => {
    if (!dataset) return
    const id = Math.random().toString(36).slice(2)
    const first = dataset.columns[0]
    const numCol = dataset.columns.find(c => c.type === 'number')
    const chart: ChartConfig = {
      id, type: 'bar',
      xColumn: first?.name ?? '', yColumn: numCol?.name ?? first?.name ?? '',
      aggregation: 'count', label: 'New Chart',
      color: COLORS[charts.length % COLORS.length],
      topN: 20, sortResult: 'desc',
    }
    addChart(chart)
  }

  if (!dataset) return null

  return (
    <div className="chart-panel">
      {/* Recommendations */}
      {recs.length > 0 && (
        <div className="chart-card">
          <div className="chart-card-header">
            <span className="chart-card-title">✨ Smart recommendations</span>
            <span style={{ fontSize: 11, color: 'var(--text-muted)' }}>based on your column types</span>
          </div>
          <div className="chart-card-body">
            <div className="rec-grid">
              {recs.map((r, i) => (
                <div key={i} className="rec-card" onClick={() => addFromRec(r)}>
                  <div className="rec-icon">{r.icon}</div>
                  <div className="rec-label">{r.label}</div>
                  <div className="rec-meta">{r.type} · {r.aggregation}</div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      <button className="add-filter-btn" onClick={addBlankChart} style={{ width:'100%', padding:'12px' }}>
        <Plus size={14} /> Add custom chart
      </button>

      {charts.map(chart => (
        <ChartCard
          key={chart.id}
          chart={chart}
          columns={dataset.columns}
          data={chartData[chart.id] ?? []}
          onUpdate={(patch) => updateChart(chart.id, patch)}
          onRemove={() => removeChart(chart.id)}
          onRefresh={() => loadChartData(chart)}
        />
      ))}

      {charts.length === 0 && (
        <div className="empty-state">
          <div className="empty-icon">📊</div>
          <div className="empty-title">No charts yet</div>
          <div className="empty-sub">Click a recommendation or add a custom chart above</div>
        </div>
      )}
    </div>
  )
}

interface ChartCardProps {
  chart: ChartConfig
  columns: { name: string; type: string }[]
  data: ChartDataPoint[]
  onUpdate: (p: Partial<ChartConfig>) => void
  onRemove: () => void
  onRefresh: () => void
}

function ChartCard({ chart, columns, data, onUpdate, onRemove, onRefresh }: ChartCardProps) {
  const [editingTitle, setEditingTitle] = useState(false)
  const [titleDraft, setTitleDraft]     = useState(chart.label)
  const chartRef = useRef<HTMLDivElement>(null)

  const commitTitle = () => {
    onUpdate({ label: titleDraft.trim() || chart.label })
    setEditingTitle(false)
  }

  const exportPNG = () => {
    // Use html2canvas-lite approach: copy SVG from recharts
    const svg = chartRef.current?.querySelector('svg')
    if (!svg) { toast.error('No chart to export'); return }
    const data = new XMLSerializer().serializeToString(svg)
    const blob = new Blob([data], { type: 'image/svg+xml' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = `${chart.label}.svg`
    a.click()
    URL.revokeObjectURL(url)
    toast.success('Chart exported as SVG')
  }

  return (
    <div className="chart-card">
      <div className="chart-card-header">
        {editingTitle ? (
          <input
            className="filter-input"
            value={titleDraft}
            onChange={e => setTitleDraft(e.target.value)}
            onBlur={commitTitle}
            onKeyDown={e => { if (e.key === 'Enter') commitTitle(); if (e.key === 'Escape') setEditingTitle(false) }}
            autoFocus
            style={{ flex: 1, fontSize: 14, fontFamily: 'var(--font-display)', fontWeight: 700 }}
          />
        ) : (
          <span className="chart-card-title" onDoubleClick={() => setEditingTitle(true)} title="Double-click to rename">
            {chart.label}
          </span>
        )}
        <div style={{ display:'flex', gap:4, alignItems:'center' }}>
          {/* Color picker */}
          <input
            type="color"
            value={chart.color ?? '#4fffb0'}
            onChange={e => onUpdate({ color: e.target.value })}
            title="Chart color"
            style={{ width:24, height:24, border:'1px solid var(--border2)', borderRadius:4, cursor:'pointer', background:'none', padding:1 }}
          />
          <button className="icon-btn" title="Export SVG" onClick={exportPNG}><Download size={13} /></button>
          <button className="icon-btn" title="Refresh" onClick={onRefresh}><RefreshCw size={13} /></button>
          <button className="icon-btn" title="Remove" onClick={onRemove}><Trash2 size={13} /></button>
        </div>
      </div>

      <div className="chart-card-body">
        {/* Chart type */}
        <div className="chart-type-toggle" style={{ marginBottom: 12 }}>
          {(['bar','line','area','pie','scatter'] as ChartType[]).map(t => (
            <button key={t} className={`chart-type-btn ${chart.type === t ? 'active' : ''}`}
              onClick={() => onUpdate({ type: t })}>
              {t}
            </button>
          ))}
        </div>

        {/* Controls grid */}
        <div className="chart-controls">
          <div>
            <div className="ctrl-label">X Axis</div>
            <select className="ctrl-select" value={chart.xColumn} onChange={e => onUpdate({ xColumn: e.target.value })}>
              {columns.map(c => <option key={c.name} value={c.name}>{c.name}</option>)}
            </select>
          </div>
          <div>
            <div className="ctrl-label">Y Axis</div>
            <select className="ctrl-select" value={chart.yColumn} onChange={e => onUpdate({ yColumn: e.target.value })}>
              {columns.map(c => <option key={c.name} value={c.name}>{c.name}</option>)}
            </select>
          </div>
          <div>
            <div className="ctrl-label">Aggregate</div>
            <select className="ctrl-select" value={chart.aggregation}
              onChange={e => onUpdate({ aggregation: e.target.value as ChartConfig['aggregation'] })}>
              {['sum','avg','count','min','max'].map(a => <option key={a} value={a}>{a}</option>)}
            </select>
          </div>
          <div>
            <div className="ctrl-label">Sort result</div>
            <select className="ctrl-select" value={chart.sortResult ?? 'desc'}
              onChange={e => onUpdate({ sortResult: e.target.value as 'asc'|'desc'|'none' })}>
              <option value="desc">Desc ↓</option>
              <option value="asc">Asc ↑</option>
              <option value="none">Original</option>
            </select>
          </div>
          <div>
            <div className="ctrl-label">Top N</div>
            <select className="ctrl-select" value={chart.topN ?? 20}
              onChange={e => onUpdate({ topN: Number(e.target.value) })}>
              {[5,10,20,50,100].map(n => <option key={n} value={n}>Top {n}</option>)}
            </select>
          </div>
          <div style={{ display:'flex', alignItems:'flex-end' }}>
            <button className="run-chart-btn" onClick={onRefresh} style={{ width:'100%' }}>
              <RefreshCw size={12} /> Run
            </button>
          </div>
        </div>

        {/* Chart render */}
        <div ref={chartRef}>
          {data.length > 0 ? (
            <ResponsiveContainer width="100%" height={300}>
              {renderChart(chart.type, data, chart.color) ?? <div />}
            </ResponsiveContainer>
          ) : (
            <div className="empty-state" style={{ padding:32 }}>
              <div className="empty-sub">Click Run to generate chart</div>
            </div>
          )}
        </div>

        {data.length > 0 && (
          <div style={{ marginTop:8, fontSize:11, color:'var(--text-dim)', textAlign:'right' }}>
            {data.length} data points · double-click title to rename
          </div>
        )}
      </div>
    </div>
  )
}
