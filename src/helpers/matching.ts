import { hasPath, hasSearch, isVideoUrl } from '~/helpers/browser'
import { getMobileSuggestedMenuHref } from '~/helpers/extracting'

export const elementIsAnchor = (element: Element) => element.tagName === 'A'

export const elementIsInThumbnail = (element: Element) =>
  [
    'YTD-GRID-VIDEO-RENDERER',
    'YTD-RICH-ITEM-RENDERER',
    'YTD-VIDEO-RENDERER',
  ].includes(element.tagName)

const elementIsLockup = (element: Element) =>
  element.classList.contains('yt-lockup-view-model') ||
  element.classList.contains('ytLockupViewModelHost')

// Playlist pages used to list `ytd-playlist-video-renderer`s, but YouTube is
// moving them to the same lockup cards as the watch page sidebar.
export const elementIsInPlaylist = (element: Element) =>
  element.tagName === 'YTD-PLAYLIST-VIDEO-RENDERER' ||
  (elementIsLockup(element) &&
    element.closest('ytd-browse[page-subtype="playlist"]') !== null)

export const elementIsInNotification = (element: Element) =>
  ['YTD-NOTIFICATION-RENDERER'].includes(element.tagName)

// YouTube's three-dots menu in a notification. It hides parts of it with the
// `hidden` attribute rather than removing them, so a button only counts when
// no ancestor inside the notification is hidden. This is a DOM check, not a
// layout check, so it also holds while the drawer is closed.
export const notificationHasMenuButton = (element: Element) =>
  Array.from(
    element.querySelectorAll('#menu yt-icon-button, #menu button'),
  ).some((button) => {
    const hidden = button.closest('[hidden]')
    return !hidden || !element.contains(hidden)
  })

export const elementIsInEndscreenSuggested = (element: Element) =>
  element.classList.contains('ytp-videowall-still')

export const elementIsInModernEndscreenSuggested = (element: Element) =>
  element.classList.contains('ytp-modern-videowall-still')

export const elementIsInPlayerSuggested = (element: Element) =>
  elementIsLockup(element) && !elementIsInPlaylist(element)

export const elementIsInMobilePlayerSuggested = (element: Element) =>
  element.classList.contains('media-item-menu')

export const elementIsOnVideoDetailPage = (element: Element) =>
  element.id === 'top-level-buttons-computed'

// Videos already in Watch Later (or listed on the playlists feed) must not
// offer adding, except in the notification drawer.
export const elementCanAddVideo = (
  element: Element,
  url: string | null,
  enabled: boolean,
) => {
  const isWL = hasSearch(url, 'list', 'WL')
  const isPlaylists = hasPath(url, '/feed/playlists')
  const isWatchLaterItem =
    (elementIsOnVideoDetailPage(element) && isWL) ||
    (elementIsInPlaylist(element) && (isWL || isPlaylists))

  return enabled && (elementIsInNotification(element) || !isWatchLaterItem)
}

export const elementNeedsButton = (element: Element) => {
  if (elementIsAnchor(element)) {
    return isVideoUrl((element as HTMLAnchorElement).href)
  }

  // For video detail page, check if we're on a watch page or shorts page.
  if (elementIsOnVideoDetailPage(element)) {
    return window.location.pathname.match(/^\/(watch|shorts)/)
  }

  // For suggested videos on mobile player page, we need to find the anchor higher up in the hierarchy.
  if (elementIsInMobilePlayerSuggested(element)) {
    return isVideoUrl(getMobileSuggestedMenuHref(element))
  }

  return Array.from(element.querySelectorAll('a')).some((a) =>
    isVideoUrl(a.href),
  )
}
