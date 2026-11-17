import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

import {
  modifierMatches,
  toTriggerSettings,
  watchThumbnailTrigger,
} from '~/helpers/thumbnail-trigger'
import type { YTData } from '~/interfaces'
import { useWatchLaterStore } from '~/store'
import { ThumbnailModifier } from '~/types'

const addVideo = vi.fn()

vi.mock('~/helpers/add-video', () => ({
  addVideoToWatchLater: (...args: unknown[]) => addVideo(...args),
}))

vi.mock('~/helpers/system', () => ({
  getSettings: () => new Promise(() => {}),
}))

const ytData = { loggedIn: true } as YTData

const none = { altKey: false, ctrlKey: false, metaKey: false, shiftKey: false }

const addCard = (
  videoId = 'abc',
  tag:
    | 'ytd-rich-item-renderer'
    | 'ytd-playlist-video-renderer' = 'ytd-rich-item-renderer',
) => {
  const card = document.createElement(tag)
  card.innerHTML = `
    <ytd-thumbnail>
      <a id="link" href="https://www.youtube.com/watch?v=${videoId}"><img id="image" /></a>
      <button id="native-button"></button>
      <ytwl-button-host id="host"></ytwl-button-host>
    </ytd-thumbnail>
    <a id="title" href="https://www.youtube.com/watch?v=${videoId}">Title</a>
  `
  document.body.appendChild(card)

  return {
    card,
    image: card.querySelector('#image') as HTMLElement,
    title: card.querySelector('#title') as HTMLElement,
    nativeButton: card.querySelector('#native-button') as HTMLElement,
    host: card.querySelector('#host') as HTMLElement,
  }
}

const click = (target: Element, init: MouseEventInit = {}) => {
  const event = new MouseEvent('click', {
    bubbles: true,
    cancelable: true,
    ...init,
  })
  target.dispatchEvent(event)

  return event
}

const configure = (modifier: string, enabled = true) =>
  useWatchLaterStore.setState({
    thumbnailTrigger: { enabled, modifier },
    ytData,
    enabled: true,
    url: 'https://www.youtube.com/',
  })

let stop: (() => void) | null = null

beforeEach(() => {
  addVideo.mockClear()
  useWatchLaterStore.setState({
    ytData: null,
    enabled: false,
    url: null,
    latestElementRef: null,
    modifierHeld: false,
    thumbnailTrigger: { enabled: false, modifier: ThumbnailModifier.Alt },
  })
})

afterEach(() => {
  stop?.()
  stop = null
  document.body.innerHTML = ''
})

describe('modifierMatches', () => {
  it.each([
    [ThumbnailModifier.Alt, { altKey: true }, true],
    [ThumbnailModifier.Alt, { altKey: true, shiftKey: true }, false],
    [ThumbnailModifier.Alt, { shiftKey: true }, false],
    [ThumbnailModifier.Ctrl, { ctrlKey: true }, true],
    [ThumbnailModifier.Ctrl, { metaKey: true }, true],
    [ThumbnailModifier.Ctrl, { ctrlKey: true, altKey: true }, false],
    [ThumbnailModifier.Shift, { shiftKey: true }, true],
    [ThumbnailModifier.Shift, { shiftKey: true, metaKey: true }, false],
    [ThumbnailModifier.Always, {}, true],
    [ThumbnailModifier.Always, { ctrlKey: true }, false],
    [ThumbnailModifier.Always, { shiftKey: true }, false],
    [ThumbnailModifier.Always, { altKey: true }, false],
    ['bogus', { altKey: true }, false],
  ])('%s with %o -> %s', (modifier, keys, expected) => {
    expect(modifierMatches({ ...none, ...keys }, modifier)).toBe(expected)
  })
})

describe('toTriggerSettings', () => {
  it('defaults to disabled with Alt', () => {
    expect(toTriggerSettings(undefined)).toEqual({
      enabled: false,
      modifier: ThumbnailModifier.Alt,
    })
  })

  it('reads the stored values', () => {
    expect(
      toTriggerSettings({
        fullThumbnailTrigger: true,
        fullThumbnailModifier: ThumbnailModifier.Shift,
      }),
    ).toEqual({ enabled: true, modifier: ThumbnailModifier.Shift })
  })

  it('falls back to Alt for an unknown modifier', () => {
    expect(
      toTriggerSettings({
        fullThumbnailTrigger: true,
        fullThumbnailModifier: 'hyper',
      }),
    ).toEqual({ enabled: true, modifier: ThumbnailModifier.Alt })
  })
})

