import React, { useState, useRef, useEffect } from 'react'
import { X, Download, Trash2, ArrowUpFromLine } from 'lucide-react'

export function Dialog({
  title,
  busy,
  error,
  onClose,
  children,
  onSubmit,
  submitLabel,
  danger = false,
  wide = false,
}) {
  const ref = useRef()
  useEffect(() => {
    const node = ref.current
    node.showModal()
    return () => node.close()
  }, [])
  return (
    <dialog
      aria-labelledby="modalTitle"
      ref={ref}
      className={wide ? 'wide' : ''}
      onCancel={(e) => {
        e.preventDefault()
        if (!busy) onClose()
      }}
    >
      <form
        onSubmit={(event) => {
          event.preventDefault()
          onSubmit()
        }}
      >
        <div className="row modal-header">
          <h2 id="modalTitle">{title}</h2>
          <button
            type="button"
            className="icon"
            aria-label="Close"
            disabled={busy}
            onClick={onClose}
          >
            <X />
          </button>
        </div>
        <div className="body">{children}</div>
        {error && (
          <div className="alert" role="alert">
            {error}
          </div>
        )}
        <footer>
          <button type="button" disabled={busy} onClick={onClose}>
            Cancel
          </button>
          <button className={danger ? 'danger' : 'primary'} disabled={busy}>
            {busy ? 'Working…' : submitLabel}
          </button>
        </footer>
      </form>
    </dialog>
  )
}
export function ImportDialog({ submit, ...props }) {
  const [file, setFile] = useState(null)
  return (
    <Dialog
      {...props}
      title="Import test cases"
      onSubmit={() => submit(file)}
      submitLabel={
        <>
          <ArrowUpFromLine /> Import CSV
        </>
      }
    >
      <p>
        Upload up to 200 rows (1 MB). Use one row per response. Rows with the same question must
        share the same expected answer. Only new questions can be imported.
      </p>
      <a className="inline" href="/sample.csv" download>
        <Download />
        Download sample CSV
      </a>
      <label>
        CSV file
        <input
          type="file"
          accept=".csv,text/csv"
          required
          onChange={(e) => setFile(e.target.files[0])}
        />
      </label>
      <p>
        Leave the three ratings blank for a pending review. EvalForge calculates the overall score.
      </p>
    </Dialog>
  )
}
export function DeleteDialog({ item, remove, ...props }) {
  return (
    <Dialog
      {...props}
      title="Delete test case?"
      danger
      onSubmit={() => remove(item)}
      submitLabel={
        <>
          <Trash2 />
          Delete case
        </>
      }
    >
      <strong>{item.question}</strong>
      <p>This will permanently delete the question and all its responses.</p>
    </Dialog>
  )
}
