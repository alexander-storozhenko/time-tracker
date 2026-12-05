import { useEffect, useMemo, useRef, useState } from 'react'
import type { Editor } from '@tiptap/react'
import {
  Button,
  Input,
  Popover,
  PopoverContent,
  PopoverTrigger,
  Tooltip,
  TooltipContent,
  TooltipTrigger
} from '@morze/ui'
import type { Accent, Note } from '@shared/types'
import { tone } from '@/lib/accents'
import { currentLang, t } from '@/lib/i18n'
import { noteLabel, plainText, useNotes } from '@/lib/notes'
import { useStore } from '@/lib/store'
import { EmojiIcon } from '../EmojiIcon'
import { CloseIcon, LinkIcon, NoteIcon, PlusIcon, SearchIcon, TrashIcon } from '../icons'
import { NoteEditor } from './NoteEditor'

/** Today: the time. This year: day and month. Older: the full date. */
function formatWhen(at: number): string {
  const date = new Date(at)
  const now = new Date()
  const locale = currentLang() === 'ru' ? 'ru-RU' : 'en-GB'
  if (date.toDateString() === now.toDateString()) {
    return date.toLocaleTimeString(locale, { hour: '2-digit', minute: '2-digit' })
  }
  return date.toLocaleDateString(locale, {
    day: 'numeric',
    month: 'short',
    ...(date.getFullYear() !== now.getFullYear() && { year: 'numeric' })
  })
}

/** A task a note can hang on: a template, or a queued item with no template behind it. */
interface TaskRef {
  key: string
  title: string
  accent: Accent
  icon: string | null
  templateId: string | null
  itemId: string | null
  linked: boolean
}

function useTaskRefs(noteId: string | null): TaskRef[] {
  const { state } = useStore()
  return useMemo(() => {
    if (noteId === null) return []
    const templateIds = new Set(state.templates.map((tpl) => tpl.id))
    const fromTemplates: TaskRef[] = state.templates.map((tpl) => ({
      key: `t:${tpl.id}`,
      title: tpl.title,
      accent: tpl.accent,
      icon: tpl.icon,
      templateId: tpl.id,
      itemId: null,
      linked: tpl.noteIds.includes(noteId)
    }))
    // Queued items made from a template are that template here; only the ones
    // standing on their own appear separately.
    const loose: TaskRef[] = state.queue
      .filter((item) => item.templateId === null || !templateIds.has(item.templateId))
      .map((item) => ({
        key: `q:${item.id}`,
        title: item.title,
        accent: item.accent,
        icon: item.icon,
        templateId: null,
        itemId: item.id,
        linked: item.noteIds.includes(noteId)
      }))
    return [...fromTemplates, ...loose]
  }, [noteId, state.templates, state.queue])
}

