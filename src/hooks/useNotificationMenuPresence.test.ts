import { act, renderHook } from '@testing-library/react'
import { afterEach, describe, expect, it } from 'vitest'

import useNotificationMenuPresence from '~/hooks/useNotificationMenuPresence'

const createNotification = () => {
  const element = document.createElement('ytd-notification-renderer')
  element.innerHTML = '<div id="menu"></div>'
  document.body.appendChild(element)
  return element
}

const addMenuButton = (element: Element) => {
  const button = document.createElement('yt-icon-button')
  element.querySelector('#menu')!.appendChild(button)
  return button
}

// MutationObserver callbacks run as microtasks.
const flush = () => act(() => Promise.resolve())

afterEach(() => {
  document.body.innerHTML = ''
})

describe('useNotificationMenuPresence', () => {
  it('reports a menu that is present on mount', () => {
    const element = createNotification()
    addMenuButton(element)

    const { result } = renderHook(() =>
      useNotificationMenuPresence(true, element),
    )

    expect(result.current).toBe(true)
  })

  it('picks up a menu that renders after mount', async () => {
    const element = createNotification()
    const { result } = renderHook(() =>
      useNotificationMenuPresence(true, element),
    )
    expect(result.current).toBe(false)

    addMenuButton(element)
    await flush()

    expect(result.current).toBe(true)
  })

  it('follows the menu being hidden and shown again', async () => {
    const element = createNotification()
    const button = addMenuButton(element)
    const { result } = renderHook(() =>
      useNotificationMenuPresence(true, element),
    )

    button.setAttribute('hidden', '')
    await flush()
    expect(result.current).toBe(false)

    button.removeAttribute('hidden')
    await flush()
    expect(result.current).toBe(true)
  })

  it('is always false while disabled', async () => {
    const element = createNotification()
    addMenuButton(element)

    const { result } = renderHook(() =>
      useNotificationMenuPresence(false, element),
    )
    await flush()

    expect(result.current).toBe(false)
  })

  it('drops the menu once disabled, e.g. when moving off the top-right corner', () => {
    const element = createNotification()
    addMenuButton(element)
    const { result, rerender } = renderHook(
      ({ enabled }) => useNotificationMenuPresence(enabled, element),
      { initialProps: { enabled: true } },
    )
    expect(result.current).toBe(true)

    rerender({ enabled: false })

    expect(result.current).toBe(false)
  })
})
