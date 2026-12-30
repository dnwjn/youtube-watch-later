import React from 'react'
import { createRoot, type Root } from 'react-dom/client'

import ThumbnailTriggerOverlay from '~/components/ThumbnailTriggerOverlay'
import WatchLaterButton from '~/components/WatchLaterButton'
import { buttonStyles } from '~/helpers/button.styles'
import {
  elementIsInMobilePlayerSuggested,
  elementIsInPlaylist,
  elementIsInThumbnail,
  elementNeedsButton,
} from '~/helpers/matching'
import {
  computeThumbnailBox,
  getOverlayAnchorElements,
  previewOverlayAnchorSelector,
  thumbnailSelector,
  watchOverlayEviction,
} from '~/helpers/overlay'
import { watchThumbnailTrigger } from '~/helpers/thumbnail-trigger'
import { watchVideoPreview } from '~/helpers/video-preview'
import type { ButtonAnchor } from '~/interfaces'

const MOUNT_INTERVAL_MS = 142

const anchorListSelectors = [
  // General videos
  'ytd-rich-item-renderer',
  // Videos on playlist page
  'ytd-playlist-video-renderer',
  // Videos in notification drawer
  'ytd-notification-renderer',
  // Videos on search page
  'ytd-search ytd-video-renderer',
  // Suggested videos in video player when finished
  '.ytp-endscreen-content .ytp-videowall-still',
  '.ytp-fullscreen-grid .ytp-modern-videowall-still',
  // Buttons below video player
  'ytd-watch-metadata #top-level-buttons-computed',
  // Suggested videos next to video player
  'yt-lockup-view-model.ytd-item-section-renderer > .yt-lockup-view-model',
  // Suggested videos next to video player (new classname since May 2026)
  'yt-lockup-view-model.ytd-item-section-renderer > .ytLockupViewModelHost',
  // Suggested videos below video player on mobile
  'ytm-media-item .media-item-menu',
]

const getInlineAnchorElements = (isMounted: (element: Element) => boolean) =>
  Array.from(document.querySelectorAll(anchorListSelectors.join(',')))
    // Filter out elements that already have the button. The button lives in a
    // shadow root, so it can't be found by querying the element itself.
    .filter((element) => !isMounted(element))
    // Thumbnail cards are mounted through the overlay so they can sit above
    // YouTube's global hover-preview player.
    .filter(
      (element) =>
        !element.matches(previewOverlayAnchorSelector) &&
        !elementIsInThumbnail(element) &&
        !elementIsInPlaylist(element),
    )
    // Filter out elements that are not a video.
    .filter((element) => elementNeedsButton(element))

const getOverlayAnchors = async () => {
  let elements = getOverlayAnchorElements()

  // YouTube's own hover-preview player briefly detaches/reattaches the feed
  // during layout, which can make every anchor selector miss for a single
  // poll tick even though nothing actually changed. Treating that as "no
  // anchors" tears down and rebuilds every mounted button (visible as
  // flicker), so re-check after a frame before trusting an empty result.
  if (elements.length === 0) {
    await new Promise((resolve) => requestAnimationFrame(resolve))
    elements = getOverlayAnchorElements()
  }

  return elements
}

const createShadowHost = () => {
  const host = document.createElement('ytwl-button-host')
  const shadow = host.attachShadow({ mode: 'open' })

  const style = document.createElement('style')
  style.textContent = buttonStyles
  shadow.appendChild(style)

  const shadowContainer = document.createElement('div')
  shadowContainer.id = 'ytwl-shadow-container'
  shadow.appendChild(shadowContainer)

  return { host, shadowContainer }
}

const renderButton = (container: Element, anchor: ButtonAnchor): Root => {
  const root = createRoot(container)
  root.render(
    <>
      <WatchLaterButton anchor={anchor} />
      {/* Only thumbnail cards can be triggered by a modifier+click. */}
      {anchor.type === 'overlay' && <ThumbnailTriggerOverlay anchor={anchor} />}
    </>,
  )

  return root
}

type InlineMount = { element: Element; host: HTMLElement; root: Root }

