import { useEffect, useRef, useState } from 'react'
import { EditorContent, useEditor, useEditorState, type Editor } from '@tiptap/react'
import { TextSelection } from '@tiptap/pm/state'
import {
  Button,
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
  Input,
  Popover,
  PopoverContent,
  PopoverTrigger,
  Tooltip,
  TooltipContent,
  TooltipTrigger
} from '@morze/ui'
import { NOTE_MAX_IMAGE_BYTES } from '@shared/types'
import { t, type NoteColor } from '@/lib/i18n'
import { toast } from '@/lib/toast'
import {
  BulletListIcon,
  CheckIcon,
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
          <button type="button" className="tb-select" onMouseDown={(e) => e.preventDefault()}>
            <span>{s.level === 0 ? n.paragraph : n.heading(s.level)}</span>
            <ChevronDownIcon width={14} height={14} />
          </button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="start" onCloseAutoFocus={(e) => e.preventDefault()}>
          <DropdownMenuItem onSelect={() => chain().setParagraph().run()}>
            <span className="tb-menu-check">{s.level === 0 && <CheckIcon width={14} height={14} />}</span>
            {n.paragraph}
          </DropdownMenuItem>
          {([1, 2, 3] as const).map((level) => (
            <DropdownMenuItem key={level} onSelect={() => chain().toggleHeading({ level }).run()}>
              <span className="tb-menu-check">
                {s.level === level && <CheckIcon width={14} height={14} />}
              </span>
              <span className={`tb-menu-h tb-menu-h--${level}`}>{n.heading(level)}</span>
            </DropdownMenuItem>
          ))}
        </DropdownMenuContent>
      </DropdownMenu>

      <span className="tb-sep" aria-hidden="true" />

      <Tb label={n.bold} keys="⌘B" active={s.bold} onClick={() => chain().toggleBold().run()}>
        <b className="tb-glyph">B</b>
      </Tb>
      <Tb label={n.italic} keys="⌘I" active={s.italic} onClick={() => chain().toggleItalic().run()}>
        <i className="tb-glyph tb-glyph--serif">I</i>
      </Tb>
      <Tb
        label={n.underline}
        keys="⌘U"
        active={s.underline}
        onClick={() => chain().toggleUnderline().run()}
      >
        <u className="tb-glyph">U</u>
      </Tb>
      <Tb label={n.strike} keys="⌘⇧S" active={s.strike} onClick={() => chain().toggleStrike().run()}>
        <s className="tb-glyph">S</s>
      </Tb>
      <Tb label={n.code} keys="⌘E" active={s.code} onClick={() => chain().toggleCode().run()}>
        <CodeIcon width={16} height={16} />
      </Tb>

      <ColorPicker
        label={n.textColor}
        icon={<TextColorIcon width={16} height={16} style={{ color: s.color ?? undefined }} />}
        palette={TEXT_COLORS}
        current={s.color}
        swatch="text"
        onPick={(color) => chain().setColor(color).run()}
        onClear={() => chain().unsetColor().run()}
      />
      <ColorPicker
        label={n.highlight}
        icon={<HighlighterIcon width={16} height={16} />}
        indicator={s.highlight}
        palette={HIGHLIGHT_COLORS}
        current={s.highlight}
        swatch="fill"
        onPick={(color) => chain().setHighlight({ color }).run()}
        onClear={() => chain().unsetHighlight().run()}
      />

      <span className="tb-sep" aria-hidden="true" />

      <Tb label={n.bulletList} active={s.bullet} onClick={() => chain().toggleBulletList().run()}>
        <BulletListIcon width={16} height={16} />
      </Tb>
      <Tb label={n.orderedList} active={s.ordered} onClick={() => chain().toggleOrderedList().run()}>
        <OrderedListIcon width={16} height={16} />
      </Tb>
      <Tb label={n.taskList} active={s.tasks} onClick={() => chain().toggleTaskList().run()}>
        <ChecklistIcon width={16} height={16} />
      </Tb>
      <Tb label={n.quote} active={s.quote} onClick={() => chain().toggleBlockquote().run()}>
        <QuoteIcon width={16} height={16} />
      </Tb>
      <Tb label={n.codeBlock} active={s.codeBlock} onClick={() => chain().toggleCodeBlock().run()}>
        <CodeBlockIcon width={16} height={16} />
      </Tb>
      <Tb label={n.rule} onClick={() => chain().setHorizontalRule().run()}>
        <RuleIcon width={16} height={16} />
      </Tb>

      <span className="tb-sep" aria-hidden="true" />

      <LinkPicker editor={editor} active={s.link} />
      <Tb label={n.image} onClick={() => fileInput.current?.click()}>
        <ImageIcon width={16} height={16} />
      </Tb>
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

      <span className="tb-spacer" />

      <Tb label={n.undo} keys="⌘Z" disabled={!s.canUndo} onClick={() => chain().undo().run()}>
        <UndoIcon width={16} height={16} />
      </Tb>
      <Tb label={n.redo} keys="⌘⇧Z" disabled={!s.canRedo} onClick={() => chain().redo().run()}>
        <RedoIcon width={16} height={16} />
      </Tb>
    </div>
  )
}

