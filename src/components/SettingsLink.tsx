import React from 'react'

interface Props {
  label: string
  value?: string
  onClick: () => void
}

const SettingsLink = ({ label, value, onClick }: Props) => (
  <button
    type="button"
    className="button settings-link"
    aria-label={value ? `${label}, ${value}` : label}
    onClick={onClick}>
    <span className="label">{label}</span>
    {value && <span className="value">{value}</span>}
    <span className="arrow" aria-hidden="true">
      →
    </span>
  </button>
)

export default SettingsLink
