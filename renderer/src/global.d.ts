export interface Settings {
  apiKey: string
  baseUrl: string
  model: string
  triggerWord: string
  hotkey: string
  systemPrompt: string
  voiceEnabled: boolean
  language: string
  maxWidth: number
}

declare global {
  interface Window {
    glance: {
      getSettings: () => Promise<Settings>
      saveSettings: (partial: Partial<Settings>) => Promise<Settings>
      trigger: (question: string) => void
      hideOverlay: () => void
      setIgnoreMouse: (ignore: boolean) => void
      openSettings: () => void
      on: (channel: string, cb: (payload: any) => void) => () => void
    }
    webkitSpeechRecognition: any
    SpeechRecognition: any
  }
}