export function NotesView(): React.JSX.Element {
  const { ready, notes, selectedId, select, createNote } = useNotes()
  const [query, setQuery] = useState('')
  const n = t().notes

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase()
    if (!q) return notes
    return notes.filter(
      (note) => note.title.toLowerCase().includes(q) || plainText(note.body).toLowerCase().includes(q)
    )
  }, [notes, query])

  const selected = notes.find((note) => note.id === selectedId) ?? null

  // A selection that vanished (deleted elsewhere) falls back to the newest note.
  useEffect(() => {
    if (ready && selectedId !== null && !selected) select(notes[0]?.id ?? null)
  }, [ready, selectedId, selected, notes, select])

  const create = (): void => {
    const note = createNote()
    setQuery('')
    select(note.id)
  }

  return (
    <div className="notes" aria-label={n.sectionAria}>
      <aside className="notes__side">
        <div className="notes__side-head">
          <div className="search-field">
            <SearchIcon width={14} height={14} />
            <Input
              inputSize="sm"
              value={query}
              placeholder={n.search}
              aria-label={n.search}
              onChange={(e) => setQuery(e.target.value)}
            />
          </div>
          <Tooltip>
            <TooltipTrigger asChild>
              <Button size="icon-sm" aria-label={n.newNote} onClick={create}>
                <PlusIcon width={16} height={16} />
              </Button>
            </TooltipTrigger>
            <TooltipContent>{n.newNote}</TooltipContent>
          </Tooltip>
        </div>

        <ul className="notes__list scroll-y" aria-label={n.listAria}>
          {ready && notes.length === 0 && (
            <li className="notes__empty">
              <b>{n.empty}</b>
              <span>{n.emptyHint}</span>
            </li>
          )}
          {notes.length > 0 && filtered.length === 0 && <li className="notes__empty">{n.noMatch}</li>}
          {filtered.map((note) => (
            <NoteRow
              key={note.id}
              note={note}
              selected={note.id === selectedId}
              onSelect={() => select(note.id)}
            />
          ))}
        </ul>
      </aside>

      <main className="notes__main">
        {selected ? (
          <NotePane key={selected.id} note={selected} />
        ) : (
          <div className="notes__placeholder">
            <NoteIcon width={28} height={28} />
            <p>{ready && notes.length === 0 ? n.emptyHint : n.noneSelected}</p>
            <Button onClick={create}>
              <PlusIcon width={16} height={16} />
              {n.newNote}
            </Button>
          </div>
        )}
      </main>
    </div>
  )
}

function NoteRow({
  note,
  selected,
  onSelect
}: {
  note: Note
  selected: boolean
  onSelect: () => void
}): React.JSX.Element {
  const { state } = useStore()
  const n = t().notes
  const label = noteLabel(note, n.untitled)
  const preview = plainText(note.body)
  const snippet = note.title.trim() ? preview : preview.slice(label.length).trim()
  // Accent dots of the tasks this note hangs on, so the list shows what it is for.
  const accents = useMemo(() => {
    const seen = new Set<string>()
    for (const tpl of state.templates) if (tpl.noteIds.includes(note.id)) seen.add(tpl.accent)
    for (const item of state.queue) if (item.noteIds.includes(note.id)) seen.add(item.accent)
    return [...seen].slice(0, 4) as Accent[]
  }, [state.templates, state.queue, note.id])

  return (
    <li>
      <button
        type="button"
        className="note-row"
        aria-current={selected ? 'true' : undefined}
        onClick={onSelect}
      >
        <span className="note-row__title">{label}</span>
        {snippet && <span className="note-row__snippet">{snippet}</span>}
        <span className="note-row__meta">
          <span className="num">{formatWhen(note.updatedAt)}</span>
          {accents.length > 0 && (
            <span className="note-row__dots" aria-hidden="true">
              {accents.map((accent) => (
                <i key={accent} style={tone(accent)} />
              ))}
            </span>
          )}
        </span>
      </button>
    </li>
  )
}

function NotePane({ note }: { note: Note }): React.JSX.Element {
  const { updateNote, deleteNote } = useNotes()
  const editorRef = useRef<Editor | null>(null)
  const [confirming, setConfirming] = useState(false)
  const n = t().notes

  // The confirmation stands for a few seconds, then quietly withdraws.
  useEffect(() => {
    if (!confirming) return
    const id = window.setTimeout(() => setConfirming(false), 3_000)
    return () => window.clearTimeout(id)
  }, [confirming])

  // A note born empty starts with the cursor in its title.
  const titleRef = useRef<HTMLInputElement | null>(null)
  useEffect(() => {
    if (note.title === '' && note.body === '') titleRef.current?.focus()
    // eslint-disable-next-line react-hooks/exhaustive-deps -- on open only
  }, [])

  return (
    <article className="note-pane">
      <header className="note-pane__head">
        <input
          ref={titleRef}
          className="note-pane__title"
          value={note.title}
          placeholder={n.titlePlaceholder}
          aria-label={n.titlePlaceholder}
          maxLength={200}
          onChange={(e) => updateNote(note.id, { title: e.target.value })}
          onKeyDown={(e) => {
            if (e.key === 'Enter' || e.key === 'ArrowDown') {
              e.preventDefault()
              editorRef.current?.commands.focus('start')
            }
          }}
        />
        <div className="note-pane__meta">
          <span className="num">{n.edited(formatWhen(note.updatedAt))}</span>
          <LinkedTasks noteId={note.id} />
          <span className="tb-spacer" />
          <Button
            variant={confirming ? 'destructive' : 'ghost'}
            size={confirming ? 'xs' : 'icon-xs'}
            aria-label={confirming ? n.deleteConfirm : n.deleteNote}
            title={confirming ? undefined : n.deleteNote}
            onClick={() => (confirming ? deleteNote(note.id) : setConfirming(true))}
          >
            <TrashIcon width={14} height={14} />
            {confirming && n.deleteConfirm}
          </Button>
        </div>
      </header>

      <NoteEditor
        initial={note.body}
        editorRef={editorRef}
        onChange={(body) => updateNote(note.id, { body })}
      />
    </article>
  )
}

