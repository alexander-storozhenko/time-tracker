import { useEffect, useRef, useState } from 'react'
import { EditorContent, useEditor, useEditorState, type Editor } from '@tiptap/react'
import { TextSelection } from '@tiptap/pm/state'
import {
  Button,
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuTrigger,
  Input,
  Kbd,
  Popover,
  PopoverContent,
  PopoverTrigger,
  Separator,
  Toggle,
  ToggleGroup,
  ToggleGroupItem,
  Tooltip,
  TooltipContent,
  TooltipTrigger
} from '@morze/ui'
import { NOTE_MAX_IMAGE_BYTES } from '@shared/types'
import { t, type NoteColor } from '@/lib/i18n'
import { toast } from '@/lib/toast'
import {
  BulletListIcon,
  ChecklistIcon,
  ChevronDownIcon,
  CodeBlockIcon,
  CodeIcon,
  HighlighterIcon,
  ImageIcon,
  LinkIcon,
  OrderedListIcon,
  QuoteIcon,
  RedoIcon,
  RuleIcon,
  TextColorIcon,
  UndoIcon
} from '../icons'
import { HIGHLIGHT_COLORS, TEXT_COLORS, markdownOf, noteExtensions, sameColor } from './extensions'

const IMAGE_TYPES = new Set(['image/png', 'image/jpeg', 'image/gif', 'image/webp', 'image/avif'])

const imageFiles = (list: FileList | null | undefined): File[] =>
  [...(list ?? [])].filter((file) => file.type.startsWith('image/'))

interface Props {
  /** Markdown the editor opens with. Read once: remount (key) to load another note. */
  initial: string
  onChange: (markdown: string) => void
  /** Exposes the editor, so the title field can hand focus down with Enter. */
  editorRef?: React.MutableRefObject<Editor | null>
}

export function NoteEditor({ initial, onChange, editorRef }: Props): React.JSX.Element {
  const onChangeRef = useRef(onChange)
  onChangeRef.current = onChange
  const instance = useRef<Editor | null>(null)

  /** Pictures go to main as files; the note links the URL it hands back. */
  const insertImages = async (files: File[], at?: number): Promise<void> => {
    for (const file of files) {
      if (!IMAGE_TYPES.has(file.type) || file.size > NOTE_MAX_IMAGE_BYTES) {
        toast({ title: t().notes.imageFailed, body: t().notes.imageUnsupported, tone: 'warning' })
        continue
      }
      try {
        const bytes = new Uint8Array(await file.arrayBuffer())
        const src = await window.tracker.saveNoteImage(bytes, file.type)
        const editor = instance.current
        if (!editor || editor.isDestroyed) return
        const node = editor.schema.nodes.image.create({ src, alt: '' })
        const { state } = editor
        const from = at ?? state.selection.from
        const tr = state.tr.replaceRangeWith(from, at ?? state.selection.to, node)
        // The caret goes past the picture: left on it, the next keystroke
        // would type over the image instead of after it.
        const after = tr.mapping.map(from)
        tr.setSelection(TextSelection.near(tr.doc.resolve(Math.min(after, tr.doc.content.size))))
        editor.view.dispatch(tr.scrollIntoView())
        editor.commands.focus()
      } catch (err) {
        console.error('[notes] image insert failed:', err)
        toast({ title: t().notes.imageFailed, tone: 'danger' })
      }
    }
  }

  const editor = useEditor({
    extensions: noteExtensions(t().notes.bodyPlaceholder),
    content: initial,
    immediatelyRender: true,
    shouldRerenderOnTransaction: false,
    editorProps: {
      attributes: { class: 'note-doc', spellcheck: 'true' },
      handlePaste: (_view, event) => {
        const files = imageFiles(event.clipboardData?.files)
        if (files.length === 0) return false
        event.preventDefault()
        void insertImages(files)
        return true
      },
      handleDrop: (view, event, _slice, moved) => {
        if (moved) return false
        const dropped = event.dataTransfer?.files
        if (!dropped || dropped.length === 0) return false
        // Any file dropped here is ours to handle: left to the browser, a file
        // dropped on an Electron window navigates the whole app away to it.
        event.preventDefault()
        const files = imageFiles(dropped)
        if (files.length === 0) return true
        const pos = view.posAtCoords({ left: event.clientX, top: event.clientY })?.pos
        void insertImages(files, pos)
        return true
      }
    },
    onUpdate: ({ editor: current }) => onChangeRef.current(markdownOf(current))
  })

  useEffect(() => {
    instance.current = editor
    if (editorRef) editorRef.current = editor
    return () => {
      if (editorRef) editorRef.current = null
    }
  }, [editor, editorRef])

  return (
    <div className="note-editor">
      {editor && <Toolbar editor={editor} onImages={(files) => void insertImages(files)} />}
      <EditorContent editor={editor} className="note-editor__doc scroll-y" />
    </div>
  )
}


