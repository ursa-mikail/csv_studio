import { useEffect, useRef, useCallback } from 'react'
import { useStore } from '../store/store'

const WS_URL = typeof window !== 'undefined'
  ? `${window.location.protocol === 'https:' ? 'wss' : 'ws'}://${window.location.host}/ws`
  : 'ws://localhost:3000/ws'

export function useRealtimeSearch(fileId: string | null) {
  const wsRef = useRef<WebSocket | null>(null)
  const reconnectTimer = useRef<ReturnType<typeof setTimeout>>()
  const setSuggestions = useStore((s) => s.setSuggestions)

  const connect = useCallback(() => {
    if (!fileId) return
    const ws = new WebSocket(WS_URL)
    wsRef.current = ws

    ws.onmessage = (event) => {
      try {
        const msg = JSON.parse(event.data)
        if (msg.type === 'suggestions' && Array.isArray(msg.suggestions)) {
          setSuggestions(msg.suggestions)
        }
      } catch {}
    }

    ws.onclose = () => {
      reconnectTimer.current = setTimeout(connect, 2000)
    }

    ws.onerror = () => {
      ws.close()
    }
  }, [fileId, setSuggestions])

  useEffect(() => {
    connect()
    return () => {
      clearTimeout(reconnectTimer.current)
      wsRef.current?.close()
    }
  }, [connect])

  const search = useCallback((query: string) => {
    if (!fileId) return
    const ws = wsRef.current
    if (ws && ws.readyState === WebSocket.OPEN) {
      ws.send(JSON.stringify({ type: 'search', fileId, query }))
    }
  }, [fileId])

  return { search }
}
