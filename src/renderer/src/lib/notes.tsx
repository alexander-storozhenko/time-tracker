import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode
} from 'react'
import { NOTE_MAX_TITLE, type Note } from '@shared/types'
import { useStore } from './store'

/** Which of the app's two surfaces fills the window under the title bar. */
export type AppView = 'tracker' | 'notes'

const VIEW_KEY = 'tracker.view'
/** Typing is saved this long after the last keystroke, and on quit regardless. */
const SAVE_DELAY_MS = 500

function readView(): AppView {
  try {
    return window.localStorage.getItem(VIEW_KEY) === 'notes' ? 'notes' : 'tracker'
  } catch {
    return 'tracker'
  }
}

interface NotesValue {
  ready: boolean
  /** Most recently edited first. */
  notes: Note[]
  view: AppView
  setView: (view: AppView) => void
  selectedId: string | null
  select: (id: string | null) => void
  /** Switch to the notes section with this note open. */
  openNote: (id: string) => void
  /** Creates and stores a note right away; the caller decides whether to open it. */
  createNote: (init?: { title?: string; body?: string }) => Note
  updateNote: (id: string, patch: { title?: string; body?: string }) => void
  deleteNote: (id: string) => void
}

const NotesContext = createContext<NotesValue | null>(null)

const byRecent = (a: Note, b: Note): number => b.updatedAt - a.updatedAt

export function NotesProvider({ children }: { children: ReactNode }): React.JSX.Element {
  const { dispatch } = useStore()
  const [ready, setReady] = useState(false)
  const [notes, setNotes] = useState<Note[]>([])
  const [view, setViewState] = useState<AppView>(readView)
  const [selectedId, setSelectedId] = useState<string | null>(null)

  /** The latest copy of every note, for saves that fire after a render. */
  const latest = useRef(new Map<string, Note>())
  const timers = useRef(new Map<string, ReturnType<typeof setTimeout>>())

  useEffect(() => {
    let cancelled = false
    window.tracker
      .listNotes()
      .then((loaded) => {
        if (cancelled) return
        loaded.forEach((note) => latest.current.set(note.id, note))
        setNotes([...loaded].sort(byRecent))
        setSelectedId((current) => current ?? loaded[0]?.id ?? null)
        setReady(true)
      })
      .catch((err) => console.error('[notes] load failed:', err))
    return () => {
      cancelled = true
    }
  }, [])

  const persist = useCallback((id: string): void => {
    timers.current.delete(id)
    const note = latest.current.get(id)
    if (note) {
      window.tracker.saveNote(note).catch((err) => console.error('[notes] save failed:', err))
    }
  }, [])

  // A quit inside the debounce window must not cost the last sentence.
  useEffect(() => {
    const flush = (): void => {
      for (const [id, timer] of timers.current) {
        clearTimeout(timer)
        persist(id)
      }
    }
    window.addEventListener('beforeunload', flush)
    return () => window.removeEventListener('beforeunload', flush)
  }, [persist])

  const setView = useCallback((next: AppView): void => {
    setViewState(next)
    try {
      window.localStorage.setItem(VIEW_KEY, next)
    } catch {
      /* the choice simply does not outlive the session */
    }
  }, [])

  const openNote = useCallback(
    (id: string): void => {
      setSelectedId(id)
      setView('notes')
    },
    [setView]
  )

  const createNote = useCallback((init?: { title?: string; body?: string }): Note => {
    const now = Date.now()
    const note: Note = {
      id: crypto.randomUUID(),
      title: (init?.title ?? '').slice(0, NOTE_MAX_TITLE),
      body: init?.body ?? '',
      createdAt: now,
      updatedAt: now
    }
    latest.current.set(note.id, note)
    setNotes((list) => [note, ...list])
    window.tracker.saveNote(note).catch((err) => console.error('[notes] save failed:', err))
    return note
  }, [])

  const updateNote = useCallback(
    (id: string, patch: { title?: string; body?: string }): void => {
      const current = latest.current.get(id)
      if (!current) return
      const next: Note = {
        ...current,
        ...(patch.title !== undefined && { title: patch.title.slice(0, NOTE_MAX_TITLE) }),
        ...(patch.body !== undefined && { body: patch.body }),
        updatedAt: Date.now()
      }
      if (next.title === current.title && next.body === current.body) return
      latest.current.set(id, next)
      setNotes((list) => [next, ...list.filter((n) => n.id !== id)])

      const pending = timers.current.get(id)
      if (pending) clearTimeout(pending)
      timers.current.set(
        id,
        setTimeout(() => persist(id), SAVE_DELAY_MS)
      )
    },
    [persist]
  )

  const deleteNote = useCallback(
    (id: string): void => {
      const pending = timers.current.get(id)
      if (pending) clearTimeout(pending)
      timers.current.delete(id)
      latest.current.delete(id)

      setNotes((list) => {
        const index = list.findIndex((n) => n.id === id)
        const rest = list.filter((n) => n.id !== id)
        // The neighbour takes the selection, so the editor never goes blank
        // while there is still something to show.
        setSelectedId((selected) =>
          selected === id ? (rest[Math.min(index, rest.length - 1)]?.id ?? null) : selected
        )
        return rest
      })
      dispatch({ type: 'notes/forget', noteId: id })
      window.tracker.deleteNote(id).catch((err) => console.error('[notes] delete failed:', err))
    },
    [dispatch]
  )

  const value = useMemo<NotesValue>(
    () => ({
      ready,
      notes,
      view,
      setView,
      selectedId,
      select: setSelectedId,
      openNote,
      createNote,
      updateNote,
      deleteNote
    }),
    [ready, notes, view, setView, selectedId, openNote, createNote, updateNote, deleteNote]
  )

  return <NotesContext.Provider value={value}>{children}</NotesContext.Provider>
}

export function useNotes(): NotesValue {
  const ctx = useContext(NotesContext)
  if (!ctx) throw new Error('useNotes must be used inside <NotesProvider>')
  return ctx
}

/**
 * A line of plain text from a Markdown body, for list previews and for
 * notes with no title: syntax, inline HTML and pictures stripped away.
 */
export function plainText(markdown: string): string {
  return markdown
    .replace(/!\[[^\]]*\]\([^)]*\)/g, ' ')
    .replace(/<img[^>]*>/gi, ' ')
    .replace(/<[^>]+>/g, '')
    .replace(/\[([^\]]*)\]\([^)]*\)/g, '$1')
    .replace(/^\s{0,3}(#{1,6}|>|[-*+]|\d+[.)])\s+(\[[ xX]\]\s+)?/gm, '')
    .replace(/[*_~`]+/g, '')
    .replace(/&nbsp;/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
}

/** What a note is called in lists and chips: its title, else its first words. */
export function noteLabel(note: Note, untitled: string): string {
  const title = note.title.trim()
  if (title) return title
  const text = plainText(note.body)
  return text ? text.slice(0, 60) : untitled
}
