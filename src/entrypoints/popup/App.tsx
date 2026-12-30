import React, { useEffect, useState } from 'react'

import ButtonPositionSettings from '~/components/ButtonPositionSettings'
import ExtensionFooter from '~/components/ExtensionFooter'
import ExtensionHeader from '~/components/ExtensionHeader'
import type { MessageKey } from '~/helpers/i18n'
import useI18n from '~/hooks/useI18n'

import GeneralView from './views/GeneralView'
import MainView from './views/MainView'
import NotificationsView from './views/NotificationsView'
import ThumbnailView from './views/ThumbnailView'
import type { PopupView } from './views/types'

import '~/css/popup.css'

const subViews = {
  positions: {
    title: 'buttonPosition.title',
    Component: ButtonPositionSettings,
  },
  thumbnail: {
    title: 'popup.general.thumbnailTrigger.title',
    Component: ThumbnailView,
  },
  notifications: {
    title: 'popup.general.markRead.title',
    Component: NotificationsView,
  },
  general: { title: 'popup.general.title', Component: GeneralView },
} satisfies Record<
  Exclude<PopupView, 'main'>,
  { title: MessageKey; Component: React.ComponentType }
>

const Popup = () => {
  const { t } = useI18n()
  const [view, setView] = useState<PopupView>('main')

  useEffect(() => {
    document.title = t('popup.title')
  }, [t])

  useEffect(() => {
    document.body.scrollTop = 0
    document.documentElement.scrollTop = 0
  }, [view])

  const subView = view === 'main' ? null : subViews[view]

  // Only the header and the content change per page; the footer stays the same.
  return (
    <div className="popup-root">
      {subView ? (
        <>
          <ExtensionHeader
            title={t(subView.title)}
            onBack={() => setView('main')}
          />
          <subView.Component />
        </>
      ) : (
        <>
          <ExtensionHeader title={t('popup.title')} />
          <MainView onOpen={setView} />
        </>
      )}

      <ExtensionFooter showWhatsNew />
    </div>
  )
}

export default Popup
