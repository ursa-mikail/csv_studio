import { Toaster } from 'react-hot-toast'
import { useStore } from './store/store'
import { Uploader } from './components/Uploader'
import { Workspace } from './components/Workspace'
import './index.css'

export default function App() {
  const dataset = useStore((s) => s.dataset)

  return (
    <div className="app-root">
      <Toaster
        position="top-right"
        toastOptions={{
          style: {
            background: 'var(--surface)',
            color: 'var(--text)',
            border: '1px solid var(--border)',
            borderRadius: '8px',
            fontFamily: 'var(--font-mono)',
            fontSize: '13px',
          },
        }}
      />
      {!dataset ? <Uploader /> : <Workspace />}
    </div>
  )
}
