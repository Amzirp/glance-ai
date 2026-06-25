import { Settings } from './store'

export interface AskOptions {
  settings: Settings
  imageDataUrl: string
  question: string
  onToken: (chunk: string) => void
}

export async function askVision(opts: AskOptions): Promise<string> {
  const { settings, imageDataUrl, question, onToken } = opts

  if (!settings.apiKey) {
    throw new Error('API key is not set — open settings and paste your key')
  }

  const endpoint = `${settings.baseUrl.replace(/\/$/, '')}/chat/completions`

  const body = {
    model: settings.model,
    stream: true,
    max_tokens: 700,
    messages: [
      { role: 'system', content: settings.systemPrompt },
      {
        role: 'user',
        content: [
          { type: 'text', text: question || 'Answer the question shown on the screen.' },
          { type: 'image_url', image_url: { url: imageDataUrl } },
        ],
      },
    ],
  }

  const res = await fetch(endpoint, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${settings.apiKey}`,
      'HTTP-Referer': 'https://github.com/glance-ai',
      'X-Title': 'GlanceAI',
    },
    body: JSON.stringify(body),
  })

  if (!res.ok || !res.body) {
    const text = await res.text().catch(() => '')
    throw new Error(`API error ${res.status}: ${text.slice(0, 300)}`)
  }

  const reader = res.body.getReader()
  const decoder = new TextDecoder()
  let buffer = ''
  let full = ''

  while (true) {
    const { done, value } = await reader.read()
    if (done) break

    buffer += decoder.decode(value, { stream: true })
    const lines = buffer.split('\n')
    buffer = lines.pop() ?? ''

    for (const line of lines) {
      const trimmed = line.trim()
      if (!trimmed.startsWith('data:')) continue
      const data = trimmed.slice(5).trim()
      if (data === '[DONE]') continue

      try {
        const json = JSON.parse(data)
        const delta: string | undefined = json.choices?.[0]?.delta?.content
        if (delta) {
          full += delta
          onToken(delta)
        }
      } catch {
        // partial JSON across chunks — ignore, will resolve on next read
      }
    }
  }

  return full
}
