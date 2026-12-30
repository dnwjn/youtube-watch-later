import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

import { createOverlayManager, startMounting } from '~/helpers/mounting'

vi.mock('~/components/WatchLaterButton', () => ({
  default: () => null,
}))

const MOUNT_INTERVAL_MS = 142

const addNotification = (videoId: string) => {
  const notification = document.createElement('ytd-notification-renderer')
  const link = document.createElement('a')
  link.href = `https://www.youtube.com/watch?v=${videoId}`
  notification.appendChild(link)
  document.body.appendChild(notification)

  return notification
}

let stopMounting: (() => void) | null = null

beforeEach(() => {
  vi.useFakeTimers()
})

afterEach(() => {
  stopMounting?.()
  stopMounting = null
  vi.useRealTimers()
  document.body.innerHTML = ''
})

describe('startMounting', () => {
  it('mounts one host per inline anchor, however many ticks pass', async () => {
    const notification = addNotification('abc')
    stopMounting = startMounting()

    await vi.advanceTimersByTimeAsync(MOUNT_INTERVAL_MS * 10)

    expect(notification.querySelectorAll('ytwl-button-host')).toHaveLength(1)
  })

  it('mounts newly added anchors without remounting existing ones', async () => {
    const first = addNotification('abc')
    stopMounting = startMounting()
    await vi.advanceTimersByTimeAsync(MOUNT_INTERVAL_MS * 3)

    const second = addNotification('def')
    await vi.advanceTimersByTimeAsync(MOUNT_INTERVAL_MS * 3)

    expect(first.querySelectorAll('ytwl-button-host')).toHaveLength(1)
    expect(second.querySelectorAll('ytwl-button-host')).toHaveLength(1)
  })

  it('removes the host when its anchor is disconnected', async () => {
    const notification = addNotification('abc')
    stopMounting = startMounting()
    await vi.advanceTimersByTimeAsync(MOUNT_INTERVAL_MS * 2)
    const host = notification.querySelector('ytwl-button-host')

    notification.remove()
    await vi.advanceTimersByTimeAsync(MOUNT_INTERVAL_MS * 2)

    expect(host?.isConnected).toBe(false)
  })
})

