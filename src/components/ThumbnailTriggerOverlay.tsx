import React, { useEffect, useMemo } from 'react'

import WatchLaterIcon from '~/components/WatchLaterIcon'
import { getVideoId } from '~/helpers/extracting'
import { elementCanAddVideo } from '~/helpers/matching'
import { computeThumbnailBox } from '~/helpers/overlay'
import useButtonLabels from '~/hooks/useButtonLabels'
import type { ButtonAnchor } from '~/interfaces'
import { useWatchLaterStore } from '~/store'
import { ButtonStatus, ThumbnailModifier } from '~/types'

// Dims the hovered thumbnail while the trigger modifier is held, so it is
// clear a click will add the video instead of opening it. Purely visual
// (`pointer-events: none`): the click itself is handled by
// `watchThumbnailTrigger`.
const ThumbnailTriggerOverlay = ({ anchor }: { anchor: ButtonAnchor }) => {
  const { element } = anchor
  const labels = useButtonLabels()

  const active = useWatchLaterStore(
    (state) =>
      state.enabled &&
      state.thumbnailTrigger.enabled &&
      state.thumbnailTrigger.modifier !== ThumbnailModifier.Always &&
      state.modifierHeld,
  )
  const url = useWatchLaterStore((state) => state.url)
  // Set by `watchThumbnailTrigger` from `mouseover`, so it holds while
  // YouTube's preview player covers the thumbnail and across remounts.
  const isHovered = useWatchLaterStore((state) => state.hoveredCard === element)
  const videoId = useMemo(() => getVideoId(element), [element])
  const isAdded = useWatchLaterStore(
    (state) => !!videoId && state.addedVideoIds.has(videoId),
  )
  const isErrored = useWatchLaterStore(
    (state) => !!videoId && state.erroredVideoIds.has(videoId),
  )
  const isPending = useWatchLaterStore(
    (state) => !!videoId && state.pendingVideoIds.has(videoId),
  )
  // A remount under a stationary pointer gets no new `mouseover`.
  useEffect(() => {
    const { hoveredCard, setHoveredCard } = useWatchLaterStore.getState()

    if (!hoveredCard && element.matches(':hover')) setHoveredCard(element)
  }, [element])

  if (!active || !videoId) return null
  if (!isHovered) return null
  if (!elementCanAddVideo(element, url, true)) return null

  const { offsetX, offsetY, width, height } = computeThumbnailBox(element)

  if (width <= 0 || height <= 0) return null

  let status: number = ButtonStatus.Default
  if (isAdded) status = ButtonStatus.Success
  else if (isErrored) status = ButtonStatus.Error
  else if (isPending) status = ButtonStatus.Loading

  const label = labels
    ? {
        [ButtonStatus.Loading]: labels.adding,
        [ButtonStatus.Success]: labels.added,
        [ButtonStatus.Error]: labels.error,
      }[status] || labels.add
    : undefined

  const classes = ['trigger-overlay']
  if (status === ButtonStatus.Success) classes.push('success')
  if (status === ButtonStatus.Error) classes.push('error')

  return (
    <div
      className={classes.join(' ')}
      style={{
        left: `${Math.round(offsetX)}px`,
        top: `${Math.round(offsetY)}px`,
        width: `${Math.round(width)}px`,
        height: `${Math.round(height)}px`,
      }}>
      <div className="trigger-overlay-icon">
        <WatchLaterIcon status={status} />
      </div>
      <span className="trigger-overlay-label">{label}</span>
    </div>
  )
}

export default ThumbnailTriggerOverlay
