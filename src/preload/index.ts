import { contextBridge, ipcRenderer } from 'electron'
import type {
  DayStats,
  ExportInventory,
  ExportOptions,
  ExportResult,
  ISODate,
  ManualDraft,
  ManualExportOptions,
  ManualReport,
  ManualReportSummary,
  Note,
  PersistedState,
  QueueSnapshot,
  Session,
  Settings,
  Template
} from '../shared/types'

/**
 * The renderer's entire privileged surface. Writes are split per table so a
 * heartbeat every five seconds touches the queue only, and never rewrites the
 * session log along with it.
 */
const api = {
  load: (): Promise<PersistedState> => ipcRenderer.invoke('data:load'),
  dataPath: (): Promise<string> => ipcRenderer.invoke('data:path'),
  saveTemplates: (templates: Template[]): Promise<void> =>
    ipcRenderer.invoke('templates:save', templates),
  saveQueue: (snapshot: QueueSnapshot): Promise<void> => ipcRenderer.invoke('queue:save', snapshot),
  saveSettings: (settings: Settings): Promise<void> =>
    ipcRenderer.invoke('settings:save', settings),
  addSession: (session: Session): Promise<void> => ipcRenderer.invoke('session:add', session),
  dayStats: (dates: ISODate[]): Promise<Record<ISODate, DayStats>> =>
    ipcRenderer.invoke('stats:days', dates),
  streak: (today: ISODate): Promise<number> => ipcRenderer.invoke('stats:streak', today),
  exportInventory: (from: ISODate, to: ISODate): Promise<ExportInventory> =>
    ipcRenderer.invoke('export:inventory', { from, to }),
  runExport: (options: ExportOptions): Promise<ExportResult> =>
    ipcRenderer.invoke('export:run', options),
  /** Hand-written reports: their own store, never the session log. `manual:load`
   *  and `manual:save` carry the one draft the dialog is holding; the rest are
   *  the library of documents saved under a name. */
  loadManual: (): Promise<ManualDraft> => ipcRenderer.invoke('manual:load'),
  saveManual: (draft: ManualDraft): Promise<void> => ipcRenderer.invoke('manual:save', draft),
  listManualReports: (): Promise<ManualReportSummary[]> => ipcRenderer.invoke('manual:list'),
  openManualReport: (id: string): Promise<ManualReport | null> =>
    ipcRenderer.invoke('manual:open', id),
  storeManualReport: (draft: ManualDraft): Promise<ManualReport> =>
    ipcRenderer.invoke('manual:store', draft),
  deleteManualReport: (id: string): Promise<void> => ipcRenderer.invoke('manual:delete', id),
  runManualExport: (options: ManualExportOptions): Promise<ExportResult> =>
    ipcRenderer.invoke('export:manual', options),
  /** Notes: Markdown documents, saved whole; pictures go in as files and come
   *  back as a `tracker-media://` URL to put in the text. */
  listNotes: (): Promise<Note[]> => ipcRenderer.invoke('notes:list'),
  saveNote: (note: Note): Promise<void> => ipcRenderer.invoke('notes:save', note),
  deleteNote: (id: string): Promise<void> => ipcRenderer.invoke('notes:delete', id),
  saveNoteImage: (bytes: Uint8Array, mime: string): Promise<string> =>
    ipcRenderer.invoke('notes:image', { bytes, mime }),
  deleteTaskSessions: (from: ISODate, to: ISODate, key: string): Promise<number> =>
    ipcRenderer.invoke('sessions:deleteTask', { from, to, key }),
  revealPath: (path: string): void => ipcRenderer.send('reveal:path', path),
  notify: (title: string, body: string): void => ipcRenderer.send('notify', { title, body }),
  requestAttention: (): void => ipcRenderer.send('window:attention'),
  /**
   * Fires when main has established that the machine slept — on suspend, on
   * resume, or from its own heartbeat gap. `at` is the last instant the machine
   * was known awake, which is where a running stretch must be cut. May repeat
   * for one sleep; acting on it twice banks the same instant, so it is a no-op.
   * Returns an unsubscribe.
   */
  onPowerSlept: (listener: (at: number) => void): (() => void) => {
    const handler = (_e: unknown, at: number): void => listener(at)
    ipcRenderer.on('power:slept', handler)
    return () => {
      ipcRenderer.removeListener('power:slept', handler)
    }
  },
  /**
   * Fires when the machine is back from sleep AND its owner is at it — after
   * the unlock, where sleeping locked the screen. Always follows the
   * `power:slept` for that sleep. Returns an unsubscribe.
   */
  onPowerAwake: (listener: () => void): (() => void) => {
    const handler = (): void => listener()
    ipcRenderer.on('power:awake', handler)
    return () => {
      ipcRenderer.removeListener('power:awake', handler)
    }
  },
  /**
   * Whether the window's own buttons float over the app's title bar, and so
   * whether that bar has to keep a gap clear on the left for them. True on
   * macOS, where `hiddenInset` leaves the real traffic lights in place.
   */
  overlayControls: process.platform === 'darwin',
  /** The same on the right: Windows' overlay keeps minimise/maximise/close there. */
  overlayControlsEnd: process.platform === 'win32',
  /** Fires when the window enters or leaves full screen; returns an unsubscribe. */
  onFullScreenChange: (listener: (full: boolean) => void): (() => void) => {
    const handler = (_e: unknown, full: boolean): void => listener(full)
    ipcRenderer.on('window:fullscreen', handler)
    return () => {
      ipcRenderer.removeListener('window:fullscreen', handler)
    }
  }
}

contextBridge.exposeInMainWorld('tracker', api)

export type TrackerApi = typeof api
