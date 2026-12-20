import React, { useState, useEffect } from 'react'
import { createRoot } from 'react-dom/client'
import {
  Layers,
  Columns2,
  LayoutDashboard,
  Library,
  ArrowUpFromLine,
  Download,
  Plus,
  X,
  Check,
  CircleAlert,
} from 'lucide-react'
import { request } from './lib/api'
import Overview from './components/Overview'
import CaseList from './components/CaseList'
import Editor from './components/Editor'
import Compare from './components/Compare'
import { ImportDialog, DeleteDialog } from './components/Dialogs'
import './style.css'

const pages = {
  overview: ['Overview', LayoutDashboard],
  cases: ['Test cases', Library],
  compare: ['Compare', Columns2],
}
const page = () =>
  Object.hasOwn(pages, location.hash.slice(1)) ? location.hash.slice(1) : 'overview'
function App() {
  const [view, setView] = useState(page)
  const [data, setData] = useState(null)
  const [loadError, setLoadError] = useState('')
  const [modal, setModal] = useState(null)
  const [selected, setSelected] = useState('')
  const [notice, setNotice] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  async function load() {
    setLoadError('')
    try {
      setData(await request())
    } catch (e) {
      setLoadError(e.message)
    }
  }
  useEffect(() => {
    load()
    const navigate = () => {
      setView(page())
      setModal(null)
    }
    window.addEventListener('hashchange', navigate)
    return () => window.removeEventListener('hashchange', navigate)
  }, [])
  useEffect(() => {
    if (!notice) return
    const timer = setTimeout(() => setNotice(''), 3500)
    return () => clearTimeout(timer)
  }, [notice])
  function open(type, item) {
    setError('')
    setModal({ type, item })
  }
  function compare(item) {
    setSelected(item.id)
    location.hash = 'compare'
  }
  async function submit(action) {
    if (busy) return
    setBusy(true)
    setError('')
    try {
      const { items, removeId, message, focus } = await action()
      setData((prev) => ({
        ...prev,
        cases: [...items, ...prev.cases.filter((c) => c.id !== removeId)],
      }))
      if (focus) setSelected(focus)
      setNotice(message)
      setModal(null)
    } catch (e) {
      setError(e.message)
    } finally {
      setBusy(false)
    }
  }
  function save(draft) {
    return submit(async () => {
      const updated = await request(
        draft.id ? '/' + draft.id : '',
        draft.id ? 'PUT' : 'POST',
        draft,
      )
      return {
        items: [updated],
        removeId: draft.id,
        message: draft.id ? 'Changes saved' : 'Test case created',
        focus: updated.id,
      }
    })
  }
  function remove(item) {
    return submit(async () => {
      await request('/' + item.id, 'DELETE', { version: item.version })
      return { items: [], removeId: item.id, message: 'Test case deleted' }
    })
  }
  function importData(file) {
    return submit(async () => {
      const csv = file ? await file.text() : await fetch('/sample.csv').then((res) => res.text())
      const items = await request('/import', 'POST', csv)
      return {
        items,
        message: items.length + ' test case' + (items.length === 1 ? '' : 's') + ' imported',
      }
    })
  }
  const actions = {
    edit: (item) => open('edit', item),
    compare,
    remove: (item) => open('delete', item),
    sample: () => importData(null),
    busy,
  }
  const dialog = { onClose: () => setModal(null), busy, error }
  const items = data?.cases || []
  return (
    <>
      <header className="top">
        <div className="wrap top-inner">
          <a className="brand" href="#overview">
            <span className="mark">
              <Layers size={21} strokeWidth={2.3} />
            </span>
            EvalForge
          </a>
          <nav>
            {Object.entries(pages).map(([id, [label, Icon]]) => (
              <a key={id} aria-current={id === view ? 'page' : undefined} href={'#' + id}>
                <Icon />
                {label}
              </a>
            ))}
          </nav>
          <div className="tools">
            <button className="plain" onClick={() => open('import')} disabled={!data || busy}>
              <ArrowUpFromLine />
              Import CSV
            </button>
            {items.length > 0 && (
              <a className="btn" href="/api/cases/export" download>
                <Download />
                Export CSV
              </a>
            )}
          </div>
        </div>
      </header>
      <main className="wrap">
        <div className="page-heading">
          <h1>{view === 'compare' ? 'Compare responses' : pages[view][0]}</h1>
          <button className="primary" onClick={() => open('edit')} disabled={!data || busy}>
            <Plus />
            New test case
          </button>
        </div>
        {loadError ? (
          <div className="alert" role="alert">
            <CircleAlert />
            {loadError}
            <button onClick={load}>Retry</button>
          </div>
        ) : !data ? (
          <p role="status">Loading cases…</p>
        ) : (
          <>
            {!modal && error && (
              <p role="alert" className="alert">
                {error}
              </p>
            )}
            {view === 'overview' && (
              <Overview items={items} failures={data.failures} {...actions} />
            )}
            {view === 'cases' && <CaseList items={items} {...actions} />}
            {view === 'compare' && (
              <Compare
                items={items}
                selected={selected}
                select={setSelected}
                weights={data.weights}
                {...actions}
              />
            )}
          </>
        )}
      </main>
      {modal?.type === 'edit' && (
        <Editor
          {...dialog}
          item={modal.item}
          weights={data.weights}
          failures={data.failures}
          save={save}
        />
      )}
      {modal?.type === 'import' && <ImportDialog {...dialog} submit={importData} />}
      {modal?.type === 'delete' && <DeleteDialog {...dialog} item={modal.item} remove={remove} />}
      {notice && (
        <div role="status" className="toast">
          <Check />
          {notice}
          <button className="icon" aria-label="Dismiss" onClick={() => setNotice('')}>
            <X />
          </button>
        </div>
      )}
    </>
  )
}
createRoot(document.getElementById('root')).render(<App />)
