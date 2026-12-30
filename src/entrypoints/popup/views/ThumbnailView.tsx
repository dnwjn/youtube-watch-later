import React from 'react'

import ToggleSetting from '~/components/ToggleSetting'
import useI18n from '~/hooks/useI18n'
import useStorage from '~/hooks/useStorage'
import { ThumbnailModifier } from '~/types'

const thumbnailModifiers = [
  { value: ThumbnailModifier.Alt, label: 'Alt / Option' },
  { value: ThumbnailModifier.Ctrl, label: 'Ctrl / Cmd' },
  { value: ThumbnailModifier.Shift, label: 'Shift' },
]

const ThumbnailView = () => {
  const { t } = useI18n()

  const [fullThumbnailTrigger, setFullThumbnailTrigger] = useStorage<boolean>(
    'fullThumbnailTrigger',
    false,
  )
  const [fullThumbnailModifier, setFullThumbnailModifier] = useStorage<string>(
    'fullThumbnailModifier',
    ThumbnailModifier.Alt,
  )

  return (
    <div className="content">
      <ToggleSetting
        value={fullThumbnailTrigger}
        onChange={setFullThumbnailTrigger}>
        <p className="instruction spacing">
          {t('popup.general.thumbnailTrigger.description')}
        </p>

        {fullThumbnailTrigger && (
          <>
            <h3 className="title spacing">
              {t('popup.general.thumbnailTrigger.modifier')}
            </h3>

            {[
              ...thumbnailModifiers,
              {
                value: ThumbnailModifier.Always,
                label: t('popup.button.visibility.always'),
              },
            ].map(({ value, label }) => (
              <button
                key={value}
                className="button w-half"
                disabled={fullThumbnailModifier === value}
                onClick={() => setFullThumbnailModifier(value)}>
                <div className="default">
                  <span className="status">{label}</span>
                </div>
                <div className="hover">
                  <span className="status">
                    {t('popup.general.thumbnailTrigger.choose')}
                  </span>
                </div>
              </button>
            ))}

            {fullThumbnailModifier === ThumbnailModifier.Always && (
              <p className="instruction spacing">
                {t('popup.general.thumbnailTrigger.alwaysWarning')}
              </p>
            )}
          </>
        )}
      </ToggleSetting>
    </div>
  )
}

export default ThumbnailView
