import { contextBridge, ipcRenderer } from 'electron'

type Listener = (payload: any) => void

contextBridge.exposeInMainWorld('glance', {
  getSettings: () => ipcRenderer.invoke('settings:get'),
  saveSettings: (partial: unknown) => ipcRenderer.invoke('settings:save', partial),

  trigger: (question: string) => ipcRenderer.send('trigger', question),
  hideOverlay: () => ipcRenderer.send('overlay:hide'),
  setIgnoreMouse: (ignore: boolean) => ipcRenderer.send('overlay:set-ignore-mouse', ignore),
  openSettings: () => ipcRenderer.send('open-settings'),

  on: (channel: string, cb: Listener) => {
    const handler = (_e: unknown, payload: any) => cb(payload)
    ipcRenderer.on(channel, handler)
    return () => ipcRenderer.removeListener(channel, handler)
  },
})
