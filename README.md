# GlanceAI

A trigger-word AI assistant that lives as a floating overlay on your desktop. Say a word (or press a hotkey), and GlanceAI captures your screen, sends it to a vision LLM, and streams the answer to whatever question is visible on screen.

## What it does

1. **Listens** for your trigger word through the microphone (or a global hotkey)
2. **Captures** the active screen
3. **Reads** the question/problem on screen with a vision model
4. **Answers** in a glassy always-on-top overlay — streamed token by token

Bring your own API key. Works with OpenRouter or any OpenAI-compatible vision endpoint.

## Setup

```bash
npm install
npm run dev      # starts Vite (renderer) + tsc watch (main)
npm start        # launches Electron once Vite is up
```

In two terminals during development:

```bash
npm run dev
# then, in another terminal:
npm start
```

## First run

1. Open the **Settings** window (launches automatically)
2. Paste your **API key** (e.g. an OpenRouter key)
3. Pick a **vision model** — click a suggested chip or type your own
4. Set a **trigger word** (default: `oracle`) and/or a **hotkey**
5. Toggle **listen for trigger word** to enable the microphone
6. Press the hotkey or say the trigger word over any screen

## Configuration

| Setting | Description |
|---------|-------------|
| API key | OpenRouter / OpenAI-compatible key (stored locally via electron-store) |
| Base URL | Defaults to `https://openrouter.ai/api/v1` |
| Vision model | Any image-capable model id |
| Trigger word | Spoken word that fires a capture |
| Global hotkey | Default `Ctrl/Cmd+Shift+Space` — always works |
| System prompt | Controls how the assistant answers |
| Max screenshot width | Downscales captures to save tokens |

## Build

```bash
npm run build      # compile main + bundle renderer
npm run package    # produce a distributable with electron-builder
```

## How it works

```
mic / hotkey ─▶ main process
                  │ desktopCapturer → screenshot (data URL)
                  ▼
            vision LLM (streaming) ─▶ overlay window (live tokens)
```

- **Main process** owns screen capture, the global shortcut, and the streaming HTTP call
- **Overlay window** is a frameless, transparent, always-on-top glass panel
- **Settings window** runs the Web Speech API to detect the trigger word and forwards it over IPC

## Notes

- Voice trigger uses the browser **Web Speech API**. It requires an internet connection and a recent Electron/Chromium. If the mic is unavailable, the global **hotkey** always works.
- Screenshots and prompts are sent only to the endpoint you configure. Nothing else leaves your machine.
- The API key is stored in your user config directory, not in the repo.

## Stack

Electron · TypeScript · Vite · Web Speech API · streaming Server-Sent Events
