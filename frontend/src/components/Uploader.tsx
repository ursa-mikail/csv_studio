import { useCallback, useState } from 'react'
import { useDropzone } from 'react-dropzone'
import toast from 'react-hot-toast'
import { Upload, FileText } from 'lucide-react'
import { api } from '../services/api'
import { useStore } from '../store/store'

export function Uploader() {
  const setDataset = useStore((s) => s.setDataset)
  const [loading, setLoading] = useState(false)

  const onDrop = useCallback(async (files: File[]) => {
    const file = files[0]
    if (!file) return
    if (!file.name.endsWith('.csv')) {
      toast.error('Only CSV files are supported')
      return
    }
    setLoading(true)
    try {
      const result = await api.upload(file)
      setDataset(result)
      toast.success(`Loaded ${result.totalRows.toLocaleString()} rows from ${file.name}`)
    } catch (e: unknown) {
      toast.error(e instanceof Error ? e.message : 'Upload failed')
    } finally {
      setLoading(false)
    }
  }, [setDataset])

  const { getRootProps, getInputProps, isDragActive } = useDropzone({
    onDrop,
    accept: { 'text/csv': ['.csv'], 'text/plain': ['.csv'] },
    multiple: false,
    disabled: loading,
  })

  return (
    <div className="uploader-page">
      <div className="uploader-inner">
        <div className="logo">
          <div className="logo-mark">CS</div>
          <div className="logo-name">CSV<span>Studio</span></div>
          <div className="logo-tagline">Instant data intelligence</div>
        </div>

        <div
          {...getRootProps()}
          className={`drop-zone ${isDragActive ? 'drag-active' : ''}`}
        >
          <input {...getInputProps()} />
          {loading ? (
            <div className="spinner" />
          ) : (
            <>
              <Upload className="drop-icon" />
              <div className="drop-text">
                {isDragActive ? 'Release to upload' : 'Drop your CSV here'}
              </div>
              <div className="drop-sub">or click to browse files</div>
              <div className="drop-hint">
                <span className="badge">Auto type detection</span>
                <span className="badge">Real-time filtering</span>
                <span className="badge">Smart charts</span>
              </div>
            </>
          )}
        </div>

        <div style={{ display: 'flex', gap: '8px', alignItems: 'center', color: 'var(--text-dim)', fontSize: '11px' }}>
          <FileText size={12} />
          Supports large files — streaming parser, no size limit
        </div>
      </div>
    </div>
  )
}