describe('createOverlayManager', () => {
  const addCard = () => {
    const card = document.createElement('ytd-rich-item-renderer')
    document.body.appendChild(card)

    return card
  }

  const getContainers = () =>
    Array.from(
      document
        .querySelector('ytwl-button-host.ytwl-overlay-root')
        ?.shadowRoot?.querySelectorAll('.ytwl-csui-container') ?? [],
    )

  it('mounts a container per anchor in a single host', () => {
    const manager = createOverlayManager()

    manager.reconcile([addCard(), addCard()])

    expect(document.querySelectorAll('ytwl-button-host')).toHaveLength(1)
    expect(getContainers()).toHaveLength(2)
    manager.teardown()
  })

  it('keeps existing containers when anchors are added or removed', () => {
    const manager = createOverlayManager()
    const [a, b, c] = [addCard(), addCard(), addCard()]

    manager.reconcile([a, b])
    const [containerA, containerB] = getContainers()

    manager.reconcile([a, b, c])
    expect(getContainers().slice(0, 2)).toEqual([containerA, containerB])
    expect(getContainers()).toHaveLength(3)

    manager.reconcile([b, c])
    expect(getContainers()).toHaveLength(2)
    expect(getContainers()).toContain(containerB)
    expect(getContainers()).not.toContain(containerA)
    manager.teardown()
  })

  const setRect = (element: Element, rect: Partial<DOMRect>) => {
    element.getBoundingClientRect = () =>
      ({ left: 0, top: 0, width: 0, height: 0, ...rect }) as DOMRect
  }

  // A card as on the subscriptions feed before a reflow shrinks it.
  const addCardWithThumbnail = () => {
    const card = addCard()
    const thumbnail = document.createElement('yt-thumbnail-view-model')
    card.appendChild(thumbnail)
    setRect(card, { left: 100, top: 200, width: 364, height: 389 })
    setRect(thumbnail, { left: 100, top: 200, width: 364, height: 313 })

    return { card, thumbnail }
  }

  const shrinkCard = (card: Element, thumbnail: Element) => {
    setRect(card, { left: 100, top: 200, width: 364, height: 281 })
    setRect(thumbnail, { left: 100, top: 200, width: 364, height: 205 })
  }

  const thumbnailVars = (container: HTMLElement) =>
    ['x', 'y', 'w', 'h'].map((key) =>
      container.style.getPropertyValue(`--ytwl-thumb-${key}`),
    )

  // jsdom has no ResizeObserver: record what is observed and let the test
  // fire the callback, as the browser does after layout.
  class FakeResizeObserver {
    static instances: FakeResizeObserver[] = []

    observed = new Set<Element>()
    disconnected = false

    constructor(private callback: ResizeObserverCallback) {
      FakeResizeObserver.instances.push(this)
    }

    observe(target: Element) {
      this.observed.add(target)
    }

    unobserve(target: Element) {
      this.observed.delete(target)
    }

    disconnect() {
      this.observed.clear()
      this.disconnected = true
    }

    fire(targets: Element[]) {
      this.callback(
        targets.map((target) => ({ target }) as ResizeObserverEntry),
        this as unknown as ResizeObserver,
      )
    }
  }

  describe('without ResizeObserver', () => {
    // #301: the thumbnail can resize after the first render (grid reflow,
    // sidebar toggle), so its box has to be re-measured, not cached.
    it('keeps the thumbnail box on the container current', async () => {
      const { card, thumbnail } = addCardWithThumbnail()
      const manager = createOverlayManager()
      manager.reconcile([card])
      await vi.advanceTimersByTimeAsync(250)

      const [container] = getContainers() as HTMLElement[]
      expect(thumbnailVars(container)).toEqual(['0px', '0px', '364px', '313px'])

      shrinkCard(card, thumbnail)
      await vi.advanceTimersByTimeAsync(250)

      expect(thumbnailVars(container)).toEqual(['0px', '0px', '364px', '205px'])
      expect(container.style.height).toBe('281px')
      manager.teardown()
    })
  })

  it('leaves an unchanged container alone', async () => {
    const { card } = addCardWithThumbnail()
    const manager = createOverlayManager()
    manager.reconcile([card])
    await vi.advanceTimersByTimeAsync(250)

    const [container] = getContainers() as HTMLElement[]
    const setProperty = vi.spyOn(container.style, 'setProperty')
    await vi.advanceTimersByTimeAsync(1000)

    // A write would dirty layout and make the next measurement reflow.
    expect(setProperty).not.toHaveBeenCalled()
    manager.teardown()
  })

  describe('with ResizeObserver', () => {
    beforeEach(() => {
      FakeResizeObserver.instances = []
      vi.stubGlobal('ResizeObserver', FakeResizeObserver)
    })

    afterEach(() => {
      vi.unstubAllGlobals()
    })

    const observer = () => FakeResizeObserver.instances[0]

    it('shares one observer between all anchors', async () => {
      const cards = [
        addCardWithThumbnail(),
        addCardWithThumbnail(),
        addCardWithThumbnail(),
      ]
      const manager = createOverlayManager()
      manager.reconcile(cards.map(({ card }) => card))
      await vi.advanceTimersByTimeAsync(0)

      expect(FakeResizeObserver.instances).toHaveLength(1)
      cards.forEach(({ card, thumbnail }) => {
        expect(observer().observed.has(card)).toBe(true)
        expect(observer().observed.has(thumbnail)).toBe(true)
      })
      manager.teardown()
    })

    it('updates a container as soon as its thumbnail resizes', async () => {
      const { card, thumbnail } = addCardWithThumbnail()
      const manager = createOverlayManager()
      manager.reconcile([card])
      await vi.advanceTimersByTimeAsync(250)
      const [container] = getContainers() as HTMLElement[]

      shrinkCard(card, thumbnail)
      // No timers advanced: only the observer can have updated it.
      observer().fire([thumbnail])

      expect(thumbnailVars(container)).toEqual(['0px', '0px', '364px', '205px'])
      expect(container.style.height).toBe('281px')
      manager.teardown()
    })

    it('measures a card once when it and its thumbnail resize together', async () => {
      const { card, thumbnail } = addCardWithThumbnail()
      const manager = createOverlayManager()
      manager.reconcile([card])
      await vi.advanceTimersByTimeAsync(250)

      const measure = vi.spyOn(card, 'getBoundingClientRect')
      observer().fire([card, thumbnail])

      // One update measures the card twice: its own rect and, through
      // computeThumbnailBox, as the thumbnail's origin.
      expect(measure).toHaveBeenCalledTimes(2)
      manager.teardown()
    })

    it('measures every resized card before writing to any container', async () => {
      const cards = [addCardWithThumbnail(), addCardWithThumbnail()]
      const manager = createOverlayManager()
      manager.reconcile(cards.map(({ card }) => card))
      await vi.advanceTimersByTimeAsync(250)

      const calls: string[] = []
      cards.forEach(({ card, thumbnail }, index) => {
        shrinkCard(card, thumbnail)
        const measure = card.getBoundingClientRect
        card.getBoundingClientRect = () => {
          calls.push(`read ${index}`)
          return measure()
        }
      })
      ;(getContainers() as HTMLElement[]).forEach((container, index) => {
        const setProperty = container.style.setProperty.bind(container.style)
        container.style.setProperty = (...args) => {
          calls.push(`write ${index}`)
          setProperty(...args)
        }
      })

      observer().fire(cards.flatMap(({ card, thumbnail }) => [card, thumbnail]))

      const lastRead = calls.lastIndexOf('read 1')
      const firstWrite = calls.indexOf('write 0')
      expect(firstWrite).toBeGreaterThan(lastRead)
      manager.teardown()
    })

    it('follows a thumbnail node that YouTube swaps out', async () => {
      const { card, thumbnail } = addCardWithThumbnail()
      const manager = createOverlayManager()
      manager.reconcile([card])
      await vi.advanceTimersByTimeAsync(250)

      const replacement = document.createElement('yt-thumbnail-view-model')
      setRect(replacement, { left: 100, top: 200, width: 364, height: 205 })
      thumbnail.replaceWith(replacement)
      await vi.advanceTimersByTimeAsync(250)

      expect(observer().observed.has(thumbnail)).toBe(false)
      expect(observer().observed.has(replacement)).toBe(true)
      manager.teardown()
    })

    it('stops observing removed anchors and disconnects on teardown', async () => {
      const first = addCardWithThumbnail()
      const second = addCardWithThumbnail()
      const manager = createOverlayManager()
      manager.reconcile([first.card, second.card])
      await vi.advanceTimersByTimeAsync(0)

      manager.reconcile([second.card])
      expect(observer().observed.has(first.card)).toBe(false)
      expect(observer().observed.has(first.thumbnail)).toBe(false)
      expect(observer().observed.has(second.card)).toBe(true)

      // A late callback for an unmounted anchor must not touch anything.
      expect(() => observer().fire([first.card])).not.toThrow()

      manager.teardown()
      expect(observer().disconnected).toBe(true)
    })
  })

  it('removes the host on teardown', () => {
    const manager = createOverlayManager()
    manager.reconcile([addCard()])

    manager.teardown()

    expect(document.querySelectorAll('ytwl-button-host')).toHaveLength(0)
  })
})
