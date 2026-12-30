import { fireEvent, render, screen } from '@testing-library/react'
import React from 'react'
import { describe, expect, it, vi } from 'vitest'

import SettingsLink from '~/components/SettingsLink'

describe('SettingsLink', () => {
  it('names the button after its label and value', () => {
    render(<SettingsLink label="Logging" value="Enabled" onClick={vi.fn()} />)

    expect(
      screen.getByRole('button', { name: 'Logging, Enabled' }),
    ).toBeInTheDocument()
  })

  it('leaves the value out when there is none', () => {
    render(<SettingsLink label="Logging" onClick={vi.fn()} />)

    expect(screen.getByRole('button', { name: 'Logging' })).toBeInTheDocument()
  })

  it('calls onClick when clicked', () => {
    const onClick = vi.fn()
    render(<SettingsLink label="Logging" onClick={onClick} />)

    fireEvent.click(screen.getByRole('button'))

    expect(onClick).toHaveBeenCalledOnce()
  })
})
