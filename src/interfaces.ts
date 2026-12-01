export interface ButtonLabels {
  add: string
  adding: string
  added: string
  error: string
}

export interface YTData {
  authUser: string | null
  clientTheme: string | null
  clientVersion: string | null
  loggedIn: boolean
  pageId: string | null
  visitorId: string | null
}

export interface Settings {
  buttonOpacity: string
  buttonPositionThumbnail: string
  buttonPositionPlaylist: string
  buttonPositionEndscreenModern: string
  buttonPositionSidebar: string
  buttonPositionNotification: string
  buttonPositionEndscreen: string
  buttonVisibility: string
  loggingEnabled: boolean
  markNotificationsAsRead: boolean
  fullThumbnailTrigger: boolean
  fullThumbnailModifier: string
}

export interface ButtonConfig {
  opacity: string
  position: string
  visibility: string
}

export interface VisitorCookies {
  sapisid: string | null
  sapisid1p: string | null
  sapisid3p: string | null
}

export interface ButtonAnchor {
  element: HTMLElement
  type: 'inline' | 'overlay'
}
