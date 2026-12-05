import { useMemo, useState } from 'react'
import {
  Button,
  Command,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
  Popover,
  PopoverContent,
  PopoverDescription,
  PopoverHeader,
  PopoverTitle,
  PopoverTrigger,
  Separator,
  Tooltip,
  TooltipContent,
  TooltipTrigger
} from '@morze/ui'
import { t } from '@/lib/i18n'
import { noteLabel, plainText, useNotes } from '@/lib/notes'
import { useStore } from '@/lib/store'
import { CloseIcon, NoteIcon, PlusIcon } from '../icons'

export interface TaskNotesProps {
  /** The task's title: the default name of a note created from it. */
  title: string
  noteIds: string[]
  /** Exactly one is set: the template in the rail, or the queued item. */
  templateId?: string | null
  itemId?: string | null
}

interface PanelProps extends TaskNotesProps {
  /** Called once a note has been opened, so the host can close its popover. */
  onNavigate: () => void
}

/** What the popover shows: the task's notes and the ways to add one. */
export function TaskNotesPanel({
  title,
  noteIds,
  templateId = null,
  itemId = null,
  onNavigate
}: PanelProps): React.JSX.Element {
  const { dispatch } = useStore()
  const { notes, openNote, createNote } = useNotes()
  const n = t().notes

  const attached = useMemo(
    () => noteIds.map((id) => notes.find((note) => note.id === id)).filter((note) => note !== undefined),
    [noteIds, notes]
  )
  const others = useMemo(() => notes.filter((note) => !noteIds.includes(note.id)), [notes, noteIds])

  const target = { templateId, itemId }
  const go = (id: string): void => {
    onNavigate()
    openNote(id)
  }

  return (
    <>
      <PopoverHeader>
        <PopoverTitle>{n.taskNotes}</PopoverTitle>
        <PopoverDescription>{title}</PopoverDescription>
      </PopoverHeader>

      {attached.length === 0 ? (
        <PopoverDescription>{n.taskNotesNone}</PopoverDescription>
      ) : (
        <ul className="notes-pop__list">
          {attached.map((note) => {
            const label = noteLabel(note, n.untitled)
            return (
              <li key={note.id} className="notes-pop__row">
                <Button
                  variant="ghost"
                  size="sm"
                  className="notes-pop__open"
                  aria-label={n.openAria(label)}
                  onClick={() => go(note.id)}
                >
                  <NoteIcon width={14} height={14} />
                  <span className="notes-pop__label">{label}</span>
                </Button>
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
        onClick={() => {
          const note = createNote({ title })
          dispatch({ type: 'notes/link', noteId: note.id, ...target })
          go(note.id)
        }}
      >
        <PlusIcon width={15} height={15} />
        {n.newNote}
      </Button>

      <Separator />

      <Command>
        <CommandInput placeholder={n.noteSearch} aria-label={n.noteSearch} />
        <CommandList>
          <CommandEmpty>{n.noOtherNotes}</CommandEmpty>
          <CommandGroup heading={n.attachExisting}>
            {others.map((note) => {
              const label = noteLabel(note, n.untitled)
              return (
                <CommandItem
                  key={note.id}
                  value={note.id}
                  keywords={[label, plainText(note.body).slice(0, 200)]}
                  onSelect={() => dispatch({ type: 'notes/link', noteId: note.id, ...target })}
                >
                  <PlusIcon width={13} height={13} />
                  <span className="notes-pop__label">{label}</span>
                </CommandItem>
              )
            })}
          </CommandGroup>
        </CommandList>
      </Command>
    </>
  )
}

/** How many of a task's notes still exist — a deleted note's id may linger. */
export function useNoteCount(noteIds: string[]): number {
  const { notes } = useNotes()
  return useMemo(() => noteIds.filter((id) => notes.some((note) => note.id === id)).length, [noteIds, notes])
}

/**
 * A task's notes, from the task's side: open one, detach it, attach another,
 * or start a fresh note named after the task. Links are made through the store,
 * which keeps the template and today's queued copies of it in step.
 */
export function TaskNotesButton(props: TaskNotesProps): React.JSX.Element {
  const [open, setOpen] = useState(false)
  const count = useNoteCount(props.noteIds)
  const n = t().notes

  // The row under this button may itself react to clicks, and React bubbles
  // through the portal: nothing in here may reach it.
  const stop = (e: React.SyntheticEvent): void => e.stopPropagation()

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <Tooltip>
        <TooltipTrigger asChild>
          <PopoverTrigger asChild>
            <Button
              variant="ghost"
              size={count > 0 ? 'xs' : 'icon-xs'}
              aria-label={n.taskNotesAria(props.title, count)}
              onClick={stop}
              onKeyDown={stop}
            >
              <NoteIcon width={14} height={14} />
              {count > 0 && <span className="num">{count}</span>}
            </Button>
          </PopoverTrigger>
        </TooltipTrigger>
        <TooltipContent>{n.taskNotes}</TooltipContent>
      </Tooltip>

      <PopoverContent align="end" className="notes-pop" onClick={stop} onKeyDown={stop}>
        <TaskNotesPanel {...props} onNavigate={() => setOpen(false)} />
      </PopoverContent>
    </Popover>
  )
}
