import { app, net, protocol } from 'electron'
import { mkdirSync, readdirSync, statSync, unlinkSync, writeFileSync } from 'node:fs'
import { basename, join } from 'node:path'
import { pathToFileURL } from 'node:url'
import { NOTE_MAX_IMAGE_BYTES, NOTE_MEDIA_SCHEME, NOTE_MEDIA_URL } from '../shared/types'

/**
 * Pictures pasted into notes. They are files beside the database rather than
 * data URIs inside the Markdown: a screenshot as base64 is megabytes of text
 * that every keystroke would rewrite. The note links them by a URL on the
 * app's own scheme, which only ever resolves inside this one folder.
 */

const EXTENSIONS: Record<string, string> = {
  'image/png': 'png',
  'image/jpeg': 'jpg',
  'image/gif': 'gif',
  'image/webp': 'webp',
  'image/avif': 'avif'
}

/** A stored file's name: a UUID and a known extension, nothing else. */
const FILE_NAME = /^[0-9a-f-]{36}\.(png|jpg|gif|webp|avif)$/

/** A file not referenced by any note is kept this long before it is swept:
 *  long enough to survive an undo, or a note still waiting on its save. */
const ORPHAN_GRACE_MS = 24 * 60 * 60 * 1000

function mediaDir(): string {
  return join(app.getPath('userData'), 'note-images')
}

/** Must run before `app.ready`: privileges cannot be granted afterwards. */
export function registerMediaScheme(): void {
  protocol.registerSchemesAsPrivileged([
    {
      scheme: NOTE_MEDIA_SCHEME,
      privileges: { standard: true, secure: true, supportFetchAPI: true, stream: true }
    }
  ])
}

export function handleMediaScheme(): void {
  protocol.handle(NOTE_MEDIA_SCHEME, (request) => {
    const url = new URL(request.url)
    const name = basename(decodeURIComponent(url.pathname))
    if (url.host !== 'image' || !FILE_NAME.test(name)) {
      return new Response(null, { status: 404 })
    }
    return net.fetch(pathToFileURL(join(mediaDir(), name)).toString())
  })
}

/** Writes one picture and hands back the URL the note should link. */
export function saveNoteImage(bytes: Uint8Array, mime: string): string {
  const extension = EXTENSIONS[String(mime)]
  if (!extension) throw new Error(`Unsupported image type: ${String(mime)}`)
  if (!(bytes instanceof Uint8Array) || bytes.byteLength === 0) throw new Error('Empty image')
  if (bytes.byteLength > NOTE_MAX_IMAGE_BYTES) throw new Error('Image too large')

  const dir = mediaDir()
  mkdirSync(dir, { recursive: true })
  const name = `${crypto.randomUUID()}.${extension}`
  writeFileSync(join(dir, name), bytes)
  return `${NOTE_MEDIA_URL}${name}`
}

/**
 * Deletes pictures no note links any more — removed from the text, or their
 * note deleted. Run once at launch, when no edit can still be in flight.
 */
export function sweepOrphanImages(bodies: string[]): void {
  const dir = mediaDir()
  let files: string[]
  try {
    files = readdirSync(dir)
  } catch {
    return // nothing pasted yet
  }

  const used = new Set<string>()
  const pattern = /tracker-media:\/\/image\/([0-9a-f-]{36}\.[a-z]+)/g
  for (const body of bodies) {
    for (const match of body.matchAll(pattern)) used.add(match[1])
  }

  const now = Date.now()
  for (const name of files) {
    if (!FILE_NAME.test(name) || used.has(name)) continue
    const path = join(dir, name)
    try {
      if (now - statSync(path).mtimeMs > ORPHAN_GRACE_MS) unlinkSync(path)
    } catch {
      /* a file that cannot be removed now is tried again next launch */
    }
  }
}
