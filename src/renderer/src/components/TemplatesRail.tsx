import { useState } from 'react'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
  Empty,
  EmptyDescription,
  Popover,
  PopoverAnchor,
  PopoverContent,
  Sidebar,
  SidebarContent,
  SidebarGroup,
  SidebarGroupContent,
  SidebarGroupLabel,
  SidebarHeader,
  SidebarMenu,
  SidebarMenuAction,
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarTrigger,
  badgeVariants
} from '@morze/ui'
import type { Template } from '@shared/types'
import logoUrl from '@/assets/logo.png'
import { accentTone, initials } from '@/lib/accents'
import { t } from '@/lib/i18n'
import { formatLimit } from '@/lib/time'
import { templateToDraft, useStore, type NewTemplate } from '@/lib/store'
import { EmojiIcon } from './EmojiIcon'
import { MoreIcon, NoteIcon, PencilIcon, PlusIcon, TrashIcon } from './icons'
import { TemplateDialog } from './TemplateDialog'
import { TaskNotesPanel, useNoteCount } from './notes/TaskNotesButton'

export const TEMPLATE_DRAG_TYPE = 'application/x-tracker-template'

function TemplateItem({
  template,
  onEdit,
  onRemove,
  onAdd
}: {
  template: Template
  onEdit: () => void
  onRemove: () => void
  onAdd: () => void
}): React.JSX.Element {
  const [dragging, setDragging] = useState(false)
  const [notesOpen, setNotesOpen] = useState(false)
  const noteCount = useNoteCount(template.noteIds)
  const limit = formatLimit(template.limitSec)
  const overrun = template.overrun && template.limitSec !== null

  return (
    <SidebarMenuItem style={accentTone(template.accent)}>
      {/* Dragging is the fast path, but never the only one: a click appends
          the template to the queue, which is what keyboard users get. */}
      <SidebarMenuButton
        size="lg"
        className="tpl"
        data-dragging={dragging || undefined}
        tooltip={`${template.title} · ${limit}`}
        aria-label={t().tplAria(template.title, limit, overrun)}
        draggable
        onClick={onAdd}
        onDragStart={(e) => {
          e.dataTransfer.setData(TEMPLATE_DRAG_TYPE, template.id)
          e.dataTransfer.effectAllowed = 'copy'
          setDragging(true)
        }}
        onDragEnd={() => setDragging(false)}
      >
        {/* An <i>, not a <span>: the collapsed rail keeps only non-span
            children of the button, so this chip is what stays. */}
        <i className={`${badgeVariants({ variant: 'soft' })} tpl__chip`} aria-hidden="true">
          {template.icon !== null ? (
            <EmojiIcon icon={template.icon} size={16} />
          ) : (
            initials(template.title)
          )}
        </i>
        <span className="tpl__text">
          <span className="tpl__title">{template.title}</span>
          <span className="tpl__meta">
            {limit}
            {overrun && ` · ${t().overrunShort}`}
            {noteCount > 0 && ` · ${t().notes.viewNotes.toLowerCase()} ${noteCount}`}
          </span>
        </span>
      </SidebarMenuButton>

      <Popover open={notesOpen} onOpenChange={setNotesOpen}>
        <DropdownMenu>
          <PopoverAnchor asChild>
            <DropdownMenuTrigger asChild>
              <SidebarMenuAction showOnHover aria-label={t().templateMenuAria(template.title)}>
                <MoreIcon />
              </SidebarMenuAction>
            </DropdownMenuTrigger>
          </PopoverAnchor>
          <DropdownMenuContent
            align="start"
            side="right"
            // The notes popover takes the focus next; handing it back to the
            // trigger would count as a press outside and close it at once.
            onCloseAutoFocus={(e) => e.preventDefault()}
          >
            <DropdownMenuItem onSelect={() => setNotesOpen(true)}>
              <NoteIcon width={15} height={15} />
              {t().notes.taskNotes}
              {noteCount > 0 && ` (${noteCount})`}
            </DropdownMenuItem>
            <DropdownMenuItem onSelect={onEdit}>
              <PencilIcon width={15} height={15} />
              {t().edit}
            </DropdownMenuItem>
            <DropdownMenuSeparator />
            <DropdownMenuItem variant="destructive" onSelect={onRemove}>
              <TrashIcon width={15} height={15} />
              {t().deleteWord}
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
        <PopoverContent side="right" align="start" className="notes-pop">
          <TaskNotesPanel
            title={template.title}
            noteIds={template.noteIds}
            templateId={template.id}
            onNavigate={() => setNotesOpen(false)}
          />
        </PopoverContent>
      </Popover>
    </SidebarMenuItem>
  )
}

export function TemplatesRail(): React.JSX.Element {
  const { state, dispatch } = useStore()

  const [creating, setCreating] = useState(false)
  const [editing, setEditing] = useState<Template | null>(null)

  const addToQueue = (template: Template): void => {
    dispatch({
      type: 'queue/add',
      templateId: template.id,
      noteIds: template.noteIds,
      draft: templateToDraft(template)
    })
  }

  const submitEdit = (draft: NewTemplate): void => {
    if (editing) dispatch({ type: 'template/update', id: editing.id, draft })
    setEditing(null)
  }

  return (
    <Sidebar collapsible="icon" side="left" variant="sidebar">
      <SidebarHeader>
        {/* The app's brand lives here, not in the title bar. The whole block
            hides when collapsed, so the trigger keeps the rail's centre line. */}
        <div className="rail__head mz-sidebar-hide-collapsed">
          <img src={logoUrl} alt="" width={22} height={22} />
          <b>Time Tracker</b>
        </div>
        <SidebarTrigger className="mz-sidebar-push" />
      </SidebarHeader>

      <SidebarContent>
        <SidebarGroup>
          <SidebarGroupLabel>{t().templates}</SidebarGroupLabel>
          <SidebarGroupContent>
            <SidebarMenu>
              <SidebarMenuItem>
                <SidebarMenuButton
                  tooltip={t().newTemplate}
                  aria-label={t().createTemplate}
                  onClick={() => setCreating(true)}
                >
                  <PlusIcon />
                  <span>{t().newTemplate}</span>
                </SidebarMenuButton>
              </SidebarMenuItem>

              {state.templates.map((template) => (
                <TemplateItem
                  key={template.id}
                  template={template}
                  onAdd={() => addToQueue(template)}
                  onEdit={() => setEditing(template)}
                  onRemove={() => dispatch({ type: 'template/remove', id: template.id })}
                />
              ))}
            </SidebarMenu>

            {state.templates.length === 0 && (
              <Empty className="mz-sidebar-hide-collapsed">
                <EmptyDescription>{t().railEmpty}</EmptyDescription>
              </Empty>
            )}
          </SidebarGroupContent>
        </SidebarGroup>
      </SidebarContent>

      <TemplateDialog
        open={creating}
        onOpenChange={setCreating}
        title={t().newTemplateTitle}
        submitLabel={t().create}
        onSubmit={(draft) => dispatch({ type: 'template/add', draft })}
      />

      <TemplateDialog
        open={editing !== null}
        onOpenChange={(open) => !open && setEditing(null)}
        title={t().editTemplateTitle}
        submitLabel={t().save}
        initial={editing ? templateToDraft(editing) : undefined}
        onSubmit={submitEdit}
      />
    </Sidebar>
  )
}