const mountInline = (element: Element): InlineMount => {
  const { host, shadowContainer } = createShadowHost()

  const container = document.createElement('div')
  container.className = 'ytwl-csui-container'
  shadowContainer.appendChild(container)

  if (elementIsInMobilePlayerSuggested(element)) {
    element.appendChild(host)
  } else if (elementIsInThumbnail(element)) {
    // Mount inside the thumbnail image wrapper (rather than the whole video
    // card) so absolute positioning is relative to the thumbnail itself, not
    // the card including the title/channel metadata below it.
    const thumbnail = element.querySelector(
      'ytd-thumbnail, yt-thumbnail-view-model',
    )
    const mountTarget = thumbnail ?? element
    mountTarget.insertBefore(host, mountTarget.firstChild)
  } else {
    element.insertBefore(host, element.firstChild)
  }

  return {
    element,
    host,
    root: renderButton(container, {
      element: element as HTMLElement,
      type: 'inline',
    }),
  }
}

// Updating a container is split into a measuring phase, which returns the
// writes to apply: measuring every container before writing any of them
// costs one layout, where interleaving reads and writes forces one per
// container.
type MeasureUpdate = () => () => void

// One ResizeObserver for every overlay anchor (not one per button): its
// callbacks run after layout and before paint, so a container whose card or
// thumbnail resizes is updated in the very frame the resize happens, without
// waiting for the interval below and without a React render.
const createResizeWatcher = () => {
  const callbacks = new Map<Element, MeasureUpdate>()
  const observer =
    typeof ResizeObserver === 'undefined'
      ? null
      : new ResizeObserver((entries) => {
          // A card and its thumbnail often resize together: update once.
          const due = new Set<MeasureUpdate>()
          entries.forEach((entry) => {
            const callback = callbacks.get(entry.target)
            if (callback) due.add(callback)
          })
          const writes = Array.from(due, (measure) => measure())
          writes.forEach((write) => write())
        })

  return {
    watch: (target: Element, callback: MeasureUpdate) => {
      callbacks.set(target, callback)
      observer?.observe(target)
    },
    unwatch: (target: Element) => {
      callbacks.delete(target)
      observer?.unobserve(target)
    },
    disconnect: () => {
      callbacks.clear()
      observer?.disconnect()
    },
  }
}

type ResizeWatcher = ReturnType<typeof createResizeWatcher>

// Right after a (re)mount YouTube may still be laying out the swapped-in
// content, so the container tracks its anchor at frame rate for a short burst
// before dropping to a slow interval. Resizes are picked up at once through
// the resize watcher; the interval covers anchors that move without resizing
// (the alignment guard hides their button until it catches up).
const trackAnchor = (
  element: Element,
  container: HTMLElement,
  resizeWatcher: ResizeWatcher,
) => {
  let watchedThumbnail: Element | null = null
  // Only changed values are written: an unchanged container then leaves
  // layout clean, so the interval's next read costs no reflow.
  const written = new Map<string, string>()

  const write = (property: string, value: string) => {
    if (written.get(property) === value) return

    written.set(property, value)
    container.style.setProperty(property, value)
  }

  // YouTube can swap the thumbnail node inside a card it keeps.
  const watchThumbnail = () => {
    const thumbnail = element.querySelector(thumbnailSelector)
    if (thumbnail === watchedThumbnail) return

    if (watchedThumbnail) resizeWatcher.unwatch(watchedThumbnail)
    if (thumbnail) resizeWatcher.watch(thumbnail, measure)
    watchedThumbnail = thumbnail
  }

  const measure = () => {
    watchThumbnail()

    const rect = element.getBoundingClientRect()
    // The button positions itself against the thumbnail box (see
    // `computeOverlayButtonStyle`), so it follows the thumbnail through
    // reflows without re-rendering.
    const thumbnail = computeThumbnailBox(element)
    const { scrollX, scrollY } = window

    return () => {
      write('left', `${rect.left + scrollX}px`)
      write('top', `${rect.top + scrollY}px`)
      write('width', `${rect.width}px`)
      write('height', `${rect.height}px`)
      write('--ytwl-thumb-x', `${Math.round(thumbnail.offsetX)}px`)
      write('--ytwl-thumb-y', `${Math.round(thumbnail.offsetY)}px`)
      write('--ytwl-thumb-w', `${Math.round(thumbnail.width)}px`)
      write('--ytwl-thumb-h', `${Math.round(thumbnail.height)}px`)
    }
  }

  const updatePosition = () => measure()()

  resizeWatcher.watch(element, measure)
  watchThumbnail()

  let burstFramesLeft = 30
  let rafId = 0

  const burst = () => {
    updatePosition()
    burstFramesLeft -= 1
    if (burstFramesLeft > 0) rafId = requestAnimationFrame(burst)
  }
  rafId = requestAnimationFrame(burst)

  const interval = setInterval(updatePosition, 250)

  return () => {
    cancelAnimationFrame(rafId)
    clearInterval(interval)
    resizeWatcher.unwatch(element)
    if (watchedThumbnail) resizeWatcher.unwatch(watchedThumbnail)
  }
}

