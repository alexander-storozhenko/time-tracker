import { useEffect, useMemo, useRef, useState } from 'react'
import type { Editor } from '@tiptap/react'
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
  Button,
  Card,
  CardDescription,
  CardTitle,
  Command,
  CommandEmpty,
  CommandInput,
  CommandItem,
  CommandList,
  Empty,
  EmptyActions,
  EmptyDescription,
  EmptyMedia,
  EmptyTitle,
  FilterChip,
  Input,
  Popover,
  PopoverContent,
  PopoverTrigger,
  ScrollArea,
  Separator,
  Tooltip,
  TooltipContent,
  TooltipTrigger
} from '@morze/ui'
import type { Accent, Note } from '@shared/types'
import { currentLang, t } from '@/lib/i18n'
import { noteLabel, plainText, useNotes } from '@/lib/notes'
import { useStore } from '@/lib/store'
import { EmojiIcon } from '../EmojiIcon'
import { LinkIcon, NoteIcon, PlusIcon, SearchIcon, TrashIcon } from '../icons'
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

/** A task's accent as the kit's tone, so its own components draw in it. */
const accentTone = (accent: Accent): React.CSSProperties => ({
  ['--mz-tone' as string]: `rgb(var(--accent-${accent}))`
})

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
      <Card className="notes__side">
        <div className="notes__side-head">
          <Input
            inputSize="sm"
            start={<SearchIcon width={14} height={14} />}
            value={query}
            placeholder={n.search}
            aria-label={n.search}
            onChange={(e) => setQuery(e.target.value)}
          />
          <Tooltip>
            <TooltipTrigger asChild>
              <Button size="icon-sm" aria-label={n.newNote} onClick={create}>
                <PlusIcon width={16} height={16} />
              </Button>
            </TooltipTrigger>
            <TooltipContent>{n.newNote}</TooltipContent>
          </Tooltip>
        </div>

        <ScrollArea className="notes__scroll">
          {ready && notes.length === 0 ? (
            <Empty>
              <EmptyTitle>{n.empty}</EmptyTitle>
              <EmptyDescription>{n.emptyHint}</EmptyDescription>
            </Empty>
          ) : notes.length > 0 && filtered.length === 0 ? (
            <Empty>
              <EmptyDescription>{n.noMatch}</EmptyDescription>
            </Empty>
          ) : (
            <ul className="notes__list" aria-label={n.listAria}>
              {filtered.map((note) => (
                <NoteRow
                  key={note.id}
                  note={note}
                  selected={note.id === selectedId}
                  onSelect={() => select(note.id)}
                />
              ))}
            </ul>
          )}
        </ScrollArea>
      </Card>

      <Card className="notes__main">
        {selected ? (
          <NotePane key={selected.id} note={selected} />
        ) : (
          <Empty className="notes__fill">
            <EmptyMedia>
              <NoteIcon width={28} height={28} />
            </EmptyMedia>
            <EmptyDescription>
              {ready && notes.length === 0 ? n.emptyHint : n.noneSelected}
            </EmptyDescription>
            <EmptyActions>
              <Button onClick={create}>
                <PlusIcon width={16} height={16} />
                {n.newNote}
              </Button>
            </EmptyActions>
          </Empty>
        )}
      </Card>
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
    const seen = new Set<Accent>()
    for (const tpl of state.templates) if (tpl.noteIds.includes(note.id)) seen.add(tpl.accent)
    for (const item of state.queue) if (item.noteIds.includes(note.id)) seen.add(item.accent)
    return [...seen].slice(0, 4)
  }, [state.templates, state.queue, note.id])

  return (
    <li>
      <Card
        interactive
        pressed={selected}
        elevation="flat"
        className="note-row"
        aria-current={selected ? 'true' : undefined}
        onClick={onSelect}
      >
        <CardTitle className="note-row__title">{label}</CardTitle>
        {snippet && <CardDescription className="note-row__snippet">{snippet}</CardDescription>}
        <CardDescription className="note-row__meta">
          <span className="num">{formatWhen(note.updatedAt)}</span>
          {accents.map((accent) => (
            <i key={accent} className="dot" style={accentTone(accent)} aria-hidden="true" />
          ))}
        </CardDescription>
      </Card>
    </li>
  )
}

