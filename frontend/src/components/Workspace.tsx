import { useState } from 'react'
import { FileText, Upload, HelpCircle, X } from 'lucide-react'
import { useStore } from '../store/store'
import { SearchBar } from './SearchBar'
import { Sidebar } from './Sidebar'
import { DataTable } from './DataTable'
import { ChartPanel } from './ChartPanel'
import { StatsPanel } from './StatsPanel'
import { Sidekick } from './Sidekick'

const SHORTCUTS = [
  { key: '/',         desc: 'Focus search bar' },
  { key: 'Esc',       desc: 'Close suggestions / modals' },
  { key: '↑ ↓',       desc: 'Navigate suggestions' },
  { key: 'Enter',     desc: 'Apply suggestion' },
  { key: 'Click col header', desc: 'Sort column (asc → desc → off)' },
  { key: 'Click cell',       desc: 'Copy cell value to clipboard' },
  { key: 'Double-click chart title', desc: 'Rename chart inline' },
  { key: '?',         desc: 'Open this help modal' },
]

export function Workspace() {
  const dataset      = useStore((s) => s.dataset)
  const clearDataset = useStore((s) => s.clearDataset)
  const activeTab    = useStore((s) => s.activeTab)
  const setActiveTab = useStore((s) => s.setActiveTab)
  const filters      = useStore((s) => s.filters)
  const sort         = useStore((s) => s.sort)

  const [showHelp, setShowHelp] = useState(false)

  if (!dataset) return null

  return (
    <div className="workspace">
      {/* Header */}
      <header className="header">
        <div className="header-logo">CSV<span style={{ color:'var(--text-muted)' }}>Studio</span></div>

        <div className="header-file">
          <FileText size={12} style={{ color:'var(--accent)', flexShrink:0 }} />
          <span className="header-file-name">{dataset.filename}</span>
          <span className="header-file-rows">{dataset.totalRows.toLocaleString()}r</span>
        </div>

        {/* Active filters / sort chips */}
        <div style={{ display:'flex', gap:4, alignItems:'center', flexWrap:'wrap' }}>
          {filters.length > 0 && (
            <span style={{ fontSize:11, padding:'2px 8px', borderRadius:10, background:'rgba(79,255,176,0.1)', border:'1px solid rgba(79,255,176,0.2)', color:'var(--accent)' }}>
              {filters.length} filter{filters.length !== 1 ? 's' : ''}
            </span>
          )}
          {sort.length > 0 && (
            <span style={{ fontSize:11, padding:'2px 8px', borderRadius:10, background:'rgba(107,143,255,0.1)', border:'1px solid rgba(107,143,255,0.2)', color:'var(--accent3)' }}>
              sorted: {sort[0].column} {sort[0].direction === 'asc' ? '↑' : '↓'}
            </span>
          )}
        </div>

        <SearchBar fileId={dataset.fileId} />

        <div className="tab-bar">
          {([
            { id: 'explore', label: '⊞ Explore' },
            { id: 'chart',   label: '📊 Charts' },
            { id: 'stats',   label: '🔬 Stats' },
          ] as const).map(tab => (
            <button
              key={tab.id}
              className={`tab-btn ${activeTab === tab.id ? 'active' : ''}`}
              onClick={() => setActiveTab(tab.id)}
            >
              {tab.label}
            </button>
          ))}
        </div>

        <button className="icon-btn" title="Keyboard shortcuts (?)" onClick={() => setShowHelp(true)} style={{ marginLeft:4 }}>
          <HelpCircle size={16} />
        </button>

        <button className="new-file-btn" onClick={clearDataset} title="Load a new file">
          <Upload size={13} /> New File
        </button>
      </header>

      {/* Main */}
      <div className="main-layout">
        <Sidebar />
        <div className="content-area">
          {activeTab === 'explore' && <DataTable />}
          {activeTab === 'chart'   && <ChartPanel />}
          {activeTab === 'stats'   && <StatsPanel />}
        </div>
        <Sidekick />
      </div>

      {/* Help modal */}
      {showHelp && (
        <div
          style={{ position:'fixed', inset:0, background:'rgba(0,0,0,0.7)', zIndex:500, display:'flex', alignItems:'center', justifyContent:'center' }}
          onClick={() => setShowHelp(false)}
        >
          <div
            style={{ background:'var(--surface)', border:'1px solid var(--border2)', borderRadius:14, padding:28, width:460, maxWidth:'90vw' }}
            onClick={e => e.stopPropagation()}
          >
            <div style={{ display:'flex', alignItems:'center', justifyContent:'space-between', marginBottom:18 }}>
              <span style={{ fontFamily:'var(--font-display)', fontSize:18, fontWeight:800, color:'var(--text)' }}>Keyboard shortcuts</span>
              <button className="icon-btn" onClick={() => setShowHelp(false)}><X size={16} /></button>
            </div>
            {SHORTCUTS.map(s => (
              <div key={s.key} style={{ display:'flex', justifyContent:'space-between', alignItems:'center', padding:'8px 0', borderBottom:'1px solid var(--border)' }}>
                <span style={{ color:'var(--text-muted)', fontSize:13 }}>{s.desc}</span>
                <kbd style={{ fontSize:11, padding:'3px 9px', borderRadius:5, border:'1px solid var(--border2)', background:'var(--surface2)', color:'var(--accent)', fontFamily:'var(--font-mono)', whiteSpace:'nowrap' }}>{s.key}</kbd>
              </div>
            ))}
            <div style={{ marginTop:16, fontSize:12, color:'var(--text-dim)', textAlign:'center' }}>Press ? anytime to reopen</div>
          </div>
        </div>
      )}
    </div>
  )
}
