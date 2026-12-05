import { app, BrowserWindow, dialog, ipcMain, Menu, Notification, powerMonitor, shell } from 'electron'
import { join } from 'node:path'
import type {
  ExportOptions,
  ISODate,
  ManualDraft,
  ManualExportOptions,
  Note,
  QueueSnapshot,
  Session,
  Settings,
  Template
} from '../shared/types'
import * as db from './db'
import { runExport, runManualExport } from './export'
import { resolveAppLang } from './lang'
import { handleMediaScheme, registerMediaScheme, saveNoteImage, sweepOrphanImages } from './notes-media'

registerMediaScheme()

/** Matches `--mz-bg` in dark, so the window never flashes white before React paints. */
const WINDOW_BG = '#12101a'

/** The bar's own height, shared with the renderer so the two never disagree. */
const APPBAR_H = 40

/**
 * The app draws its own title bar, so the system one is taken away — but only
 * where the window buttons survive without it. On macOS `hiddenInset` keeps the
 * real traffic lights and floats them over our bar; on Windows the overlay
 * keeps the real minimise/maximise/close. Linux has neither, so it keeps its
 * native frame: a made-up set of buttons is worse than one extra strip.
 */
function titleBarOptions(): Electron.BrowserWindowConstructorOptions {
  if (process.platform === 'darwin') {
    // Centred in a bar of APPBAR_H: the lights are 12px across, so half the
    // bar minus half a light puts them on its middle line.
    return {
      titleBarStyle: 'hiddenInset',
      trafficLightPosition: { x: 20, y: Math.round(APPBAR_H / 2) - 6 }
    }
  }
  if (process.platform === 'win32') {
    return {
      titleBarStyle: 'hidden',
      titleBarOverlay: { color: WINDOW_BG, symbolColor: '#b7b2c4', height: APPBAR_H }
    }
  }
  return {}
}

/**
 * Packaged, `resources/` is copied next to the app by electron-builder; in dev
 * it sits in the repo. Windows and macOS take the icon from the installer
 * metadata, but Linux reads it off the window itself.
 */
function iconPath(): string {
  return app.isPackaged
    ? join(process.resourcesPath, 'icon.png')
    : join(app.getAppPath(), 'resources', 'icon.png')
}

let mainWindow: BrowserWindow | null = null

function createWindow(): void {
  mainWindow = new BrowserWindow({
    width: 1240,
    height: 820,
    minWidth: 960,
    minHeight: 660,
    show: false,
    backgroundColor: WINDOW_BG,
    autoHideMenuBar: true,
    title: 'Time Tracker',
    icon: iconPath(),
    ...titleBarOptions(),
    webPreferences: {
      preload: join(__dirname, '../preload/index.js'),
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: true,
      // Chromium throttles a hidden window's timers to about one per minute.
      // The running clock and the heartbeat both need their real cadence, or a
      // minimised window drifts and its queue saves stop landing.
      backgroundThrottling: false
    }
  })

  mainWindow.on('ready-to-show', () => mainWindow?.show())
  mainWindow.on('closed', () => {
    mainWindow = null
  })

  // Full screen takes the traffic lights away, so the bar drops the gap it was
  // holding for them. Sent rather than guessed: the renderer has no way to see
  // the window's own state.
  const sendFullScreen = (full: boolean): void => {
    if (mainWindow && !mainWindow.isDestroyed()) {
      mainWindow.webContents.send('window:fullscreen', full)
    }
  }
  mainWindow.on('enter-full-screen', () => sendFullScreen(true))
  mainWindow.on('leave-full-screen', () => sendFullScreen(false))

  // External links belong in the browser, never inside the app shell.
  mainWindow.webContents.setWindowOpenHandler(({ url }) => {
    shell.openExternal(url)
    return { action: 'deny' }
  })

  if (process.env['ELECTRON_RENDERER_URL']) {
    mainWindow.loadURL(process.env['ELECTRON_RENDERER_URL'])
  } else {
    mainWindow.loadFile(join(__dirname, '../renderer/index.html'))
  }
}

