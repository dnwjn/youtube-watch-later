import { act, render } from '@testing-library/react'
import React from 'react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

import ThumbnailTriggerOverlay from '~/components/ThumbnailTriggerOverlay'
import type { YTData } from '~/interfaces'
import { useWatchLaterStore } from '~/store'
import { ThumbnailModifier } from '~/types'

vi.mock('~/hooks/useButtonLabels', () => ({
  default: () => ({
    add: 'Add to Watch Later',
    adding: 'Adding...',
    added: 'Added to Watch Later',
    error: 'Could not add to Watch Later',
  }),
}))

const makeCard = () => {
  const card = document.createElement('ytd-rich-item-renderer')
  card.innerHTML = `
    <ytd-thumbnail>
      <a href="https://www.youtube.com/watch?v=abc"></a>
    </ytd-thumbnail>
  `
  document.body.appendChild(card)
  // jsdom has no layout, so give the thumbnail a box.
  const thumb = card.querySelector('ytd-thumbnail') as HTMLElement
  thumb.getBoundingClientRect = () =>
    ({ left: 0, top: 0, width: 300, height: 170 }) as DOMRect
  card.getBoundingClientRect = () =>
    ({ left: 0, top: 0, width: 300, height: 250 }) as DOMRect

  return card
}

const setup = (
  state: Partial<ReturnType<typeof useWatchLaterStore.getState>>,
) =>
  useWatchLaterStore.setState({
    ytData: { loggedIn: true } as YTData,
    enabled: true,
    url: 'https://www.youtube.com/',
    thumbnailTrigger: { enabled: true, modifier: ThumbnailModifier.Alt },
    modifierHeld: true,
    ...state,
  })

beforeEach(() => {
  useWatchLaterStore.setState({
    addedVideoIds: new Set(),
    pendingVideoIds: new Set(),
    erroredVideoIds: new Set(),
    modifierHeld: false,
    hoveredCard: null,
  })
})

afterEach(() => {
  document.body.innerHTML = ''
})

const renderOverlay = (card: HTMLElement) =>
  render(
    <ThumbnailTriggerOverlay anchor={{ element: card, type: 'overlay' }} />,
  )

const hover = (card: HTMLElement) =>
  act(() => {
    useWatchLaterStore.getState().setHoveredCard(card)
  })

describe('ThumbnailTriggerOverlay', () => {
  it('shows over a hovered card while the modifier is held', () => {
    setup({})
    const card = makeCard()
    const { container } = renderOverlay(card)

    expect(container.querySelector('.trigger-overlay')).toBeNull()

    hover(card)

    expect(container.querySelector('.trigger-overlay')).toHaveTextContent(
      'Add to Watch Later',
    )
  })

  it('stays hidden without the modifier', () => {
    setup({ modifierHeld: false })
    const card = makeCard()
    const { container } = renderOverlay(card)

    hover(card)

    expect(container.querySelector('.trigger-overlay')).toBeNull()
  })

  it('stays hidden when the feature is off or logged out', () => {
    const card = makeCard()
    const { container } = renderOverlay(card)
    hover(card)

    act(() => setup({ thumbnailTrigger: { enabled: false, modifier: 'alt' } }))
    expect(container.querySelector('.trigger-overlay')).toBeNull()

    act(() => setup({ enabled: false }))
    expect(container.querySelector('.trigger-overlay')).toBeNull()
  })

  it('is not shown in always mode', () => {
    setup({
      thumbnailTrigger: { enabled: true, modifier: ThumbnailModifier.Always },
    })
    const card = makeCard()
    const { container } = renderOverlay(card)

    hover(card)

    expect(container.querySelector('.trigger-overlay')).toBeNull()
  })

  it('reflects the add progress of the video', () => {
    setup({})
    const card = makeCard()
    const { container } = renderOverlay(card)
    hover(card)

    act(() => useWatchLaterStore.getState().markVideoAsPending('abc'))
    expect(container.querySelector('.trigger-overlay')).toHaveTextContent(
      'Adding...',
    )

    act(() => useWatchLaterStore.getState().markVideoAsAdded('abc'))
    expect(container.querySelector('.trigger-overlay')).toHaveClass('success')

    act(() => {
      useWatchLaterStore.setState({ addedVideoIds: new Set() })
      useWatchLaterStore.getState().markVideoAsErrored('abc')
    })
    expect(container.querySelector('.trigger-overlay')).toHaveClass('error')
  })

  it('stays shown when the card is left for the hover preview', () => {
    setup({})
    const card = makeCard()
    const { container } = renderOverlay(card)
    hover(card)

    act(() => {
      card.dispatchEvent(new MouseEvent('mouseleave'))
    })

    expect(container.querySelector('.trigger-overlay')).not.toBeNull()
  })

  it('hides once another card is hovered', () => {
    setup({})
    const card = makeCard()
    const { container } = renderOverlay(card)
    hover(card)

    act(() => useWatchLaterStore.getState().setHoveredCard(makeCard()))

    expect(container.querySelector('.trigger-overlay')).toBeNull()
  })

  it('picks up a pointer already over the card on mount', () => {
    setup({})
    const card = makeCard()
    card.matches = ((selector: string) =>
      selector === ':hover') as unknown as Element['matches']
    const { container } = renderOverlay(card)

    expect(container.querySelector('.trigger-overlay')).not.toBeNull()
  })

  it('stays hidden on Watch Later playlist items', () => {
    const card = document.createElement('ytd-playlist-video-renderer')
    card.innerHTML = `<ytd-thumbnail><a href="https://www.youtube.com/watch?v=abc"></a></ytd-thumbnail>`
    document.body.appendChild(card)
    card.getBoundingClientRect = () =>
      ({ left: 0, top: 0, width: 300, height: 170 }) as DOMRect
    setup({ url: 'https://www.youtube.com/playlist?list=WL' })
    const { container } = renderOverlay(card)

    hover(card)

    expect(container.querySelector('.trigger-overlay')).toBeNull()
  })
})