// ---------------------------------------------------------------------------
// Toolbar
// ---------------------------------------------------------------------------

/** Mouse-down on a toolbar control must not take the focus — or the text
 *  selection the control is about to act on — away from the document. */
const keepSelection = (e: React.MouseEvent): void => e.preventDefault()

function Toolbar({
  editor,
  onImages
}: {
  editor: Editor
  onImages: (files: File[]) => void
}): React.JSX.Element {
  const fileInput = useRef<HTMLInputElement | null>(null)
  const s = useEditorState({
    editor,
    selector: ({ editor: e }) => ({
      level: ([1, 2, 3] as const).find((level) => e.isActive('heading', { level })) ?? 0,
      bold: e.isActive('bold'),
      italic: e.isActive('italic'),
      underline: e.isActive('underline'),
      strike: e.isActive('strike'),
      code: e.isActive('code'),
      color: (e.getAttributes('textStyle').color as string | undefined) ?? null,
      highlight: (e.getAttributes('highlight').color as string | undefined) ?? null,
      bullet: e.isActive('bulletList'),
      ordered: e.isActive('orderedList'),
      tasks: e.isActive('taskList'),
      quote: e.isActive('blockquote'),
      codeBlock: e.isActive('codeBlock'),
      link: e.isActive('link'),
      canUndo: e.can().undo(),
      canRedo: e.can().redo()
    })
  })
  const n = t().notes
  const chain = (): ReturnType<Editor['chain']> => editor.chain().focus()

  return (
    <div className="note-toolbar" role="toolbar" aria-label={n.toolbarAria}>
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <Button variant="ghost" size="xs" className="note-toolbar__style" onMouseDown={keepSelection}>
            {s.level === 0 ? n.paragraph : n.heading(s.level)}
            <ChevronDownIcon width={14} height={14} />
          </Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="start" onCloseAutoFocus={(e) => e.preventDefault()}>
          <DropdownMenuRadioGroup value={String(s.level)}>
            <DropdownMenuRadioItem value="0" onSelect={() => chain().setParagraph().run()}>
              {n.paragraph}
            </DropdownMenuRadioItem>
            {([1, 2, 3] as const).map((level) => (
              <DropdownMenuRadioItem
                key={level}
                value={String(level)}
                onSelect={() => chain().toggleHeading({ level }).run()}
              >
                {n.heading(level)}
              </DropdownMenuRadioItem>
            ))}
          </DropdownMenuRadioGroup>
        </DropdownMenuContent>
      </DropdownMenu>

      <Separator orientation="vertical" className="note-toolbar__sep" />

      <Mark label={n.bold} keys="⌘B" on={s.bold} toggle={() => chain().toggleBold().run()}>
        <b>B</b>
      </Mark>
      <Mark label={n.italic} keys="⌘I" on={s.italic} toggle={() => chain().toggleItalic().run()}>
        <i>I</i>
      </Mark>
      <Mark label={n.underline} keys="⌘U" on={s.underline} toggle={() => chain().toggleUnderline().run()}>
        <u>U</u>
      </Mark>
      <Mark label={n.strike} keys="⌘⇧S" on={s.strike} toggle={() => chain().toggleStrike().run()}>
        <s>S</s>
      </Mark>
      <Mark label={n.code} keys="⌘E" on={s.code} toggle={() => chain().toggleCode().run()}>
        <CodeIcon width={16} height={16} />
      </Mark>

      <ColorPicker
        label={n.textColor}
        icon={<TextColorIcon width={16} height={16} style={{ color: s.color ?? undefined }} />}
        palette={TEXT_COLORS}
        current={s.color}
        kind="text"
        onPick={(color) => chain().setColor(color).run()}
        onClear={() => chain().unsetColor().run()}
      />
      <ColorPicker
        label={n.highlight}
        icon={
          <HighlighterIcon
            width={16}
            height={16}
            style={{ background: s.highlight ?? undefined, borderRadius: 3 }}
          />
        }
        palette={HIGHLIGHT_COLORS}
        current={s.highlight}
        kind="fill"
        onPick={(color) => chain().setHighlight({ color }).run()}
        onClear={() => chain().unsetHighlight().run()}
      />

      <Separator orientation="vertical" className="note-toolbar__sep" />

      <Mark label={n.bulletList} on={s.bullet} toggle={() => chain().toggleBulletList().run()}>
        <BulletListIcon width={16} height={16} />
      </Mark>
      <Mark label={n.orderedList} on={s.ordered} toggle={() => chain().toggleOrderedList().run()}>
        <OrderedListIcon width={16} height={16} />
      </Mark>
      <Mark label={n.taskList} on={s.tasks} toggle={() => chain().toggleTaskList().run()}>
        <ChecklistIcon width={16} height={16} />
      </Mark>
      <Mark label={n.quote} on={s.quote} toggle={() => chain().toggleBlockquote().run()}>
        <QuoteIcon width={16} height={16} />
      </Mark>
      <Mark label={n.codeBlock} on={s.codeBlock} toggle={() => chain().toggleCodeBlock().run()}>
        <CodeBlockIcon width={16} height={16} />
      </Mark>
      <Action label={n.rule} onClick={() => chain().setHorizontalRule().run()}>
        <RuleIcon width={16} height={16} />
      </Action>

      <Separator orientation="vertical" className="note-toolbar__sep" />

      <LinkPicker editor={editor} active={s.link} />
      <Action label={n.image} onClick={() => fileInput.current?.click()}>
        <ImageIcon width={16} height={16} />
      </Action>
      <input
        ref={fileInput}
        type="file"
        accept="image/png,image/jpeg,image/gif,image/webp,image/avif"
        multiple
        hidden
        onChange={(e) => {
          onImages(imageFiles(e.target.files))
          e.target.value = ''
        }}
      />

      <span className="note-toolbar__spacer" />

      <Action label={n.undo} keys="⌘Z" disabled={!s.canUndo} onClick={() => chain().undo().run()}>
        <UndoIcon width={16} height={16} />
      </Action>
      <Action label={n.redo} keys="⌘⇧Z" disabled={!s.canRedo} onClick={() => chain().redo().run()}>
        <RedoIcon width={16} height={16} />
      </Action>
    </div>
  )
}

