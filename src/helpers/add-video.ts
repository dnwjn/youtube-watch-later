import { addToWatchLater, markNotificationAsRead } from '~/helpers/api'
import { elementIsInNotification } from '~/helpers/matching'
import { useWatchLaterStore } from '~/store'

const ERROR_DISPLAY_MS = 2000

// Shared by the button and the thumbnail trigger. Progress lives in the store,
// keyed by video id, so every button/overlay showing the video follows along.
export const addVideoToWatchLater = (element: Element, videoId: string) => {
  const state = useWatchLaterStore.getState()
  const { ytData } = state

  if (!ytData) return
  if (
    state.pendingVideoIds.has(videoId) ||
    state.addedVideoIds.has(videoId) ||
    state.erroredVideoIds.has(videoId)
  ) {
    return
  }

  state.markVideoAsPending(videoId)

  addToWatchLater(ytData, videoId)
    .then(() => {
      state.markVideoAsAdded(videoId)

      if (elementIsInNotification(element)) {
        markNotificationAsRead(ytData, element)
      }
    })
    .catch(() => {
      state.markVideoAsErrored(videoId)
      setTimeout(() => state.clearVideoError(videoId), ERROR_DISPLAY_MS)
    })
}
