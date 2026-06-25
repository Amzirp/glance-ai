import { app, BrowserWindow, globalShortcut, ipcMain, screen, session } from 'electron'
import * as path from 'path'
import { captureScreen } from './capture'
import { askVision } from './llm'
import { getSettings, saveSettings, Settings } from './store'

const isDev = process.env.NODE_ENV === 'development'
const DEV_URL = 'http://localhost:5173'

let overlayWindow: BrowserWindow | null = null
let settingsWindow: BrowserWindow | null = null
let busy = false

function rendererUrl(page: string): string {
  if (isDev) return `${DEV_URL}/${page}.html`
  return `file://${path.join(__dirname, '../../renderer/dist', `${page}.html`)}`
}

function createOverlay(): void {
  const primary = screen.getPrimaryDisplay()
  const width = 460
  const height = 320

  overlayWindow = new BrowserWindow({
    width,
    height,
    x: Math.round(primary.workArea.x + (primary.workArea.width - width) / 2),
    y: primary.workArea.y + 40,
    frame: false,
    transparent: true,
    resizable: false,
    movable: true,
    skipTaskbar: true,
    alwaysOnTop: true,
    focusable: true,
    show: false,
    webPreferences: {
      preload: path.join(__dirname, 'preload.js'),
      contextIsolation: true,
      nodeIntegration: false,
    },
  })

  overlayWindow.setAlwaysOnTop(true, 'screen-saver')
  overlayWindow.setVisibleOnAllWorkspaces(true, { visibleOnFullScreen: true })
  overlayWindow.loadURL(rendererUrl('overlay'))

  overlayWindow.on('closed', () => {
    overlayWindow = null
  })
}

function createSettings(): void {
  if (settingsWindow) {
    settingsWindow.focus()
    return
  }

  settingsWindow = new BrowserWindow({
    width: 720,
    height: 760,
    title: 'GlanceAI',
    backgroundColor: '#0f1117',
    autoHideMenuBar: true,
    webPreferences: {
      preload: path.join(__dirname, 'preload.js'),
      contextIsolation: true,
      nodeIntegration: false,
    },
  })

  settingsWindow.loadURL(rendererUrl('settings'))

  settingsWindow.on('closed', () => {
    settingsWindow = null
  })
}

async function runQuery(question: string): Promise<void> {
  if (busy) return
  busy = true

  const settings = getSettings()

  showOverlay()
  sendOverlay('status', { state: 'capturing' })

  try {
    const image = await captureScreen(settings.maxWidth)
    sendOverlay('status', { state: 'thinking' })
    sendOverlay('answer-start', { question })

    await askVision({
      settings,
      imageDataUrl: image,
      question,
      onToken: (chunk) => sendOverlay('answer-token', { chunk }),
    })

    sendOverlay('answer-done', {})
  } catch (err) {
    sendOverlay('error', { message: (err as Error).message })
  } finally {
    busy = false
  }
}

function showOverlay(): void {
  if (!overlayWindow) createOverlay()
  overlayWindow?.showInactive()
}

function sendOverlay(channel: string, payload: unknown): void {
  overlayWindow?.webContents.send(channel, payload)
}

function registerHotkey(hotkey: string): void {
  globalShortcut.unregisterAll()
  try {
    globalShortcut.register(hotkey, () => runQuery(''))
  } catch {
    // invalid accelerator — ignore
  }
}

function setupIpc(): void {
  ipcMain.handle('settings:get', () => getSettings())

  ipcMain.handle('settings:save', (_e, partial: Partial<Settings>) => {
    const updated = saveSettings(partial)
    if (partial.hotkey) registerHotkey(updated.hotkey)
    if (settingsWindow) {
      overlayWindow?.webContents.send('settings:updated', updated)
    }
    return updated
  })

  ipcMain.on('trigger', (_e, question: string) => {
    runQuery(question || '')
  })

  ipcMain.on('overlay:hide', () => {
    overlayWindow?.hide()
  })

  ipcMain.on('overlay:set-ignore-mouse', (_e, ignore: boolean) => {
    overlayWindow?.setIgnoreMouseEvents(ignore, { forward: true })
  })

  ipcMain.on('open-settings', () => createSettings())
}

app.whenReady().then(() => {
  session.defaultSession.setPermissionRequestHandler((_wc, permission, callback) => {
    callback(permission === 'media')
  })

  setupIpc()
  createOverlay()
  createSettings()
  registerHotkey(getSettings().hotkey)

  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) createSettings()
  })
})

app.on('will-quit', () => {
  globalShortcut.unregisterAll()
})

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') app.quit()
})
