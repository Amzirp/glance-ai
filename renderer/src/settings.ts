import type { Settings } from './global'

const { glance } = window

const fields = {
  apiKey: el<HTMLInputElement>('apiKey'),
  baseUrl: el<HTMLInputElement>('baseUrl'),
  model: el<HTMLInputElement>('model'),
  triggerWord: el<HTMLInputElement>('triggerWord'),
  hotkey: el<HTMLInputElement>('hotkey'),
  systemPrompt: el<HTMLTextAreaElement>('systemPrompt'),
  voiceEnabled: el<HTMLInputElement>('voiceEnabled'),
  language: el<HTMLSelectElement>('language'),
  maxWidth: el<HTMLInputElement>('maxWidth'),
}

const saveBtn = el<HTMLButtonElement>('save-btn')
const testBtn = el<HTMLButtonElement>('test-btn')
const saveStatus = el<HTMLSpanElement>('save-status')
const heard = el<HTMLDivElement>('heard')
const listenPill = el<HTMLDivElement>('listen-pill')
const listenLabel = el<HTMLSpanElement>('listen-label')
const modelChips = el<HTMLDivElement>('model-chips')

const SUGGESTED_MODELS = [
  'google/gemini-2.0-flash-001',
  'openai/gpt-4o',
  'openai/gpt-4o-mini',
  'anthropic/claude-3.5-sonnet',
  'qwen/qwen2.5-vl-72b-instruct',
]

function el<T extends HTMLElement>(id: string): T {
  return document.getElementById(id) as T
}

SUGGESTED_MODELS.forEach((m) => {
  const chip = document.createElement('button')
  chip.className = 'chip'
  chip.textContent = m
  chip.addEventListener('click', () => {
    fields.model.value = m
  })
  modelChips.appendChild(chip)
})

async function load(): Promise<void> {
  const s = await glance.getSettings()
  fields.apiKey.value = s.apiKey
  fields.baseUrl.value = s.baseUrl
  fields.model.value = s.model
  fields.triggerWord.value = s.triggerWord
  fields.hotkey.value = s.hotkey
  fields.systemPrompt.value = s.systemPrompt
  fields.voiceEnabled.checked = s.voiceEnabled
  fields.language.value = s.language
  fields.maxWidth.value = String(s.maxWidth)

  applyVoice(s)
}

function collect(): Partial<Settings> {
  return {
    apiKey: fields.apiKey.value.trim(),
    baseUrl: fields.baseUrl.value.trim(),
    model: fields.model.value.trim(),
    triggerWord: fields.triggerWord.value.trim().toLowerCase(),
    hotkey: fields.hotkey.value.trim(),
    systemPrompt: fields.systemPrompt.value.trim(),
    voiceEnabled: fields.voiceEnabled.checked,
    language: fields.language.value,
    maxWidth: parseInt(fields.maxWidth.value) || 1600,
  }
}

async function save(): Promise<void> {
  const updated = await glance.saveSettings(collect())
  saveStatus.textContent = '✓ saved'
  setTimeout(() => (saveStatus.textContent = ''), 1800)
  applyVoice(updated)
}

saveBtn.addEventListener('click', save)
testBtn.addEventListener('click', () => glance.trigger(''))

// ---- voice trigger (Web Speech API) ----

let recognition: any = null
let recognizing = false

function applyVoice(s: Settings): void {
  if (s.voiceEnabled) startVoice(s.triggerWord, s.language)
  else stopVoice()
}

function startVoice(trigger: string, lang: string): void {
  const SR = window.SpeechRecognition || window.webkitSpeechRecognition
  if (!SR) {
    listenLabel.textContent = 'voice unsupported'
    return
  }

  stopVoice()

  recognition = new SR()
  recognition.continuous = true
  recognition.interimResults = true
  recognition.lang = lang

  recognition.onstart = () => {
    recognizing = true
    listenPill.classList.add('active')
    listenLabel.textContent = `listening · "${trigger}"`
  }

  recognition.onresult = (event: any) => {
    let transcript = ''
    for (let i = event.resultIndex; i < event.results.length; i++) {
      transcript += event.results[i][0].transcript
    }
    transcript = transcript.toLowerCase().trim()
    heard.textContent = transcript ? `heard: ${transcript}` : ''

    if (transcript.includes(trigger)) {
      const after = transcript.split(trigger).pop()?.trim() ?? ''
      heard.textContent = `triggered → ${after || '(screen question)'}`
      heard.classList.add('hit')
      glance.trigger(after)
      restart()
      setTimeout(() => heard.classList.remove('hit'), 1500)
    }
  }

  recognition.onerror = (e: any) => {
    if (e.error === 'not-allowed') {
      listenLabel.textContent = 'mic blocked'
      listenPill.classList.remove('active')
    }
  }

  recognition.onend = () => {
    if (recognizing) {
      try { recognition.start() } catch { /* already started */ }
    }
  }

  try {
    recognition.start()
  } catch {
    /* will retry on end */
  }
}

function restart(): void {
  if (!recognition) return
  try {
    recognition.stop()
  } catch { /* noop */ }
}

function stopVoice(): void {
  recognizing = false
  listenPill.classList.remove('active')
  listenLabel.textContent = 'voice off'
  if (recognition) {
    try { recognition.stop() } catch { /* noop */ }
    recognition = null
  }
}

load()