/** The tasks this note hangs on, as chips, and the way to add one. */
function LinkedTasks({ noteId }: { noteId: string }): React.JSX.Element {
  const { dispatch } = useStore()
  const tasks = useTaskRefs(noteId)
  const [open, setOpen] = useState(false)
  const [query, setQuery] = useState('')
  const n = t().notes

  const linked = tasks.filter((task) => task.linked)
  const q = query.trim().toLowerCase()
  const candidates = tasks.filter((task) => !task.linked && task.title.toLowerCase().includes(q))

  const target = (task: TaskRef): { templateId: string | null; itemId: string | null } => ({
    templateId: task.templateId,
    itemId: task.itemId
  })

  return (
    <div className="note-tasks" aria-label={n.tasks}>
      {linked.map((task) => (
        <span key={task.key} className="task-chip" style={tone(task.accent)}>
          {task.icon !== null ? (
            <EmojiIcon icon={task.icon} size={13} />
          ) : (
            <i className="task-chip__dot" aria-hidden="true" />
          )}
          <span className="task-chip__title">{task.title}</span>
          <button
            type="button"
            className="task-chip__x"
            aria-label={n.unlinkAria(task.title)}
            onClick={() => dispatch({ type: 'notes/unlink', noteId, ...target(task) })}
          >
            <CloseIcon width={11} height={11} />
          </button>
        </span>
      ))}

      <Popover
        open={open}
        onOpenChange={(next) => {
          setOpen(next)
          if (!next) setQuery('')
        }}
      >
        <PopoverTrigger asChild>
          <Button variant="ghost" size="xs" className="note-tasks__add">
            <LinkIcon width={13} height={13} />
            {n.linkTask}
          </Button>
        </PopoverTrigger>
        <PopoverContent className="task-pick" align="start">
          <div className="search-field">
            <SearchIcon width={14} height={14} />
            <Input
              inputSize="sm"
              autoFocus
              value={query}
              placeholder={n.taskSearch}
              aria-label={n.taskSearch}
              onChange={(e) => setQuery(e.target.value)}
            />
          </div>
          <ul className="task-pick__list scroll-y">
            {candidates.length === 0 && <li className="task-notes__none">{n.noTasks}</li>}
            {candidates.map((task) => (
              <li key={task.key}>
                <button
                  type="button"
                  className="task-pick__option"
                  style={tone(task.accent)}
                  onClick={() => {
                    dispatch({ type: 'notes/link', noteId, ...target(task) })
                    setOpen(false)
                    setQuery('')
                  }}
                >
                  {task.icon !== null ? (
                    <EmojiIcon icon={task.icon} size={14} />
                  ) : (
                    <i className="task-chip__dot" aria-hidden="true" />
                  )}
                  <span>{task.title}</span>
                </button>
              </li>
            ))}
          </ul>
        </PopoverContent>
      </Popover>
    </div>
  )
}
