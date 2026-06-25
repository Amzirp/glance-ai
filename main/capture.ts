import { desktopCapturer, screen } from 'electron'

export async function captureScreen(maxWidth: number): Promise<string> {
  const primary = screen.getPrimaryDisplay()
  const { width, height } = primary.size
  const scaleFactor = primary.scaleFactor || 1

  let targetWidth = Math.round(width * scaleFactor)
  let targetHeight = Math.round(height * scaleFactor)

  if (targetWidth > maxWidth) {
    const ratio = maxWidth / targetWidth
    targetWidth = maxWidth
    targetHeight = Math.round(targetHeight * ratio)
  }

  const sources = await desktopCapturer.getSources({
    types: ['screen'],
    thumbnailSize: { width: targetWidth, height: targetHeight },
  })

  if (sources.length === 0) {
    throw new Error('no screen source available')
  }

  const cursorPoint = screen.getCursorScreenPoint()
  const activeDisplay = screen.getDisplayNearestPoint(cursorPoint)

  const source =
    sources.find((s) => s.display_id === String(activeDisplay.id)) ?? sources[0]

  return source.thumbnail.toDataURL()
}
