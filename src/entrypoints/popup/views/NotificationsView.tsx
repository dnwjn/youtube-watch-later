import React from 'react'

import ToggleSetting from '~/components/ToggleSetting'
import useI18n from '~/hooks/useI18n'
import useStorage from '~/hooks/useStorage'

const NotificationsView = () => {
  const { t } = useI18n()

  const [markNotificationsAsRead, setMarkNotificationsAsRead] =
    useStorage<boolean>('markNotificationsAsRead', false)

  return (
    <div className="content">
      <ToggleSetting
        value={markNotificationsAsRead}
        onChange={setMarkNotificationsAsRead}>
        <p className="instruction spacing">
          {t('popup.general.markRead.description')}
        </p>

        <p className="instruction spacing">
          {t('popup.general.markRead.scope')}
        </p>
      </ToggleSetting>
    </div>
  )
}

export default NotificationsView
