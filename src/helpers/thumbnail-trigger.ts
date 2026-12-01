import { addVideoToWatchLater } from '~/helpers/add-video'
import { getVideoId } from '~/helpers/extracting'
import { elementCanAddVideo, elementNeedsButton } from '~/helpers/matching'
import {
  previewOverlayAnchorSelector,
  thumbnailSelector,
} from '~/helpers/overlay'
import { getSettings } from '~/helpers/system'
import { PREVIEW_SELECTOR } from '~/helpers/video-preview'
import type { Settings } from '~/interfaces'
import { useWatchLaterStore, type ThumbnailTriggerSettings } from '~/store'
import { ThumbnailModifier } from '~/types'

// Controls living inside a thumbnail (YouTube's own overlay buttons, our own
// button) keep their native behavior.
const CONTROL_SELECTOR = [
  'button',
  'yt-icon-button',
  'ytwl-button-host',
  'ytd-thumbnail-overlay-toggle-button-renderer',
  'yt-thumbnail-hover-overlay-toggle-button-view-model',
].join(',')

const SETTINGS_RETRY_DELAYS_MS = [1000, 3000]

const modifiers = [
  ThumbnailModifier.Alt,
  ThumbnailModifier.Ctrl,
  ThumbnailModifier.Shift,
  ThumbnailModifier.Always,
]

type ModifierState = Pick<
  KeyboardEvent,
  'altKey' | 'ctrlKey' | 'metaKey' | 'shiftKey'
>

// Exact match: with Alt chosen, Alt+Shift does not count. `ctrl` is Ctrl or
// Cmd so the same choice works on every platform. `always` means "no
// modifier", leaving Ctrl/Shift/Alt+click free for the browser.
export const modifierMatches = (event: ModifierState, modifier: string) => {
  const alt = event.altKey
  const ctrl = event.ctrlKey || event.metaKey
  const shift = event.shiftKey

  switch (modifier) {
    case ThumbnailModifier.Alt:
      return alt && !ctrl && !shift
    case ThumbnailModifier.Ctrl:
      return ctrl && !alt && !shift
    case ThumbnailModifier.Shift:
      return shift && !alt && !ctrl
    case ThumbnailModifier.Always:
      return !alt && !ctrl && !shift
    default:
      return false
  }
}

export const toTriggerSettings = (
  settings?: Partial<Settings> | null,
): ThumbnailTriggerSettings => ({
  enabled: settings?.fullThumbnailTrigger === true,
  modifier: modifiers.includes(settings?.fullThumbnailModifier ?? '')
    ? (settings?.fullThumbnailModifier as string)
    : ThumbnailModifier.Alt,
})

// Cards can nest (a lockup inside a rich item); the mounted anchor is the
// outermost one.
const closestCard = (target: Element) => {
  let card = target.closest(previewOverlayAnchorSelector)

  while (card?.parentElement) {
    const parent = card.parentElement.closest(previewOverlayAnchorSelector)
    if (!parent) break
    card = parent
  }

  return card
}

export const resolveTriggerTarget = (event: MouseEvent) => {
  const state = useWatchLaterStore.getState()
  const { thumbnailTrigger, ytData, enabled, url, latestElementRef } = state
  const { target } = event

  if (!thumbnailTrigger.enabled || !ytData) return null
  if (event.button !== 0) return null
  if (!modifierMatches(event, thumbnailTrigger.modifier)) return null
  if (!(target instanceof Element)) return null
  if (target.closest(CONTROL_SELECTOR)) return null

  let card: Element | null

  if (target.closest(PREVIEW_SELECTOR)) {
    // The preview is a page-wide element outside any card; it plays for the
    // card the pointer last entered.
    card = latestElementRef?.isConnected ? latestElementRef : null
  } else {
    card = closestCard(target)

    // Only the thumbnail itself triggers, not the title or channel below it.
    const thumbnail = card?.querySelector(thumbnailSelector)
    if (thumbnail && !thumbnail.contains(target)) return null
  }

  if (!card || !elementNeedsButton(card)) return null
  if (!elementCanAddVideo(card, url, enabled)) return null

  const videoId = getVideoId(card)

  return videoId ? { element: card, videoId } : null
}