/** One toolbar button. Mouse-down is swallowed so the text keeps its selection. */
function Tb({
  label,
  keys,
  active,
  disabled,
  onClick,
  children
}: {
  label: string
  keys?: string
  active?: boolean
  disabled?: boolean
  onClick: () => void
  children: React.ReactNode
}): React.JSX.Element {
  return (
    <Tooltip>
      <TooltipTrigger asChild>
        <button
          type="button"
          className="tb-btn"
          aria-label={label}
          aria-pressed={active === undefined ? undefined : active}
          disabled={disabled}
          onMouseDown={(e) => e.preventDefault()}
          onClick={onClick}
        >
          {children}
        </button>
      </TooltipTrigger>
      <TooltipContent>
        {label}
        {keys && <span className="tb-keys"> · {keys}</span>}
      </TooltipContent>
    </Tooltip>
  )
}

function ColorPicker({
  label,
  icon,
  indicator,
  palette,
  current,
  swatch,
  onPick,
  onClear
}: {
  label: string
  icon: React.ReactNode
  /** A colour bar under the icon, for the highlight that has no coloured glyph. */
  indicator?: string | null
  palette: Record<NoteColor, string>
  current: string | null
  swatch: 'text' | 'fill'
  onPick: (color: string) => void
  onClear: () => void
}): React.JSX.Element {
  const [open, setOpen] = useState(false)
  const pick = (action: () => void): void => {
    action()
    setOpen(false)
  }
  return (
    <Popover open={open} onOpenChange={setOpen}>
      <Tooltip>
        <TooltipTrigger asChild>
          <PopoverTrigger asChild>
            <button
              type="button"
              className="tb-btn tb-btn--color"
              aria-label={label}
              aria-pressed={current !== null}
              onMouseDown={(e) => e.preventDefault()}
            >
              {icon}
              {indicator !== undefined && (
                <i className="tb-btn__bar" style={{ background: indicator ?? 'transparent' }} />
              )}
            </button>
          </PopoverTrigger>
        </TooltipTrigger>
        <TooltipContent>{label}</TooltipContent>
      </Tooltip>
      <PopoverContent
        className="color-pop"
        align="start"
        onOpenAutoFocus={(e) => e.preventDefault()}
        onCloseAutoFocus={(e) => e.preventDefault()}
      >
        <div className="color-pop__grid" role="group" aria-label={label}>
          {(Object.keys(palette) as NoteColor[]).map((name) => (
            <button
              key={name}
              type="button"
              className={`color-swatch color-swatch--${swatch}`}
              style={{ ['--swatch' as string]: palette[name] }}
              aria-label={t().notes.colors[name]}
              title={t().notes.colors[name]}
              aria-pressed={sameColor(current, palette[name])}
              onMouseDown={(e) => e.preventDefault()}
              onClick={() => pick(() => onPick(palette[name]))}
            >
              {swatch === 'text' ? 'A' : ''}
            </button>
          ))}
        </div>
        <Button
          variant="ghost"
          size="xs"
          className="color-pop__clear"
          onMouseDown={(e) => e.preventDefault()}
          onClick={() => pick(onClear)}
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
            <button
              type="button"
              className="tb-btn"
              aria-label={n.link}
              aria-pressed={active}
              onMouseDown={(e) => e.preventDefault()}
            >
              <LinkIcon width={16} height={16} />
            </button>
          </PopoverTrigger>
        </TooltipTrigger>
        <TooltipContent>{n.link}</TooltipContent>
      </Tooltip>
      <PopoverContent className="link-pop" align="start">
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