describe('watchThumbnailTrigger click handling', () => {
  it('adds the video and cancels navigation on modifier+click', () => {
    configure(ThumbnailModifier.Alt)
    const { card, image } = addCard('abc')
    stop = watchThumbnailTrigger()

    const event = click(image, { altKey: true })

    expect(event.defaultPrevented).toBe(true)
    expect(addVideo).toHaveBeenCalledWith(card, 'abc')
  })

  it('leaves a plain click alone', () => {
    configure(ThumbnailModifier.Alt)
    const { image } = addCard()
    stop = watchThumbnailTrigger()

    const event = click(image)

    expect(event.defaultPrevented).toBe(false)
    expect(addVideo).not.toHaveBeenCalled()
  })

  it('ignores the wrong or an extra modifier', () => {
    configure(ThumbnailModifier.Alt)
    const { image } = addCard()
    stop = watchThumbnailTrigger()

    click(image, { shiftKey: true })
    click(image, { altKey: true, shiftKey: true })

    expect(addVideo).not.toHaveBeenCalled()
  })

  it('does nothing while the feature is disabled', () => {
    configure(ThumbnailModifier.Alt, false)
    const { image } = addCard()
    stop = watchThumbnailTrigger()

    const event = click(image, { altKey: true })

    expect(event.defaultPrevented).toBe(false)
    expect(addVideo).not.toHaveBeenCalled()
  })

  it('does nothing when logged out', () => {
    configure(ThumbnailModifier.Alt)
    useWatchLaterStore.setState({ enabled: false })
    const { image } = addCard()
    stop = watchThumbnailTrigger()

    click(image, { altKey: true })

    expect(addVideo).not.toHaveBeenCalled()
  })

  it('triggers on any plain click in always mode, but not with a modifier', () => {
    configure(ThumbnailModifier.Always)
    const { image } = addCard()
    stop = watchThumbnailTrigger()

    const plain = click(image)
    const withCtrl = click(image, { ctrlKey: true })

    expect(plain.defaultPrevented).toBe(true)
    expect(withCtrl.defaultPrevented).toBe(false)
    expect(addVideo).toHaveBeenCalledTimes(1)
  })

  it('ignores non-primary buttons', () => {
    configure(ThumbnailModifier.Alt)
    const { image } = addCard()
    stop = watchThumbnailTrigger()

    click(image, { altKey: true, button: 1 })

    expect(addVideo).not.toHaveBeenCalled()
  })

  it('ignores the title and other parts of the card outside the thumbnail', () => {
    configure(ThumbnailModifier.Alt)
    const { title } = addCard()
    stop = watchThumbnailTrigger()

    const event = click(title, { altKey: true })

    expect(event.defaultPrevented).toBe(false)
    expect(addVideo).not.toHaveBeenCalled()
  })

  it('leaves native buttons and our own button alone', () => {
    configure(ThumbnailModifier.Alt)
    const { nativeButton, host } = addCard()
    stop = watchThumbnailTrigger()

    click(nativeButton, { altKey: true })
    click(host, { altKey: true })

    expect(addVideo).not.toHaveBeenCalled()
  })

  it('ignores clicks outside any card', () => {
    configure(ThumbnailModifier.Alt)
    const outside = document.createElement('div')
    document.body.appendChild(outside)
    stop = watchThumbnailTrigger()

    click(outside, { altKey: true })

    expect(addVideo).not.toHaveBeenCalled()
  })

  it('ignores Watch Later playlist items', () => {
    configure(ThumbnailModifier.Alt)
    useWatchLaterStore.setState({
      url: 'https://www.youtube.com/playlist?list=WL',
    })
    const { image } = addCard('abc', 'ytd-playlist-video-renderer')
    stop = watchThumbnailTrigger()

    click(image, { altKey: true })

    expect(addVideo).not.toHaveBeenCalled()
  })

  it('resolves clicks on the hover preview to the hovered card', () => {
    configure(ThumbnailModifier.Alt)
    const { card } = addCard('abc')
    useWatchLaterStore.setState({ latestElementRef: card })
    const preview = document.createElement('ytd-video-preview')
    const video = document.createElement('video')
    preview.appendChild(video)
    document.body.appendChild(preview)
    stop = watchThumbnailTrigger()

    const event = click(video, { altKey: true })

    expect(event.defaultPrevented).toBe(true)
    expect(addVideo).toHaveBeenCalledWith(card, 'abc')
  })

  it('ignores the preview when no card was hovered', () => {
    configure(ThumbnailModifier.Alt)
    const preview = document.createElement('ytd-video-preview')
    const video = document.createElement('video')
    preview.appendChild(video)
    document.body.appendChild(preview)
    stop = watchThumbnailTrigger()

    click(video, { altKey: true })

    expect(addVideo).not.toHaveBeenCalled()
  })

  it('stops handling clicks once stopped', () => {
    configure(ThumbnailModifier.Alt)
    const { image } = addCard()
    stop = watchThumbnailTrigger()
    stop()
    stop = null

    click(image, { altKey: true })

    expect(addVideo).not.toHaveBeenCalled()
  })

  it('applies settings pushed through ytwl-settings-changed', () => {
    const { image } = addCard()
    useWatchLaterStore.setState({ ytData, enabled: true })
    stop = watchThumbnailTrigger()

    window.dispatchEvent(
      new CustomEvent('ytwl-settings-changed', {
        detail: {
          fullThumbnailTrigger: true,
          fullThumbnailModifier: ThumbnailModifier.Shift,
        },
      }),
    )
    click(image, { shiftKey: true })

    expect(addVideo).toHaveBeenCalledTimes(1)
  })
})

