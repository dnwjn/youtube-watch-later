import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

import { addVideoToWatchLater } from '~/helpers/add-video'
import type { YTData } from '~/interfaces'
import { useWatchLaterStore } from '~/store'

const addToWatchLater = vi.fn()
const markNotificationAsRead = vi.fn()

vi.mock('~/helpers/api', () => ({
  addToWatchLater: (...args: unknown[]) => addToWatchLater(...args),
  markNotificationAsRead: (...args: unknown[]) =>
    markNotificationAsRead(...args),
}))

const ytData = { loggedIn: true } as YTData
const card = document.createElement('ytd-rich-item-renderer')

const state = () => useWatchLaterStore.getState()

beforeEach(() => {
  vi.useFakeTimers()
  addToWatchLater.mockReset()
  markNotificationAsRead.mockReset()
  useWatchLaterStore.setState({
    ytData,
    addedVideoIds: new Set(),
    pendingVideoIds: new Set(),
    erroredVideoIds: new Set(),
  })
})

afterEach(() => {
  vi.useRealTimers()
})

describe('addVideoToWatchLater', () => {
  it('marks the video pending, then added', async () => {
    addToWatchLater.mockResolvedValue(undefined)

    addVideoToWatchLater(card, 'abc')
    expect(state().pendingVideoIds.has('abc')).toBe(true)

    await vi.advanceTimersByTimeAsync(0)
    expect(state().pendingVideoIds.has('abc')).toBe(false)
    expect(state().addedVideoIds.has('abc')).toBe(true)
    expect(addToWatchLater).toHaveBeenCalledWith(ytData, 'abc')
  })

  it('marks the video errored, then clears the error after a while', async () => {
    addToWatchLater.mockRejectedValue(new Error('nope'))

    addVideoToWatchLater(card, 'abc')
    await vi.advanceTimersByTimeAsync(0)
    expect(state().erroredVideoIds.has('abc')).toBe(true)
    expect(state().addedVideoIds.has('abc')).toBe(false)

    await vi.advanceTimersByTimeAsync(2000)
    expect(state().erroredVideoIds.has('abc')).toBe(false)
  })

  it('adds a video only once while it is pending or added', async () => {
    addToWatchLater.mockResolvedValue(undefined)

    addVideoToWatchLater(card, 'abc')
    addVideoToWatchLater(card, 'abc')
    await vi.advanceTimersByTimeAsync(0)
    addVideoToWatchLater(card, 'abc')

    expect(addToWatchLater).toHaveBeenCalledTimes(1)
  })

  it('does nothing without page data', () => {
    useWatchLaterStore.setState({ ytData: null })

    addVideoToWatchLater(card, 'abc')

    expect(addToWatchLater).not.toHaveBeenCalled()
  })

  it('marks the notification as read for notification cards', async () => {
    addToWatchLater.mockResolvedValue(undefined)
    const notification = document.createElement('ytd-notification-renderer')

    addVideoToWatchLater(notification, 'abc')
    await vi.advanceTimersByTimeAsync(0)

    expect(markNotificationAsRead).toHaveBeenCalledWith(ytData, notification)
  })
})
