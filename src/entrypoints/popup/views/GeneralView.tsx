import React from 'react'

import Dropdown from '~/components/Dropdown'
import ToggleSetting from '~/components/ToggleSetting'
import {
  DEFAULT_LANGUAGE,
  isLanguage,
  LANGUAGES,
  type Language,
} from '~/helpers/i18n'
import useI18n from '~/hooks/useI18n'
import useStorage from '~/hooks/useStorage'

const GeneralView = () => {
  const { t, language } = useI18n()

  const [, setLanguage] = useStorage<Language>('language', DEFAULT_LANGUAGE)
  const [openWhatsNewOnUpdate, setOpenWhatsNewOnUpdate] = useStorage<boolean>(
    'openWhatsNewOnUpdate',
    true,
  )
  const [isLogging, setIsLogging] = useStorage<boolean>('isLogging', false)

  return (
    <div className="content">
      <div className="setting">
        <h3 className="title" id="language-title">
          {t('popup.general.language.title')}
        </h3>

        <Dropdown
          value={language}
          labelledBy="language-title"
          options={[
            { value: 'auto', label: t('popup.general.language.auto') },
            ...Object.entries(LANGUAGES).map(([value, label]) => ({
              value,
              label,
            })),
          ]}
          onChange={(value) => {
            if (isLanguage(value)) setLanguage(value)
          }}
        />

        <p className="instruction spacing">
          {t('popup.general.language.description')}
        </p>
      </div>

      <ToggleSetting
        title={t('popup.general.whatsNew.title')}
        value={openWhatsNewOnUpdate}
        onChange={setOpenWhatsNewOnUpdate}>
        <p className="instruction spacing">
          {t('popup.general.whatsNew.description')}
        </p>
      </ToggleSetting>

      <ToggleSetting
        title={t('popup.general.logging.title')}
        value={isLogging}
        onChange={setIsLogging}>
        <p className="instruction spacing">
          {t('popup.general.logging.description')}
        </p>
      </ToggleSetting>
    </div>
  )
}

export default GeneralView
