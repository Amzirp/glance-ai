import Store from 'electron-store'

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

const defaults: Settings = {
  apiKey: '',
  baseUrl: 'https://openrouter.ai/api/v1',
  model: 'google/gemini-2.0-flash-001',
  triggerWord: 'oracle',
  hotkey: 'CommandOrControl+Shift+Space',
  systemPrompt:
    'You are a screen assistant. The user has captured their screen. ' +
    'Identify the main question, task, or problem visible on the screen and answer it directly and concisely. ' +
    'If it is a multiple-choice question, state the correct option and a one-line reason. ' +
    'If it is code, explain or fix it. Be brief — a few sentences at most.',
  voiceEnabled: true,
  language: 'en-US',
  maxWidth: 1600,
}

const store = new Store<Settings>({ defaults, name: 'glance-ai-settings' })

export function getSettings(): Settings {
  return store.store
}

export function saveSettings(partial: Partial<Settings>): Settings {
  for (const [key, value] of Object.entries(partial)) {
    store.set(key as keyof Settings, value as never)
  }
  return store.store
}

export function get<K extends keyof Settings>(key: K): Settings[K] {
  return store.get(key)
}
