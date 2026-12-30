import React from 'react'

import SettingsLink from '~/components/SettingsLink'
import useI18n from '~/hooks/useI18n'
import useStorage from '~/hooks/useStorage'
import { ButtonOpacity, ButtonVisibility } from '~/types'

import type { PopupView } from './types'

interface Props {
  onOpen: (view: Exclude<PopupView, 'main'>) => void
}

const MainView = ({ onOpen }: Props) => {
  const { t } = useI18n()

  const [buttonVisibility, setButtonVisibility] = useStorage<string>(
    'buttonVisibility',
    ButtonVisibility.Always,
  )
  const [buttonOpacity, setButtonOpacity] = useStorage<string>(
    'buttonOpacity',
    ButtonOpacity.Full,
  )
  const [fullThumbnailTrigger] = useStorage<boolean>(
    'fullThumbnailTrigger',
    false,
  )
  const [markNotificationsAsRead] = useStorage<boolean>(
    'markNotificationsAsRead',
    false,
  )

  const status = (value: boolean) =>
    value ? t('common.enabled') : t('common.disabled')

  return (
    <>
      <div className="content">
        <h2 className="title">{t('popup.button.title')}</h2>

        <p className="instruction">{t('popup.button.scope')}</p>

        <div className="setting">
          <h3 className="title">{t('popup.button.visibility.title')}</h3>

          <button
            className="button w-half"
            disabled={buttonVisibility === ButtonVisibility.Always}
            onClick={() => setButtonVisibility(ButtonVisibility.Always)}>
            <div className="default">
              <span className="status">
                {t('popup.button.visibility.always')}
              </span>
            </div>
            <div className="hover">
              <span className="status">
                {t('popup.button.visibility.alwaysChange')}
              </span>
            </div>
          </button>

          <button
            className="button w-half"
            disabled={buttonVisibility === ButtonVisibility.Hover}
            onClick={() => setButtonVisibility(ButtonVisibility.Hover)}>
            <div className="default">
              <span className="status">
                {t('popup.button.visibility.hover')}
              </span>
            </div>
            <div className="hover">
              <span className="status">
                {t('popup.button.visibility.hoverChange')}
              </span>
            </div>
          </button>
        </div>

        <div className="setting">
          <h3 className="title">{t('popup.button.opacity.title')}</h3>

          <button
            className="button w-half"
            disabled={buttonOpacity === ButtonOpacity.Full}
            onClick={() => setButtonOpacity(ButtonOpacity.Full)}>
            <div className="default">
              <span className="status">{t('popup.button.opacity.full')}</span>
            </div>
            <div className="hover">
              <span className="status">
                {t('popup.button.opacity.fullChange')}
              </span>
            </div>
          </button>

          <button
            className="button w-half"
            disabled={buttonOpacity === ButtonOpacity.Half}
            onClick={() => setButtonOpacity(ButtonOpacity.Half)}>
            <div className="default">
              <span className="status">{t('popup.button.opacity.half')}</span>
            </div>
            <div className="hover">
              <span className="status">
                {t('popup.button.opacity.halfChange')}
              </span>
            </div>
          </button>
        </div>

        <div className="setting">
          <SettingsLink
            label={t('popup.button.position.title')}
            onClick={() => onOpen('positions')}
          />
        </div>
      </div>

      <div className="content">
        <h2 className="title">{t('popup.more.title')}</h2>

        <div className="setting">
          <SettingsLink
            label={t('popup.general.thumbnailTrigger.title')}
            value={status(fullThumbnailTrigger)}
            onClick={() => onOpen('thumbnail')}
          />
          <SettingsLink
            label={t('popup.general.markRead.title')}
            value={status(markNotificationsAsRead)}
            onClick={() => onOpen('notifications')}
          />
          <SettingsLink
            label={t('popup.general.title')}
            onClick={() => onOpen('general')}
          />
        </div>
      </div>
    </>
  )
}

export default MainView
