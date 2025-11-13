import React, { useEffect, useMemo, useRef, useState } from 'react'

const nowMs = () => Date.now()

function formatDue(ms) {
  if (!ms) return ''
  try { return new Date(ms).toLocaleString() } catch { return '' }
}

export default function App() {
  const [tasks, setTasks] = useState([])
  const [text, setText] = useState('')
  const [due, setDue] = useState('')
  const [priority, setPriority] = useState('normal')
  const [filter, setFilter] = useState('all')
  const [q, setQ] = useState('')
  const [searchOpen, setSearchOpen] = useState(false)
  const [theme, setTheme] = useState('light') // 'light' | 'dark'
  const inputRef = useRef(null)
  const searchRef = useRef(null)

  // load tasks
  useEffect(() => {
    chrome.storage.local.get(['tasks', 'theme'], (res) => {
      const arr = Array.isArray(res.tasks) ? res.tasks : []
      setTasks(arr)
      const savedTheme = (res.theme === 'dark' || res.theme === 'light') ? res.theme : 'light'
      setTheme(savedTheme)
    })
  }, [])

  // listen for changes
  useEffect(() => {
    const listener = (changes) => {
      if (changes.tasks) {
        const arr = Array.isArray(changes.tasks.newValue) ? changes.tasks.newValue : []
        setTasks(arr)
      }
    }
    chrome.storage.onChanged.addListener(listener)
    return () => chrome.storage.onChanged.removeListener(listener)
  }, [])

  const remaining = useMemo(() => tasks.filter(t => !t.completed).length, [tasks])

  const filtered = useMemo(() => {
    const query = q.trim().toLowerCase()
    return tasks.filter(t => {
      if (filter === 'active' && t.completed) return false
      if (filter === 'completed' && !t.completed) return false
      if (query && !t.text.toLowerCase().includes(query)) return false
      return true
    })
  }, [tasks, filter, q])

  function save(next) {
    chrome.storage.local.set({ tasks: next })
  }

  // apply theme to <html> element and persist
  useEffect(() => {
    const html = document.documentElement
    if (theme === 'dark') html.classList.add('dark')
    else html.classList.remove('dark')
    chrome.storage.local.set({ theme })
  }, [theme])

  function addTask() {
    const trimmed = text.trim()
    if (!trimmed) return
    const id = 't_' + nowMs() + '_' + Math.floor(Math.random()*10000)
    const dueMs = due ? new Date(due).getTime() : null
    const task = { id, text: trimmed, completed: false, created: nowMs(), due: dueMs, priority }
    const next = [task, ...tasks]
    setTasks(next); save(next)
    if (dueMs && dueMs > nowMs()) chrome.alarms.create('todo_' + id, { when: dueMs })
    setText(''); setDue(''); setPriority('normal'); inputRef.current?.focus()
  }

  function toggleTask(id, completed) {
    const next = tasks.map(t => t.id === id ? { ...t, completed } : t)
    setTasks(next); save(next)
    if (completed) chrome.alarms.clear('todo_' + id)
  }

  function removeTask(id) {
    chrome.alarms.clear('todo_' + id)
    const next = tasks.filter(t => t.id !== id)
    setTasks(next); save(next)
  }

  function inlineEdit(id, value) {
    const v = value.trim()
    let next
    if (!v) next = tasks.filter(t => t.id !== id)
    else next = tasks.map(t => t.id === id ? { ...t, text: v } : t)
    setTasks(next); save(next)
  }

  function clearCompleted() {
    const next = tasks.filter(t => !t.completed)
    setTasks(next); save(next)
  }

  function clearAll() {
    if (!confirm('Clear all tasks?')) return
    tasks.forEach(t => chrome.alarms.clear('todo_' + t.id))
    setTasks([]); save([])
  }

  function exportJson() {
    const blob = new Blob([JSON.stringify(tasks, null, 2)], { type: 'application/json' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url; a.download = 'tasks.json'; a.click(); URL.revokeObjectURL(url)
  }

  function importJson(file) {
    const reader = new FileReader()
    reader.onload = () => {
      try {
        const arr = JSON.parse(reader.result)
        if (!Array.isArray(arr)) throw new Error('JSON must be an array')
        const norm = arr.map(t => ({
          id: t.id || ('t_' + nowMs() + '_' + Math.floor(Math.random()*10000)),
          text: t.text || '',
          completed: !!t.completed,
          created: t.created || nowMs(),
          due: t.due || null,
          priority: t.priority || 'normal'
        }))
        setTasks(norm); save(norm)
      } catch (e) { alert('Failed to import: ' + e.message) }
    }
    reader.readAsText(file)
  }

  function SearchControl() {
    return (
      <div className="flex items-center gap-2">
        <button
          className="p-2 rounded hover:bg-gray-100 dark:hover:bg-slate-800"
          title="Search"
          onClick={() => { setSearchOpen(v => !v); setTimeout(()=>searchRef.current?.focus(), 100) }}>
          <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" className="w-5 h-5">
            <path strokeLinecap="round" strokeLinejoin="round" d="M21 21l-4.35-4.35m0 0A7.5 7.5 0 104.5 4.5a7.5 7.5 0 0012.15 12.15z" />
          </svg>
        </button>
        <input
          ref={searchRef}
          value={q}
          onChange={e=>setQ(e.target.value)}
          placeholder="Search..."
          className={`search-input border border-gray-300 dark:border-slate-700 rounded px-2 py-1 text-sm ${searchOpen ? 'w-40 opacity-100' : 'w-0 opacity-0 pointer-events-none'} bg-white dark:bg-slate-800`}
        />
      </div>
    )
  }

  function ThemeToggle() {
    const isDark = theme === 'dark'
    return (
      <button
        title={isDark ? 'Switch to light' : 'Switch to dark'}
        onClick={() => setTheme(isDark ? 'light' : 'dark')}
        className="p-2 rounded hover:bg-gray-100 dark:hover:bg-slate-800">
        {isDark ? (
          // Sun icon
          <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="currentColor" className="w-5 h-5">
            <path d="M12 18a6 6 0 100-12 6 6 0 000 12z" />
            <path fillRule="evenodd" d="M12 2.25a.75.75 0 01.75.75v1.5a.75.75 0 01-1.5 0V3a.75.75 0 01.75-.75zm0 15a.75.75 0 01.75.75v1.5a.75.75 0 01-1.5 0V18a.75.75 0 01.75-.75zM4.81 4.81a.75.75 0 011.06 0l1.06 1.06a.75.75 0 11-1.06 1.06L4.81 5.87a.75.75 0 010-1.06zm12.26 12.26a.75.75 0 011.06 0l1.06 1.06a.75.75 0 01-1.06 1.06l-1.06-1.06a.75.75 0 010-1.06zM2.25 12a.75.75 0 01.75-.75h1.5a.75.75 0 010 1.5H3a.75.75 0 01-.75-.75zm15 0a.75.75 0 01.75-.75h1.5a.75.75 0 010 1.5H18a.75.75 0 01-.75-.75zM4.81 19.19a.75.75 0 000 1.06l1.06 1.06a.75.75 0 101.06-1.06L5.87 19.2a.75.75 0 00-1.06 0zm12.26-12.26a.75.75 0 000 1.06l1.06 1.06a.75.75 0 101.06-1.06L18.19 7.93a.75.75 0 00-1.06 0z" clipRule="evenodd" />
          </svg>
        ) : (
          // Moon icon
          <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="currentColor" className="w-5 h-5">
            <path d="M21 12.79A9 9 0 1111.21 3 7 7 0 0021 12.79z" />
          </svg>
        )}
      </button>
    )
  }

  return (
    <div className="w-[360px] p-3 bg-gray-50 text-gray-900 dark:bg-slate-900 dark:text-slate-100">
      <header className="flex items-center justify-between mb-2">
        <h1 className="text-lg font-semibold">To‑Do</h1>
        <div className="flex items-center gap-1">
          <SearchControl />
          <ThemeToggle />
        </div>
      </header>

      <div className="flex flex-wrap gap-2 mb-2">
        <input
          ref={inputRef}
          value={text}
          onChange={e=>setText(e.target.value)}
          className="flex-1 min-w-[160px] border border-gray-300 dark:border-slate-700 rounded px-2 py-2 bg-white dark:bg-slate-800"
          placeholder="Add a new task"
          onKeyDown={e=>{ if(e.key==='Enter'){ e.preventDefault(); addTask() } }}
        />
        <input type="datetime-local" value={due} onChange={e=>setDue(e.target.value)} className="border border-gray-300 dark:border-slate-700 rounded px-2 py-2 bg-white dark:bg-slate-800" />
        <select value={priority} onChange={e=>setPriority(e.target.value)} className="border border-gray-300 dark:border-slate-700 rounded px-2 py-2 bg-white dark:bg-slate-800">
          <option value="normal">Normal</option>
          <option value="high">High</option>
          <option value="low">Low</option>
        </select>
        <button onClick={addTask} className="bg-accent text-white rounded px-3 py-2">Add</button>
      </div>

      <div className="flex items-center justify-between mb-2">
        <div className="space-x-1">
          {['all','active','completed'].map(f => (
            <button key={f}
              onClick={()=>setFilter(f)}
              className={`text-sm px-2 py-1 rounded border ${filter===f ? 'border-accent text-accent' : 'border-gray-200 dark:border-slate-700'}`}>
              {f[0].toUpperCase()+f.slice(1)}
            </button>
          ))}
        </div>
        <div className="space-x-1">
          <button onClick={exportJson} className="text-sm px-2 py-1 rounded border border-gray-200 dark:border-slate-700">Export</button>
          <label className="text-sm px-2 py-1 rounded border border-gray-200 dark:border-slate-700 cursor-pointer">
            Import
            <input type="file" accept="application/json" className="hidden" onChange={e=> e.target.files?.[0] && importJson(e.target.files[0]) } />
          </label>
        </div>
      </div>

      <ul className="max-h-[320px] overflow-auto space-y-2">
        {filtered.map(t => (
          <TaskItem key={t.id} t={t} onToggle={toggleTask} onRemove={removeTask} onEdit={inlineEdit} />
        ))}
      </ul>

      <footer className="flex items-center justify-between mt-2">
        <span className="text-sm text-gray-600">{remaining} remaining</span>
        <div className="space-x-2">
          <button onClick={clearCompleted} className="text-sm px-2 py-1 rounded border border-gray-200 dark:border-slate-700">Clear completed</button>
          <button onClick={clearAll} className="text-sm px-2 py-1 rounded border border-gray-200 dark:border-slate-700">Clear all</button>
        </div>
      </footer>
    </div>
  )
}

function TaskItem({ t, onToggle, onRemove, onEdit }) {
  const [editing, setEditing] = useState(false)
  const [val, setVal] = useState(t.text)
  const inputRef = useRef(null)

  useEffect(() => { if (editing) { inputRef.current?.focus(); inputRef.current?.select() } }, [editing])

  return (
    <li className={`flex items-center gap-2 p-2 bg-white dark:bg-slate-800 rounded border border-gray-200 dark:border-slate-700 ${t.completed ? 'opacity-70' : ''}`}>
      <input type="checkbox" checked={!!t.completed} onChange={e=>onToggle(t.id, e.target.checked)} />
      {editing ? (
        <input ref={inputRef} value={val} onChange={e=>setVal(e.target.value)}
               onBlur={()=>{ setEditing(false); onEdit(t.id, val) }}
               onKeyDown={e=>{ if(e.key==='Enter'){ inputRef.current?.blur() } if(e.key==='Escape'){ setEditing(false) } }}
               className="flex-1 border border-gray-300 dark:border-slate-700 rounded px-2 py-1 bg-white dark:bg-slate-800" />
      ) : (
        <div className="flex-1" onClick={()=>setEditing(true)}>
          <div className="font-medium truncate">{t.text}</div>
          <div className="text-xs text-gray-500 dark:text-slate-400">{(t.priority||'normal')}{t.due ? ' • '+formatDue(t.due) : ''}</div>
        </div>
      )}
      <button title="Delete" className="p-1 text-gray-500 dark:text-slate-400 hover:text-red-600" onClick={()=>onRemove(t.id)}>✕</button>
    </li>
  )
}
