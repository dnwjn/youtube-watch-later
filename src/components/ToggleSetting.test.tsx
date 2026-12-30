import { fireEvent, render, screen } from '@testing-library/react'
import React from 'react'
import { describe, expect, it, vi } from 'vitest'

import ToggleSetting from '~/components/ToggleSetting'

describe('ToggleSetting', () => {
  it('shows the title, the state and the description', () => {
    render(
      <ToggleSetting title="Logging" value={false} onChange={vi.fn()}>
        <p>Shows logs.</p>
      </ToggleSetting>,
    )

    expect(screen.getByText('Logging')).toBeInTheDocument()
    expect(screen.getByText('Disabled')).toBeInTheDocument()
    expect(screen.getByText('Shows logs.')).toBeInTheDocument()
  })

  it('leaves the heading out without a title', () => {
    render(<ToggleSetting value={false} onChange={vi.fn()} />)

    expect(screen.queryByRole('heading')).not.toBeInTheDocument()
  })

  it.each([true, false])('flips %s when clicked', (value) => {
    const onChange = vi.fn()
    render(<ToggleSetting title="Logging" value={value} onChange={onChange} />)

    fireEvent.click(screen.getByRole('button'))

    expect(onChange).toHaveBeenCalledWith(!value)
  })
})