/**
 * Sleep is rest, not work: a running stretch is credited up to the instant the
 * machine suspended and then paused, so the night never lands in the log. Once
 * the machine is back and its owner is actually in front of it, the renderer
 * picks the stretch up again.
 *
 * Whether the machine slept is decided here, never in the renderer. Chromium
 * throttles a hidden window's timers to about one per minute, so a gap in a
 * renderer heartbeat says only that the window was in the background — reading
 * it as sleep paused the timer whenever the window sat behind another app.
 * `powerMonitor` is the real signal, and the gap backstop below runs on a
 * main-process timer, which keeps its cadence.
 */
const POWER_BEAT_MS = 5_000
/** Far above any scheduling jitter a 5-second main-process timer can show. */
const POWER_GAP_MS = 90_000

function watchPower(): void {
  let lastBeat = Date.now()
  let suspendedAt: number | null = null
  // Locked at the moment of sleep means nobody is working yet on wake: the
  // restart waits for the unlock. Where the screen does not lock, `resume` is
  // already the moment the machine came back to its owner.
  let locked = false
  let wakePending = false

  const send = (channel: string, ...args: unknown[]): void => {
    if (mainWindow && !mainWindow.isDestroyed()) mainWindow.webContents.send(channel, ...args)
  }

  /** `at` is the last instant the machine was known awake. */
  const slept = (at: number): void => send('power:slept', at)

  /** The machine is back AND its owner is at it: safe to run the clock again. */
  const awake = (): void => {
    wakePending = false
    send('power:awake')
  }

  powerMonitor.on('lock-screen', () => {
    locked = true
  })

  powerMonitor.on('unlock-screen', () => {
    locked = false
    if (wakePending) awake()
  })

  powerMonitor.on('suspend', () => {
    suspendedAt = Date.now()
    lastBeat = suspendedAt
    slept(suspendedAt)
  })

  // The renderer can be frozen when `suspend` goes out. Repeating the true
  // suspend time on resume is idempotent: it banks at the same instant, and is
  // a no-op once the stretch is already paused.
  powerMonitor.on('resume', () => {
    lastBeat = Date.now()
    if (suspendedAt !== null) {
      slept(suspendedAt)
      suspendedAt = null
    }
    if (locked) wakePending = true
    else awake()
  })

  // Backstop for a suspend that was never delivered, or a hard freeze of the
  // whole process: either way the time in the gap was not work. Noticing the
  // gap at all means the machine is already running again.
  setInterval(() => {
    const at = Date.now()
    const previous = lastBeat
    lastBeat = at
    if (at - previous <= POWER_GAP_MS) return
    slept(previous)
    if (locked) wakePending = true
    else awake()
  }, POWER_BEAT_MS).unref()
}

const MENU_LABELS = {
  ru: { file: 'Файл', showData: 'Показать файл данных', view: 'Вид' },
  en: { file: 'File', showData: 'Show data file', view: 'View' }
}

function buildMenu(lang: 'ru' | 'en'): void {
  const labels = MENU_LABELS[lang]
  const isMac = process.platform === 'darwin'
  Menu.setApplicationMenu(
    Menu.buildFromTemplate([
      ...(isMac ? [{ role: 'appMenu' as const }] : []),
      {
        label: labels.file,
        submenu: [
          {
            label: labels.showData,
            click: () => shell.showItemInFolder(db.dbFilePath())
          },
          { type: 'separator' as const },
          isMac ? { role: 'close' as const } : { role: 'quit' as const }
        ]
      },
      { role: 'editMenu' },
      {
        label: labels.view,
        submenu: [
          { role: 'reload' as const },
          { role: 'toggleDevTools' as const },
          { type: 'separator' as const },
          { role: 'resetZoom' as const },
          { role: 'zoomIn' as const },
          { role: 'zoomOut' as const },
          { type: 'separator' as const },
          { role: 'togglefullscreen' as const }
        ]
      }
    ])
  )
}

// A second copy would open the same database, and every queue save is a full
// rewrite — two instances would silently clobber each other's queue. The lock
// makes a second launch hand over to the running window instead.
const hasLock = app.requestSingleInstanceLock()
if (!hasLock) {
  app.quit()
}

app.on('second-instance', () => {
  if (!mainWindow) return
  if (mainWindow.isMinimized()) mainWindow.restore()
  mainWindow.show()
  mainWindow.focus()
})

