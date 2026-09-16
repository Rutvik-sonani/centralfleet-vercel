const recentlyOpened = new Map<string, number>()
const OPEN_DEBOUNCE_MS = 800

/**
 * Open a file URL in a new tab once.
 *
 * Do not pass `noopener` as a window.open() feature string: modern browsers
 * then return null even when the tab opened, which used to trigger a second
 * fallback open.
 */
export function openFileInNewTab(url: string, windowName = "_blank"): void {
  const key = windowName === "_blank" ? url : windowName
  const now = Date.now()
  const lastOpened = recentlyOpened.get(key)
  if (lastOpened && now - lastOpened < OPEN_DEBOUNCE_MS) return
  recentlyOpened.set(key, now)

  const opened = window.open(url, windowName)
  if (opened) {
    opened.opener = null
    return
  }

  const link = document.createElement("a")
  link.href = url
  link.target = windowName
  link.rel = "noopener noreferrer"
  document.body.appendChild(link)
  link.click()
  document.body.removeChild(link)
}
