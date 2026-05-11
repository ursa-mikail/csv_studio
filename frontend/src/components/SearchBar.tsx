import { useRef, useEffect, useCallback, useState } from 'react'
import { Search, X, Hash, Calendar, Tag, Type } from 'lucide-react'
import { useStore } from '../store/store'
import { useRealtimeSearch } from '../hooks/useRealtimeSearch'
import type { SearchSuggestion, ColumnType } from '../types'

function SuggestionIcon({ type, colType }: { type: string; colType?: ColumnType }) {
  if (type === 'column') {
    switch (colType) {
      case 'number':   return <Hash size={12} />
      case 'date':     return <Calendar size={12} />
      case 'category': return <Tag size={12} />
      default:         return <Type size={12} />
    }
  }
  return <span style={{ fontSize: 11 }}>◈</span>
}

export function SearchBar({ fileId }: { fileId: string }) {
  const globalSearch = useStore((s) => s.globalSearch)
  const setGlobalSearch = useStore((s) => s.setGlobalSearch)
  const suggestions = useStore((s) => s.suggestions)
  const setSuggestions = useStore((s) => s.setSuggestions)
  const showSuggestions = useStore((s) => s.showSuggestions)
  const setShowSuggestions = useStore((s) => s.setShowSuggestions)
  const dataset = useStore((s) => s.dataset)

  const [activeIdx, setActiveIdx] = useState(-1)
  const inputRef = useRef<HTMLInputElement>(null)
  const debounceRef = useRef<ReturnType<typeof setTimeout>>()

  const { search } = useRealtimeSearch(fileId)

  const handleChange = useCallback((q: string) => {
    setGlobalSearch(q)
    setActiveIdx(-1)
    clearTimeout(debounceRef.current)
    if (q.trim().length < 1) {
      setSuggestions([])
      setShowSuggestions(false)
      return
    }
    debounceRef.current = setTimeout(() => {
      search(q)
      setShowSuggestions(true)
    }, 80)
  }, [search, setGlobalSearch, setSuggestions, setShowSuggestions])

  const applySuggestion = useCallback((s: SearchSuggestion) => {
    if (s.type === 'column') {
      setGlobalSearch(s.value)
    } else {
      setGlobalSearch(s.value)
    }
    setShowSuggestions(false)
    setSuggestions([])
  }, [setGlobalSearch, setShowSuggestions, setSuggestions])

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (!showSuggestions || suggestions.length === 0) return
    if (e.key === 'ArrowDown') { e.preventDefault(); setActiveIdx(i => Math.min(i + 1, suggestions.length - 1)) }
    if (e.key === 'ArrowUp')   { e.preventDefault(); setActiveIdx(i => Math.max(i - 1, -1)) }
    if (e.key === 'Enter' && activeIdx >= 0) { applySuggestion(suggestions[activeIdx]); setShowSuggestions(false) }
    if (e.key === 'Escape') { setShowSuggestions(false) }
  }

  // Keyboard shortcut: /
  useEffect(() => {
    const handler = (e: KeyboardEvent) => {
      if (e.key === '/' && document.activeElement !== inputRef.current) {
        e.preventDefault()
        inputRef.current?.focus()
      }
    }
    window.addEventListener('keydown', handler)
    return () => window.removeEventListener('keydown', handler)
  }, [])

  const getColType = (colName: string): ColumnType | undefined =>
    dataset?.columns.find(c => c.name === colName)?.type

  return (
    <div className="search-wrapper">
      <div className="search-input-wrap">
        <Search size={14} />
        <input
          ref={inputRef}
          className="search-input"
          placeholder="Search across all data..."
          value={globalSearch}
          onChange={e => handleChange(e.target.value)}
          onKeyDown={handleKeyDown}
          onFocus={() => { if (suggestions.length > 0) setShowSuggestions(true) }}
          onBlur={() => setTimeout(() => setShowSuggestions(false), 150)}
          autoComplete="off"
          spellCheck={false}
        />
        {globalSearch ? (
          <button className="icon-btn" onClick={() => { setGlobalSearch(''); setSuggestions([]); setShowSuggestions(false) }}>
            <X size={13} />
          </button>
        ) : (
          <span className="search-kbd">/</span>
        )}
      </div>

      {showSuggestions && suggestions.length > 0 && (
        <div className="suggestions-drop">
          {suggestions.map((s, i) => (
            <div
              key={`${s.column}:${s.value}:${i}`}
              className={`suggestion-item ${i === activeIdx ? 'active' : ''}`}
              onMouseDown={() => applySuggestion(s)}
            >
              <div className={`suggestion-icon ${s.type}`}>
                <SuggestionIcon type={s.type} colType={getColType(s.column)} />
              </div>
              <div style={{ flex: 1, minWidth: 0 }}>
                {s.type === 'value' && (
                  <div className="suggestion-col">{s.column}</div>
                )}
                <div className="suggestion-val">{s.value}</div>
              </div>
              {s.count > 0 && (
                <div className="suggestion-count">{s.count.toLocaleString()}</div>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  )
}
