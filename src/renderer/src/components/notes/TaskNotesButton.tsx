import { useMemo, useState } from 'react'
import { Button, Input, Popover, PopoverContent, PopoverTrigger, Tooltip, TooltipContent, TooltipTrigger } from '@morze/ui'
import { t } from '@/lib/i18n'
import { noteLabel, plainText, useNotes } from '@/lib/notes'
import { useStore } from '@/lib/store'
import { CloseIcon, NoteIcon, PlusIcon, SearchIcon } from '../icons'

interface Props {
  /** The task's title: the default name of a note created from it. */
  title: string
  noteIds: string[]
  /** Exactly one is set: the template in the rail, or the queued item. */
  templateId?: string | null
  itemId?: string | null
  size?: 'icon-xs' | 'icon-sm'
  className?: string
}

/**
 * A task's notes, from the task's side: open one, detach it, attach another,
 * or start a fresh note named after the task. Links are made through the store,
 * which keeps the template and today's queued copies of it in step.
 */
export function TaskNotesButton({
  title,
  noteIds,
  templateId = null,
  itemId = null,
  size = 'icon-xs',
  className
}: Props): React.JSX.Element {
  const { dispatch } = useStore()
  const { notes, openNote, createNote } = useNotes()
  const [open, setOpen] = useState(false)
  const [query, setQuery] = useState('')
  const n = t().notes

  const attached = useMemo(
    () => noteIds.map((id) => notes.find((note) => note.id === id)).filter((note) => note !== undefined),
    [noteIds, notes]
  )
  const others = useMemo(() => {
    const q = query.trim().toLowerCase()
    return notes
      .filter((note) => !noteIds.includes(note.id))
      .filter(
        (note) =>
          q === '' ||
          note.title.toLowerCase().includes(q) ||
          plainText(note.body).toLowerCase().includes(q)
      )
      .slice(0, 30)
  }, [notes, noteIds, query])

  const target = { templateId, itemId }
  const go = (id: string): void => {
    setOpen(false)
    openNote(id)
  }

  return (
    <Popover
      open={open}
      onOpenChange={(next) => {
        setOpen(next)
        if (!next) setQuery('')
      }}
    >
      <Tooltip>
        <TooltipTrigger asChild>
          <PopoverTrigger asChild>
            <Button
              variant="ghost"
              size={size}
              className={`task-notes-btn${className ? ` ${className}` : ''}`}
              aria-label={n.taskNotesAria(title, attached.length)}
              onClick={(e) => e.stopPropagation()}
              onKeyDown={(e) => e.stopPropagation()}
            >
              <NoteIcon width={size === 'icon-xs' ? 14 : 16} height={size === 'icon-xs' ? 14 : 16} />
              {attached.length > 0 && (
                <span className="task-notes-btn__count num" aria-hidden="true">
                  {attached.length}
                </span>
              )}
            </Button>
          </PopoverTrigger>
        </TooltipTrigger>
        <TooltipContent>{n.taskNotes}</TooltipContent>
      </Tooltip>

      <PopoverContent
        className="task-notes"
        align="end"
        onClick={(e) => e.stopPropagation()}
        onKeyDown={(e) => e.stopPropagation()}
      >
        <div className="task-notes__head">
          <span className="label">{n.taskNotes}</span>
          <span className="task-notes__task">{title}</span>
        </div>

        {attached.length === 0 ? (
          <p className="task-notes__none">{n.taskNotesNone}</p>
        ) : (
          <ul className="task-notes__list">
            {attached.map((note) => {
              const label = noteLabel(note, n.untitled)
              return (
                <li key={note.id} className="task-notes__row">
                  <button
                    type="button"
                    className="task-notes__open"
                    aria-label={n.openAria(label)}
                    onClick={() => go(note.id)}
                  >
                    <NoteIcon width={14} height={14} />
                    <span>{label}</span>
                  </button>
                  <Button
                    variant="ghost"
                    size="icon-xs"
                    aria-label={n.unlinkAria(label)}
                    onClick={() => dispatch({ type: 'notes/unlink', noteId: note.id, ...target })}
                  >
                    <CloseIcon width={13} height={13} />
                  </Button>
                </li>
              )
            })}
          </ul>
        )}

        <Button
          size="sm"
          variant="secondary"
          className="task-notes__new"
          onClick={() => {
            const note = createNote({ title })
            dispatch({ type: 'notes/link', noteId: note.id, ...target })
            go(note.id)
          }}
        >
          <PlusIcon width={15} height={15} />
          {n.newNote}
        </Button>

        <div className="task-notes__attach">
          <span className="label">{n.attachExisting}</span>
          <div className="search-field">
            <SearchIcon width={14} height={14} />
            <Input
              inputSize="sm"
              value={query}
              placeholder={n.noteSearch}
              aria-label={n.noteSearch}
              onChange={(e) => setQuery(e.target.value)}
            />
          </div>
          <ul className="task-notes__pick scroll-y">
            {others.length === 0 && <li className="task-notes__none">{n.noOtherNotes}</li>}
            {others.map((note) => (
              <li key={note.id}>
                <button
                  type="button"
                  className="task-notes__option"
                  onClick={() => dispatch({ type: 'notes/link', noteId: note.id, ...target })}
                >
                  <PlusIcon width={13} height={13} />
                  <span>{noteLabel(note, n.untitled)}</span>
                </button>
              </li>
            ))}
          </ul>
        </div>
      </PopoverContent>
    </Popover>
  )
}
