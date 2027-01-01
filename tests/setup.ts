import ResizeObserver from 'resize-observer-polyfill'

globalThis.ResizeObserver = ResizeObserver as typeof ResizeObserver
globalThis.visualViewport = {
  addEventListener: () => undefined,
  removeEventListener: () => undefined,
  dispatchEvent: () => true,
  width: 1280,
  height: 720,
  offsetLeft: 0,
  offsetTop: 0,
  pageLeft: 0,
  pageTop: 0,
  scale: 1,
} as unknown as VisualViewport

// jsdom keeps its top-level viewport at 1024px. Tests choose a width through
// window.innerWidth, so width queries, which Vuetify's breakpoints use, must
// follow it.
const matchMedia = window.matchMedia.bind(window)
window.matchMedia = (query) => {
  const list = matchMedia(query)
  const minWidth = /^\(min-width:\s*([\d.]+)px\)$/.exec(query)

  if (minWidth) {
    Object.defineProperty(list, 'matches', {
      get: () => window.innerWidth >= Number(minWidth[1]),
    })
  }

  return list
}
