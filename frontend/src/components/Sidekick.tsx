import { useEffect, useState } from 'react'
import { useStore } from '../store/store'
import { Zap } from 'lucide-react'

interface Tip {
  id: string
  kind: 'suggest' | 'alert' | 'info'
  label: string
  text: string
}

function generateTips(
  hasFilters: boolean,
  hasSearch: boolean,
  hasCharts: boolean,
  missingCols: string[],
  dateAndNum: boolean,
  catAndNum: boolean,
  hiddenCount: number,
  dupRows: number,
): Tip[] {
  const tips: Tip[] = []

  if (dupRows > 0) {
    tips.push({ id:'dups', kind:'alert', label:'Duplicates', text:`${dupRows.toLocaleString()} duplicate rows detected. Check the Stats tab for details.` })
  }

  if (missingCols.length > 0) {
    tips.push({ id:'missing', kind:'alert', label:'Data Quality', text:`${missingCols.slice(0,2).join(', ')}${missingCols.length > 2 ? ` +${missingCols.length-2} more` : ''} have significant missing values.` })
  }

  if (hiddenCount > 0) {
    tips.push({ id:'hidden', kind:'info', label:'Hidden Columns', text:`${hiddenCount} column${hiddenCount !== 1 ? 's are' : ' is'} hidden. Click the eye icon in the sidebar to restore.` })
  }

  if (!hasFilters && !hasSearch) {
    tips.push({ id:'start', kind:'suggest', label:'Getting Started', text:'Use the sidebar to add filters. Click a column header in the table to sort.' })
  }

  if (dateAndNum && !hasCharts) {
    tips.push({ id:'trend', kind:'suggest', label:'Chart Idea', text:'Date + numeric columns detected — switch to Charts to see a trend over time.' })
  }

  if (catAndNum && !hasCharts) {
    tips.push({ id:'group', kind:'suggest', label:'Chart Idea', text:'Try a bar chart grouping your numeric column by category.' })
  }

  if (hasCharts) {
    tips.push({ id:'export', kind:'info', label:'Export', text:'Click the ↓ button on any chart card to download it as an SVG image.' })
  }

  if (!hasSearch) {
    tips.push({ id:'search', kind:'info', label:'Pro Tip', text:'Press / to focus the search bar. Real-time autocomplete shows matching values as you type.' })
  }

  tips.push({ id:'copy', kind:'info', label:'Pro Tip', text:'Click any table cell to copy its value to clipboard.' })

  return tips.slice(0, 6)
}

export function Sidekick() {
  const dataset       = useStore((s) => s.dataset)
  const filters       = useStore((s) => s.filters)
  const globalSearch  = useStore((s) => s.globalSearch)
  const charts        = useStore((s) => s.charts)
  const hiddenColumns = useStore((s) => s.hiddenColumns)
  const overview      = useStore((s) => s.overview)
  const setActiveTab  = useStore((s) => s.setActiveTab)

  const [tips, setTips] = useState<Tip[]>([])

  useEffect(() => {
    if (!dataset) return
    const missingCols = dataset.columns.filter(c => c.missing > dataset.totalRows * 0.05).map(c => c.name)
    const dateAndNum  = dataset.columns.some(c => c.type === 'date') && dataset.columns.some(c => c.type === 'number')
    const catAndNum   = dataset.columns.some(c => c.type === 'category') && dataset.columns.some(c => c.type === 'number')
    setTips(generateTips(
      filters.length > 0, globalSearch.length > 0, charts.length > 0,
      missingCols, dateAndNum, catAndNum,
      hiddenColumns.size, overview?.duplicateRows ?? 0,
    ))
  }, [dataset, filters, globalSearch, charts, hiddenColumns, overview])

  const kindClass = (k: Tip['kind']) =>
    k === 'alert' ? 'sidekick-tip alert-tip' : k === 'info' ? 'sidekick-tip info-tip' : 'sidekick-tip'

  const handleTipClick = (tip: Tip) => {
    if (tip.id === 'dups' || tip.id === 'missing') setActiveTab('stats')
    if (tip.id === 'trend' || tip.id === 'group')  setActiveTab('chart')
  }

  return (
    <aside className="sidekick">
      <div className="sidekick-header">
        <div className="sidekick-pulse" />
        <Zap size={12} />
        Sidekick
      </div>
      <div className="sidekick-scroll">
        {tips.map(tip => (
          <div key={tip.id} className={kindClass(tip.kind)} onClick={() => handleTipClick(tip)}>
            <div className="tip-label">{tip.label}</div>
            <div className="tip-text">{tip.text}</div>
          </div>
        ))}

        {dataset && (
          <div style={{ marginTop:16, padding:'12px', background:'var(--surface2)', borderRadius:8, border:'1px solid var(--border)' }}>
            <div style={{ fontSize:10, color:'var(--text-muted)', textTransform:'uppercase', letterSpacing:'0.08em', marginBottom:8 }}>
              Schema
            </div>
            {dataset.columns.map(c => (
              <div key={c.name} style={{ display:'flex', justifyContent:'space-between', marginBottom:4, fontSize:11 }}>
                <span style={{ color:'var(--text)', overflow:'hidden', textOverflow:'ellipsis', maxWidth:130, whiteSpace:'nowrap' }}>{c.name}</span>
                <span style={{ color:'var(--text-muted)', flexShrink:0, marginLeft:6 }}>{c.type}</span>
              </div>
            ))}
          </div>
        )}
      </div>
    </aside>
  )
}