function NotePane({ note }: { note: Note }): React.JSX.Element {
  const { updateNote, deleteNote } = useNotes()
  const editorRef = useRef<Editor | null>(null)
  const n = t().notes
  const label = noteLabel(note, n.untitled)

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
          <CardDescription className="num">{n.edited(formatWhen(note.updatedAt))}</CardDescription>
          <Separator orientation="vertical" className="note-pane__sep" />
          <LinkedTasks noteId={note.id} />
          <AlertDialog>
            <Tooltip>
              <TooltipTrigger asChild>
                <AlertDialogTrigger asChild>
                  <Button variant="ghost" size="icon-xs" aria-label={n.deleteNote}>
                    <TrashIcon width={14} height={14} />
                  </Button>
                </AlertDialogTrigger>
              </TooltipTrigger>
              <TooltipContent>{n.deleteNote}</TooltipContent>
            </Tooltip>
            <AlertDialogContent>
              <AlertDialogHeader>
                <AlertDialogTitle>{n.deleteNote}</AlertDialogTitle>
                <AlertDialogDescription>«{label}»</AlertDialogDescription>
              </AlertDialogHeader>
              <AlertDialogFooter>
                <AlertDialogCancel>{t().cancel}</AlertDialogCancel>
                <AlertDialogAction onClick={() => deleteNote(note.id)}>
                  {n.deleteConfirm}
                </AlertDialogAction>
              </AlertDialogFooter>
            </AlertDialogContent>
          </AlertDialog>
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
  const n = t().notes

  const linked = tasks.filter((task) => task.linked)
  const candidates = tasks.filter((task) => !task.linked)

  const target = (task: TaskRef): { templateId: string | null; itemId: string | null } => ({
    templateId: task.templateId,
    itemId: task.itemId
  })

  return (
    <div className="note-tasks" aria-label={n.tasks}>
      {linked.map((task) => (
        <FilterChip
          key={task.key}
          label={<TaskLabel task={task} />}
          clearLabel={n.unlinkAria(task.title)}
          onClear={() => dispatch({ type: 'notes/unlink', noteId, ...target(task) })}
        />
      ))}

      <Popover open={open} onOpenChange={setOpen}>
        <PopoverTrigger asChild>
          <Button variant="ghost" size="xs">
            <LinkIcon width={13} height={13} />
            {n.linkTask}
          </Button>
        </PopoverTrigger>
        <PopoverContent align="start" className="notes-pop">
          <Command>
            <CommandInput placeholder={n.taskSearch} aria-label={n.taskSearch} autoFocus />
            <CommandList>
              <CommandEmpty>{n.noTasks}</CommandEmpty>
              {candidates.map((task) => (
                <CommandItem
                  key={task.key}
                  value={task.key}
                  keywords={[task.title]}
                  onSelect={() => {
                    dispatch({ type: 'notes/link', noteId, ...target(task) })
                    setOpen(false)
                  }}
                >
                  <TaskLabel task={task} />
                </CommandItem>
              ))}
            </CommandList>
          </Command>
        </PopoverContent>
      </Popover>
    </div>
  )
}

function TaskLabel({ task }: { task: TaskRef }): React.JSX.Element {
  return (
    <span className="task-label">
      {task.icon !== null ? (
        <EmojiIcon icon={task.icon} size={14} />
      ) : (
        <i className="dot" style={accentTone(task.accent)} aria-hidden="true" />
      )}
      <span className="task-label__text">{task.title}</span>
    </span>
  )
}
