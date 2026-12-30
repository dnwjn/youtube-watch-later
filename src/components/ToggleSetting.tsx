import React, { type ReactNode } from 'react'

import useI18n from '~/hooks/useI18n'

interface Props {
  // Leave out when the page header already names the setting.
  title?: string
  value: boolean
  onChange: (value: boolean) => void
  children?: ReactNode
}

const ToggleSetting = ({ title, value, onChange, children }: Props) => {
  const { t } = useI18n()

  return (
    <div className={title ? 'setting' : 'setting untitled'}>
      {title && <h3 className="title">{title}</h3>}

      <button className="button" onClick={() => onChange(!value)}>
        <div className="default">
          <span className="status">
            {value ? t('common.enabled') : t('common.disabled')}
          </span>
        </div>
        <div className="hover">
          <span className="status">
            {value ? t('common.disable') : t('common.enable')}
          </span>
        </div>
      </button>

      {children}
    </div>
  )
}

export default ToggleSetting