function Hint({ label, keys }: { label: string; keys?: string }): React.JSX.Element {
  return (
    <TooltipContent>
      {label}
      {keys && (
        <>
          {' '}
          <Kbd>{keys}</Kbd>
        </>
      )}
    </TooltipContent>
  )
}

/** A formatting that is either on or off where the cursor stands. */
function Mark({
  label,
  keys,
  on,
  toggle,
  children
}: {
  label: string
  keys?: string
  on: boolean
  toggle: () => void
  children: React.ReactNode
}): React.JSX.Element {
  return (
    <Tooltip>
      <TooltipTrigger asChild>
        <Toggle
          size="xs"
          aria-label={label}
          pressed={on}
          onPressedChange={toggle}
          onMouseDown={keepSelection}
        >
          {children}
        </Toggle>
      </TooltipTrigger>
      <Hint label={label} keys={keys} />
    </Tooltip>
  )
}

/** A one-off command: insert, undo. */
function Action({
  label,
  keys,
  disabled,
  onClick,
  children
}: {
  label: string
  keys?: string
  disabled?: boolean
  onClick: () => void
  children: React.ReactNode
}): React.JSX.Element {
  return (
    <Tooltip>
      <TooltipTrigger asChild>
        <Button
          variant="ghost"
          size="icon-xs"
          aria-label={label}
          disabled={disabled}
          onMouseDown={keepSelection}
          onClick={onClick}
        >
          {children}
        </Button>
      </TooltipTrigger>
      <Hint label={label} keys={keys} />
    </Tooltip>
  )
}

