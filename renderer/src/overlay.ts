const dot = document.getElementById('status-dot')!
const statusLine = document.getElementById('status-line')!
const answerEl = document.getElementById('answer')!
const askInput = document.getElementById('ask-input') as HTMLInputElement
const askBtn = document.getElementById('ask-btn')!
const hideBtn = document.getElementById('hide-btn')!
const settingsBtn = document.getElementById('settings-btn')!

const { glance } = window

function setStatus(state: string, text: string): void {
  dot.className = `dot ${state}`
  statusLine.textContent = text
}

function renderAnswer(raw: string, streaming: boolean): void {
  const escaped = raw
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/`([^`]+)`/g, '<code>$1</code>')
    .replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>')
  answerEl.innerHTML = escaped
  answerEl.className = streaming ? 'answer cursor' : 'answer'
  answerEl.scrollIntoView({ block: 'end' })
}

let current = ''

glance.on('status', ({ state }: { state: string }) => {
  if (state === 'capturing') setStatus('capturing', 'capturing screen…')
  else if (state === 'thinking') setStatus('thinking', 'reading the screen…')
})

glance.on('answer-start', ({ question }: { question: string }) => {
  current = ''
  answerEl.innerHTML = ''
  setStatus('thinking', question ? `q: ${question}` : 'analysing…')
})

glance.on('answer-token', ({ chunk }: { chunk: string }) => {
  current += chunk
  renderAnswer(current, true)
})

glance.on('answer-done', () => {
  setStatus('ready', 'done')
  renderAnswer(current, false)
})

glance.on('error', ({ message }: { message: string }) => {
  setStatus('error', 'error')
  answerEl.className = 'answer'
  answerEl.innerHTML = `<span style="color:var(--red)">${message}</span>`
})

function ask(): void {
  const q = askInput.value.trim()
  glance.trigger(q)
  askInput.value = ''
}

askBtn.addEventListener('click', ask)
askInput.addEventListener('keydown', (e) => {
  if (e.key === 'Enter') ask()
})

hideBtn.addEventListener('click', () => glance.hideOverlay())
settingsBtn.addEventListener('click', () => glance.openSettings())

setStatus('', 'press your hotkey or say the trigger word')