// Everything is delegated from `window`: YouTube re-renders cards constantly,
// so per-card listeners would be rebuilt all the time, and a capture listener
// on `window` runs before YouTube's own click handling.
export const watchThumbnailTrigger = () => {
  const store = useWatchLaterStore
  let stopped = false
  let settled = false

  const applySettings = (settings?: Partial<Settings> | null) => {
    if (stopped) return

    settled = true
    store.getState().setThumbnailTrigger(toTriggerSettings(settings))
    store.getState().setModifierHeld(false)
  }

  const fetchSettings = () => {
    if (settled) return

    // The relay may not be listening yet when this runs, which loses the
    // request; the retries below cover that.
    getSettings()
      .then((settings) => {
        if (!settled) applySettings(settings)
      })
      .catch(() => {})
  }

  const onSettingsChanged = (event: Event) =>
    applySettings((event as CustomEvent<Settings>).detail)

  const syncModifierHeld = (event: KeyboardEvent | MouseEvent) => {
    const { thumbnailTrigger, modifierHeld, setModifierHeld } = store.getState()
    const held =
      thumbnailTrigger.enabled &&
      modifierMatches(event, thumbnailTrigger.modifier)

    if (held !== modifierHeld) setModifierHeld(held)
  }

  // Key events stop arriving once focus leaves the page, which would leave the
  // modifier "stuck" as held.
  const releaseModifier = () => {
    if (store.getState().modifierHeld) store.getState().setModifierHeld(false)
    if (store.getState().hoveredCard) store.getState().setHoveredCard(null)
  }

  // Hover is tracked from `mouseover` alone, never from `mouseleave`: when
  // YouTube's preview player appears over the thumbnail the card gets a
  // `mouseleave` although the pointer has not moved, and the preview's own
  // `mouseover` may not follow until it does. The card stays hovered while
  // the pointer is on the preview.
  const syncHoveredCard = (event: MouseEvent) => {
    const { target } = event
    if (!(target instanceof Element)) return
    if (target.closest(PREVIEW_SELECTOR)) return

    const card = closestCard(target)
    if (card !== store.getState().hoveredCard)
      store.getState().setHoveredCard(card)
  }

  const onMouseOver = (event: MouseEvent) => {
    syncModifierHeld(event)
    syncHoveredCard(event)
  }

  const onClick = (event: MouseEvent) => {
    const hit = resolveTriggerTarget(event)

    if (!hit) return

    event.preventDefault()
    event.stopImmediatePropagation()
    addVideoToWatchLater(hit.element, hit.videoId)
  }

  // Stops Shift+click from selecting text and Alt/Ctrl+click from starting a
  // native drag/focus. Not needed (nor wanted) when no modifier is required.
  const onMouseDown = (event: MouseEvent) => {
    if (store.getState().thumbnailTrigger.modifier === ThumbnailModifier.Always)
      return

    if (resolveTriggerTarget(event)) event.preventDefault()
  }

  fetchSettings()
  const retries = SETTINGS_RETRY_DELAYS_MS.map((delay) =>
    setTimeout(fetchSettings, delay),
  )

  window.addEventListener('ytwl-settings-changed', onSettingsChanged)
  window.addEventListener('click', onClick, true)
  window.addEventListener('mousedown', onMouseDown, true)
  window.addEventListener('keydown', syncModifierHeld, true)
  window.addEventListener('keyup', syncModifierHeld, true)
  window.addEventListener('mouseover', onMouseOver, {
    capture: true,
    passive: true,
  })
  window.addEventListener('blur', releaseModifier)
  document.addEventListener('visibilitychange', releaseModifier)

  return () => {
    stopped = true
    retries.forEach(clearTimeout)
    window.removeEventListener('ytwl-settings-changed', onSettingsChanged)
    window.removeEventListener('click', onClick, true)
    window.removeEventListener('mousedown', onMouseDown, true)
    window.removeEventListener('keydown', syncModifierHeld, true)
    window.removeEventListener('keyup', syncModifierHeld, true)
    window.removeEventListener('mouseover', onMouseOver, true)
    window.removeEventListener('blur', releaseModifier)
    document.removeEventListener('visibilitychange', releaseModifier)
    releaseModifier()
  }
}