function ColorPicker({
  label,
  icon,
  palette,
  current,
  kind,
  onPick,
  onClear
}: {
  label: string
  icon: React.ReactNode
  palette: Record<NoteColor, string>
  current: string | null
  kind: 'text' | 'fill'
  onPick: (color: string) => void
  onClear: () => void
}): React.JSX.Element {
  const [open, setOpen] = useState(false)
  const names = Object.keys(palette) as NoteColor[]
  const value = names.find((name) => sameColor(current, palette[name])) ?? ''

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <Tooltip>
        <TooltipTrigger asChild>
          <PopoverTrigger asChild>
            <Toggle size="xs" aria-label={label} pressed={current !== null} onMouseDown={keepSelection}>
              {icon}
            </Toggle>
          </PopoverTrigger>
        </TooltipTrigger>
        <Hint label={label} />
      </Tooltip>
      <PopoverContent
        align="start"
        className="color-pop"
        onOpenAutoFocus={(e) => e.preventDefault()}
        onCloseAutoFocus={(e) => e.preventDefault()}
      >
        <ToggleGroup
          type="single"
          size="xs"
          appearance="spaced"
          aria-label={label}
          value={value}
          onValueChange={(name) => {
            if (name) onPick(palette[name as NoteColor])
            else onClear()
            setOpen(false)
          }}
        >
          {names.map((name) => (
            <ToggleGroupItem
              key={name}
              value={name}
              aria-label={t().notes.colors[name]}
              title={t().notes.colors[name]}
              onMouseDown={keepSelection}
            >
              <span
                className="color-pop__chip"
                style={kind === 'text' ? { color: palette[name] } : { background: palette[name] }}
              >
                A
              </span>
            </ToggleGroupItem>
          ))}
        </ToggleGroup>
        <Button
          variant="ghost"
          size="xs"
          onMouseDown={keepSelection}
          onClick={() => {
            onClear()
            setOpen(false)
          }}
        >
          {t().notes.noColor}
        </Button>
      </PopoverContent>
    </Popover>
  )
}

function LinkPicker({ editor, active }: { editor: Editor; active: boolean }): React.JSX.Element {
  const [open, setOpen] = useState(false)
  const [href, setHref] = useState('')
  const n = t().notes

  const apply = (event: React.FormEvent): void => {
    event.preventDefault()
    const url = href.trim()
    if (!url) {
      editor.chain().focus().extendMarkRange('link').unsetLink().run()
    } else if (editor.state.selection.empty && !active) {
      // Nothing selected to turn into a link: the address becomes its own text.
      editor
        .chain()
        .focus()
        .insertContent({ type: 'text', text: url, marks: [{ type: 'link', attrs: { href: url } }] })
        .run()
    } else {
      editor.chain().focus().extendMarkRange('link').setLink({ href: url }).run()
    }
    setOpen(false)
  }

  return (
    <Popover
      open={open}
      onOpenChange={(next) => {
        if (next) setHref((editor.getAttributes('link').href as string | undefined) ?? '')
        setOpen(next)
      }}
    >
      <Tooltip>
        <TooltipTrigger asChild>
          <PopoverTrigger asChild>
            <Toggle size="xs" aria-label={n.link} pressed={active} onMouseDown={keepSelection}>
              <LinkIcon width={16} height={16} />
            </Toggle>
          </PopoverTrigger>
        </TooltipTrigger>
        <Hint label={n.link} />
      </Tooltip>
      <PopoverContent align="start" className="link-pop">
        <form onSubmit={apply} className="link-pop__form">
          <Input
            inputSize="sm"
            autoFocus
            value={href}
            placeholder={n.linkPlaceholder}
            aria-label={n.link}
            onChange={(e) => setHref(e.target.value)}
          />
          <Button type="submit" size="sm">
            {n.linkApply}
          </Button>
        </form>
        {active && (
          <Button
            variant="ghost"
            size="xs"
            onClick={() => {
              editor.chain().focus().extendMarkRange('link').unsetLink().run()
              setOpen(false)
            }}
          >
            {n.linkRemove}
          </Button>
        )}
      </PopoverContent>
    </Popover>
  )
}