describe('watchThumbnailTrigger modifier state', () => {
  const press = (type: 'keydown' | 'keyup', init: KeyboardEventInit) =>
    window.dispatchEvent(new KeyboardEvent(type, init))

  const held = () => useWatchLaterStore.getState().modifierHeld

  it('tracks the modifier being pressed and released', () => {
    configure(ThumbnailModifier.Alt)
    stop = watchThumbnailTrigger()

    press('keydown', { altKey: true })
    expect(held()).toBe(true)

    press('keyup', { altKey: false })
    expect(held()).toBe(false)
  })

  it('ignores other modifiers', () => {
    configure(ThumbnailModifier.Alt)
    stop = watchThumbnailTrigger()

    press('keydown', { shiftKey: true })

    expect(held()).toBe(false)
  })

  it('is never held while the feature is disabled', () => {
    configure(ThumbnailModifier.Alt, false)
    stop = watchThumbnailTrigger()

    press('keydown', { altKey: true })

    expect(held()).toBe(false)
  })

  it('picks up an already-held modifier from a mouse event', () => {
    configure(ThumbnailModifier.Alt)
    const { image } = addCard()
    stop = watchThumbnailTrigger()

    image.dispatchEvent(
      new MouseEvent('mouseover', { bubbles: true, altKey: true }),
    )

    expect(held()).toBe(true)
  })

  it('tracks the hovered card from mouseover, keeping it over the preview', () => {
    configure(ThumbnailModifier.Alt)
    const { card, image } = addCard()
    const preview = document.createElement('ytd-video-preview')
    document.body.appendChild(preview)
    stop = watchThumbnailTrigger()
    const hovered = () => useWatchLaterStore.getState().hoveredCard
    const over = (target: Element) =>
      target.dispatchEvent(new MouseEvent('mouseover', { bubbles: true }))

    over(image)
    expect(hovered()).toBe(card)

    over(preview)
    expect(hovered()).toBe(card)

    over(document.body)
    expect(hovered()).toBeNull()
  })

  it('releases the modifier when the window loses focus', () => {
    configure(ThumbnailModifier.Alt)
    stop = watchThumbnailTrigger()
    press('keydown', { altKey: true })

    window.dispatchEvent(new Event('blur'))

    expect(held()).toBe(false)
  })

  it('releases the modifier when the tab is hidden', () => {
    configure(ThumbnailModifier.Alt)
    stop = watchThumbnailTrigger()
    press('keydown', { altKey: true })

    document.dispatchEvent(new Event('visibilitychange'))

    expect(held()).toBe(false)
  })
})

describe('watchThumbnailTrigger mousedown handling', () => {
  const mouseDown = (target: Element, init: MouseEventInit = {}) => {
    const event = new MouseEvent('mousedown', {
      bubbles: true,
      cancelable: true,
      ...init,
    })
    target.dispatchEvent(event)

    return event
  }

  it('cancels the native mousedown (text selection) for a modifier press', () => {
    configure(ThumbnailModifier.Shift)
    const { image } = addCard()
    stop = watchThumbnailTrigger()

    expect(mouseDown(image, { shiftKey: true }).defaultPrevented).toBe(true)
    expect(mouseDown(image).defaultPrevented).toBe(false)
  })

  it('leaves mousedown alone in always mode', () => {
    configure(ThumbnailModifier.Always)
    const { image } = addCard()
    stop = watchThumbnailTrigger()

    expect(mouseDown(image).defaultPrevented).toBe(false)
  })
})
