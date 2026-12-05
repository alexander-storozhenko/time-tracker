import type { AnyExtension, Editor } from '@tiptap/core'
import StarterKit from '@tiptap/starter-kit'
import Image from '@tiptap/extension-image'
import Highlight from '@tiptap/extension-highlight'
import { Color, TextStyle } from '@tiptap/extension-text-style'
import { TaskItem, TaskList } from '@tiptap/extension-list'
import { Placeholder } from '@tiptap/extensions'
import { Markdown } from 'tiptap-markdown'
import type { NoteColor } from '@/lib/i18n'

/**
 * Text colours: mid tones, so the same value reads on the dark glass and on
 * the light one — the note is stored once and shown under either theme.
 */
export const TEXT_COLORS: Record<NoteColor, string> = {
  red: '#e5484d',
  orange: '#f76b15',
  yellow: '#d6a10b',
  green: '#30a46c',
  teal: '#12a594',
  blue: '#3e8ef7',
  purple: '#8e4ec6',
  pink: '#d6409f',
  gray: '#8b8d98'
}

/** Highlights are translucent, so the text over them keeps its own colour
 *  and contrast in both themes. */
export const HIGHLIGHT_COLORS: Record<NoteColor, string> = {
  red: 'rgba(229, 72, 77, 0.32)',
  orange: 'rgba(247, 107, 21, 0.32)',
  yellow: 'rgba(250, 204, 21, 0.4)',
  green: 'rgba(48, 164, 108, 0.32)',
  teal: 'rgba(18, 165, 148, 0.32)',
  blue: 'rgba(62, 142, 247, 0.32)',
  purple: 'rgba(142, 78, 198, 0.32)',
  pink: 'rgba(214, 64, 159, 0.32)',
  gray: 'rgba(139, 141, 152, 0.32)'
}

const attr = (value: unknown): string =>
  String(value ?? '')
    .replace(/&/g, '&amp;')
    .replace(/"/g, '&quot;')
    .replace(/</g, '&lt;')

interface SerializerState {
  write: (text: string) => void
  esc: (text: string) => string
  closeBlock: (node: unknown) => void
}

/**
 * Markdown has no way to say how wide a picture is. A resized image is written
 * as an `<img width>` tag — which every Markdown renderer passes through — and
 * an untouched one as plain `![](…)`. Height is never stored: the picture keeps
 * its own aspect ratio from the width alone.
 */
const NoteImage = Image.extend({
  addStorage() {
    return {
      markdown: {
        serialize(state: SerializerState, node: { attrs: Record<string, unknown> }) {
          const { src, alt, title } = node.attrs
          const width = Math.round(Number(node.attrs.width))
          if (Number.isFinite(width) && width > 0) {
            state.write(`<img src="${attr(src)}" alt="${attr(alt)}" width="${width}">`)
          } else {
            const caption = title ? ` "${String(title).replace(/"/g, '\\"')}"` : ''
            state.write(`![${state.esc(String(alt ?? ''))}](${String(src ?? '')}${caption})`)
          }
          state.closeBlock(node)
        },
        parse: {}
      }
    }
  }
})

export function noteExtensions(placeholder: string): AnyExtension[] {
  return [
    StarterKit.configure({
      heading: { levels: [1, 2, 3] },
      link: { openOnClick: true, autolink: true, defaultProtocol: 'https' }
    }),
    TextStyle,
    Color,
    Highlight.configure({ multicolor: true }),
    NoteImage.configure({
      allowBase64: true,
      resize: {
        enabled: true,
        directions: ['left', 'right', 'bottom-left', 'bottom-right'],
        minWidth: 48,
        minHeight: 24,
        alwaysPreserveAspectRatio: true
      }
    }),
    TaskList,
    TaskItem.configure({ nested: true }),
    Placeholder.configure({ placeholder }),
    Markdown.configure({
      html: true,
      tightLists: true,
      bulletListMarker: '-',
      linkify: true,
      breaks: true,
      // Markdown pasted as text becomes formatting, not literal asterisks.
      transformPastedText: true,
      transformCopiedText: false
    })
  ]
}

/** The document as Markdown — what is stored. */
export function markdownOf(editor: Editor): string {
  const storage = editor.storage as unknown as { markdown: { getMarkdown: () => string } }
  return storage.markdown.getMarkdown()
}

/** `#3e8ef7` and `rgb(62, 142, 247)` are one colour: a stored note comes back
 *  from the DOM in the second spelling. */
export function sameColor(a: string | null, b: string): boolean {
  if (a === null) return false
  const norm = (value: string): string => {
    const hex = /^#([0-9a-f]{6})$/i.exec(value.trim())
    if (hex) {
      const n = parseInt(hex[1], 16)
      return `rgb(${(n >> 16) & 255},${(n >> 8) & 255},${n & 255})`
    }
    return value.replace(/\s+/g, '').toLowerCase()
  }
  return norm(a) === norm(b)
}