// Keeps one overlay host with one container per anchor. Reconciling diffs
// against what is mounted instead of rebuilding, so buttons whose anchor is
// still on screen are never torn down while the user scrolls.
export const createOverlayManager = () => {
  const mounts = new Map<Element, () => void>()
  let shadow: ReturnType<typeof createShadowHost> | null = null
  let resizeWatcher: ResizeWatcher | null = null

  const mount = (
    element: Element,
    shadowContainer: HTMLElement,
  ): (() => void) => {
    const container = document.createElement('div')
    container.className = 'ytwl-csui-container'
    shadowContainer.appendChild(container)

    resizeWatcher ??= createResizeWatcher()
    const stopTracking = trackAnchor(element, container, resizeWatcher)
    const root = renderButton(container, {
      element: element as HTMLElement,
      type: 'overlay',
    })

    return () => {
      stopTracking()
      root.unmount()
      container.remove()
    }
  }

  const reconcile = (elements: Element[]) => {
    const next = new Set(elements)

    mounts.forEach((unmount, element) => {
      if (next.has(element)) return

      unmount()
      mounts.delete(element)
    })

    if (elements.length === 0) return

    if (!shadow) {
      shadow = createShadowHost()
      shadow.host.classList.add('ytwl-overlay-root')
    }
    if (!shadow.host.isConnected) {
      ;(document.body || document.documentElement).appendChild(shadow.host)
    }

    elements.forEach((element) => {
      if (!mounts.has(element)) {
        mounts.set(element, mount(element, shadow!.shadowContainer))
      }
    })
  }

  const teardown = () => {
    mounts.forEach((unmount) => unmount())
    mounts.clear()
    resizeWatcher?.disconnect()
    resizeWatcher = null
    shadow?.host.remove()
    shadow = null
  }

  return {
    reconcile,
    teardown,
    get size() {
      return mounts.size
    },
  }
}

// Polls for anchors instead of observing the DOM: a mutation observer would
// run a full-page anchor scan on every mutation, a constant cost on YouTube's
// ever-churning DOM. Don't "fix" this by switching to an observer.
export const startMounting = () => {
  const inlineMounts = new Map<Element, InlineMount>()
  const overlay = createOverlayManager()
  let ticking = false

  // Same transient-empty guard as `getOverlayAnchors`, for results coming from
  // the eviction watcher: an empty list is only trusted after a frame.
  const applyOverlayAnchors = async (elements: Element[]) => {
    const next =
      elements.length === 0 && overlay.size > 0
        ? await getOverlayAnchors()
        : elements

    overlay.reconcile(next)
  }

  const tick = async () => {
    if (ticking) return
    ticking = true

    try {
      inlineMounts.forEach((mount, element) => {
        if (element.isConnected) return

        mount.root.unmount()
        mount.host.remove()
        inlineMounts.delete(element)
      })

      getInlineAnchorElements((element) => inlineMounts.has(element)).forEach(
        (element) => {
          inlineMounts.set(element, mountInline(element))
        },
      )

      if (overlay.size === 0) overlay.reconcile(await getOverlayAnchors())
    } finally {
      ticking = false
    }
  }

  const interval = setInterval(tick, MOUNT_INTERVAL_MS)
  // On navigation YouTube may reuse the same card elements for different
  // videos, so everything is rebuilt rather than diffed.
  const stopWatching = watchOverlayEviction(
    applyOverlayAnchors,
    overlay.teardown,
  )
  const stopWatchingPreview = watchVideoPreview()
  const stopWatchingThumbnailTrigger = watchThumbnailTrigger()

  return () => {
    clearInterval(interval)
    stopWatching()
    stopWatchingPreview()
    stopWatchingThumbnailTrigger()
    overlay.teardown()
    inlineMounts.forEach((mount) => {
      mount.root.unmount()
      mount.host.remove()
    })
    inlineMounts.clear()
  }
}
