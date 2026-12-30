import type { CSSProperties } from 'react'

import { elementNeedsButton } from '~/helpers/matching'
import { ButtonPosition } from '~/types'

export const thumbnailSelector = 'ytd-thumbnail, yt-thumbnail-view-model'

export const previewOverlayAnchorSelectors = [
  // General thumbnail cards
  'ytd-rich-item-renderer',
  // Videos on playlist page
  'ytd-playlist-video-renderer',
  // Videos on search page
  'ytd-search ytd-video-renderer',
  // Suggested videos next to video player
  '.yt-lockup-view-model',
  '.ytLockupViewModelHost',
]

export const previewOverlayAnchorSelector =
  previewOverlayAnchorSelectors.join(',')

export const removeNestedOverlayAnchors = (elements: Element[]) =>
  elements.filter((element) => {
    const closestOverlayParent = element.parentElement?.closest(
      previewOverlayAnchorSelector,
    )

    return !closestOverlayParent || !elements.includes(closestOverlayParent)
  })

export const elementIsVisible = (element: Element) => {
  const rect = element.getBoundingClientRect()
  const style = getComputedStyle(element)

  if (style.display === 'none') return false
  if (style.visibility === 'hidden') return false
  if (style.opacity === '0') return false
  if (rect.width === 0 && rect.height === 0 && style.overflow !== 'hidden') {
    return false
  }

  return rect.x + rect.width >= 0 && rect.y + rect.height >= 0
}

export const getOverlayAnchorElements = () => {
  const elements = document.querySelectorAll(previewOverlayAnchorSelector)

  return removeNestedOverlayAnchors(Array.from(elements))
    .filter((element) => elementIsVisible(element))
    .filter((element) => elementNeedsButton(element))
}

// Only inspects the nodes a mutation actually touched, not the whole page, so
// it's cheap enough to run on every mutation without re-scanning the DOM.
export const mutationsAffectOverlayAnchors = (mutations: MutationRecord[]) =>
  mutations.some((mutation) =>
    [...mutation.addedNodes, ...mutation.removedNodes].some(
      (node) =>
        node instanceof Element &&
        (node.matches(previewOverlayAnchorSelector) ||
          node.querySelector(previewOverlayAnchorSelector) !== null),
    ),
  )

const OVERLAY_RECHECK_DEBOUNCE_MS = 200

// Once mounted, the overlay only follows the anchor list while it is told
// about changes, so a stale list would leave buttons stuck or orphaned.
//
// "Stale" here isn't just DOM churn (nodes added/removed, e.g. switching the
// sidebar between Up next/Related/Chapters). On YouTube's virtualized grids
// (subscriptions feed, home page) scrolling far and back can leave tile
// nodes in the DOM the whole time — same elements, no mutation at all — with
// only their on-screen position changing, which is what the anchor list's
// own visibility filter keys off. So this also has to react to scrolling,
// not just mutations, or tiles scrolled back into view stay buttonless.
//
// `onAnchorsChange` receives the new list so the caller can diff it against
// what is mounted; `onNavigate` is for a full reset.
export const watchOverlayEviction = (
  onAnchorsChange: (anchors: Element[]) => void,
  onNavigate: () => void,
) => {
  let debounceTimeout: ReturnType<typeof setTimeout> | null = null
  let lastAnchorElements: Element[] = []

  // Only reports when the computed anchor set actually differs from the last
  // one, so idle settling after a scroll/mutation is a cheap no-op.
  const recheckAndReport = () => {
    const anchors = getOverlayAnchorElements()
    const changed =
      anchors.length !== lastAnchorElements.length ||
      anchors.some((element) => !lastAnchorElements.includes(element))

    lastAnchorElements = anchors
    if (changed) onAnchorsChange(anchors)
  }

  const scheduleRecheck = () => {
    if (debounceTimeout) clearTimeout(debounceTimeout)
    debounceTimeout = setTimeout(recheckAndReport, OVERLAY_RECHECK_DEBOUNCE_MS)
  }

  const mutationObserver = new MutationObserver((mutations) => {
    if (mutationsAffectOverlayAnchors(mutations)) scheduleRecheck()
  })
  mutationObserver.observe(document.documentElement, {
    childList: true,
    subtree: true,
  })

  // Capture phase: YouTube's grids scroll within nested containers, not
  // necessarily `window`, and `scroll` doesn't bubble.
  window.addEventListener('scroll', scheduleRecheck, {
    passive: true,
    capture: true,
  })

  window.addEventListener('ytwl-yt-nav-finish', onNavigate)

  return () => {
    mutationObserver.disconnect()
    if (debounceTimeout) clearTimeout(debounceTimeout)
    window.removeEventListener('scroll', scheduleRecheck, true)
    window.removeEventListener('ytwl-yt-nav-finish', onNavigate)
  }
}

// The thumbnail's box relative to its card (the overlay container's origin).
export const computeThumbnailBox = (element: Element) => {
  const cardRect = element.getBoundingClientRect()
  const thumbnailRect =
    element.querySelector(thumbnailSelector)?.getBoundingClientRect() ??
    cardRect

  return {
    offsetX: thumbnailRect.left - cardRect.left,
    offsetY: thumbnailRect.top - cardRect.top,
    width: thumbnailRect.width,
    height: thumbnailRect.height,
  }
}

// Positions an overlay button within its card-aligned container, against the
// thumbnail sub-element rather than the whole card so it doesn't land over the
// title/channel text. The thumbnail box comes from CSS variables that
// `trackAnchor` keeps current on the container, so the button follows the
// thumbnail when it resizes or moves after the first render.
export const computeOverlayButtonStyle = (position: string): CSSProperties => {
  const isLeft =
    position === ButtonPosition.TopLeft ||
    position === ButtonPosition.BottomLeft
  const isTop =
    position === ButtonPosition.TopLeft || position === ButtonPosition.TopRight

  const x = 'var(--ytwl-thumb-x, 0px)'
  const y = 'var(--ytwl-thumb-y, 0px)'
  const width = 'var(--ytwl-thumb-w, 0px)'
  const height = 'var(--ytwl-thumb-h, 0px)'

  return {
    left: isLeft
      ? `calc(${x} + 5px)`
      : `max(5px, calc(${x} + ${width} - 39px))`,
    right: 'unset',
    top: isTop ? `calc(${y} + 4px)` : `max(4px, calc(${y} + ${height} - 38px))`,
    bottom: 'unset',
  }
}