app.whenReady().then(() => {
  // `ready` can still fire on the losing instance while quit() is in flight;
  // it must not touch the database or open a window on its way out.
  if (!hasLock) return
  try {
    db.open()
  } catch (err) {
    // A dead database with no window reads as "the app is broken"; say why.
    dialog.showErrorBox(
      'Time Tracker',
      `Не удалось открыть базу данных:\n${err instanceof Error ? err.message : String(err)}`
    )
    app.quit()
    return
  }
  buildMenu(resolveAppLang(db.languageSetting()))
  handleMediaScheme()
  try {
    sweepOrphanImages(db.noteBodies())
  } catch (err) {
    console.error('[notes] image sweep failed:', err)
  }

  ipcMain.handle('data:load', () => db.loadState())
  ipcMain.handle('data:path', () => db.dbFilePath())
  ipcMain.handle('templates:save', (_e, templates: Template[]) => db.saveTemplates(templates))
  ipcMain.handle('queue:save', (_e, snapshot: QueueSnapshot) => db.saveQueue(snapshot))
  ipcMain.handle('settings:save', (_e, settings: Settings) => {
    const before = resolveAppLang(db.languageSetting())
    db.saveSettings(settings)
    const after = resolveAppLang(settings.language)
    if (after !== before) buildMenu(after)
  })
  ipcMain.handle('session:add', (_e, session: Session) => db.addSession(session))
  ipcMain.handle('stats:days', (_e, dates: ISODate[]) => db.statsFor(dates))
  ipcMain.handle('stats:streak', (_e, today: ISODate) => db.streak(today))
  ipcMain.handle('export:inventory', (_e, range: { from: ISODate; to: ISODate }) =>
    db.exportInventory(range.from, range.to)
  )
  ipcMain.handle('export:run', (_e, options: ExportOptions) => runExport(mainWindow, options))
  ipcMain.handle('manual:load', () => db.loadManualDraft())
  ipcMain.handle('manual:save', (_e, draft: ManualDraft) => db.saveManualDraft(draft))
  ipcMain.handle('manual:list', () => db.manualReports())
  ipcMain.handle('manual:open', (_e, id: string) => db.manualReport(String(id)))
  ipcMain.handle('manual:store', (_e, draft: ManualDraft) => db.storeManualReport(draft))
  ipcMain.handle('manual:delete', (_e, id: string) => db.deleteManualReport(String(id)))
  ipcMain.handle('export:manual', (_e, options: ManualExportOptions) =>
    runManualExport(mainWindow, options)
  )
  ipcMain.handle('notes:list', () => db.notes())
  ipcMain.handle('notes:save', (_e, note: Note) => db.saveNote(note))
  ipcMain.handle('notes:delete', (_e, id: string) => db.deleteNote(String(id)))
  ipcMain.handle('notes:image', (_e, p: { bytes: Uint8Array; mime: string }) =>
    saveNoteImage(p?.bytes, p?.mime)
  )
  ipcMain.handle('sessions:deleteTask', (_e, p: { from: ISODate; to: ISODate; key: string }) =>
    db.deleteTaskSessions(p.from, p.to, p.key)
  )
  // `ipcMain.on` throws crash the whole main process, unlike `handle`;
  // these three take renderer input, so they check it instead of trusting it.
  ipcMain.on('reveal:path', (_e, path: string) => {
    if (typeof path === 'string' && path) shell.showItemInFolder(path)
  })

  ipcMain.on('notify', (_event, payload: { title: string; body: string }) => {
    if (!Notification.isSupported() || !payload) return
    new Notification({ title: String(payload.title), body: String(payload.body), silent: false }).show()
  })

  /** Nudge the window when a task finishes while the app is in the background. */
  ipcMain.on('window:attention', () => {
    if (!mainWindow || mainWindow.isDestroyed() || mainWindow.isFocused()) return
    mainWindow.flashFrame(true)
    if (process.platform === 'darwin') app.dock?.bounce('informational')
  })

  createWindow()
  watchPower()

  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) createWindow()
  })
})

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') app.quit()
})

// Checkpoints the WAL and releases the file handle instead of leaving it to the
// OS, so the next launch never has to recover a journal.
app.on('will-quit', () => db.close())
