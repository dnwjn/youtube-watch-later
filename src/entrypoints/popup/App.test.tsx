import { fireEvent, render, screen } from '@testing-library/react'
import React from 'react'
import { beforeEach, describe, expect, it, vi } from 'vitest'

import useStorage from '~/hooks/useStorage'

import Popup from './App'

vi.mock('~/hooks/useStorage', () => ({
  default: vi.fn(),
}))

const mockedUseStorage = vi.mocked(useStorage)

let stored: Record<string, unknown>

beforeEach(() => {
  stored = {}
  mockedUseStorage.mockImplementation(
    (key: string, initialValue: unknown) =>
      [
        key in stored ? stored[key] : initialValue,
        vi.fn(),
        {
          isLoading: false,
        },
      ] as never,
  )
})

const open = (name: RegExp) =>
  fireEvent.click(screen.getByRole('button', { name }))

describe('Popup', () => {
  it('keeps only the button looks and links on the main page', () => {
    render(<Popup />)

    expect(screen.getByText('Button visibility')).toBeInTheDocument()
    expect(screen.getByText('Button opacity')).toBeInTheDocument()
    expect(
      screen.getByRole('button', { name: /^Button position/ }),
    ).toBeInTheDocument()
    expect(screen.queryByText('Language')).not.toBeInTheDocument()
    expect(screen.queryByText('Logging')).not.toBeInTheDocument()
    expect(screen.queryByText('Modifier key')).not.toBeInTheDocument()
  })

  it('shows the stored state on the links', () => {
    stored = { fullThumbnailTrigger: true, markNotificationsAsRead: false }
    render(<Popup />)

    expect(
      screen.getByRole('button', {
        name: 'Add by clicking the thumbnail, Enabled',
      }),
    ).toBeInTheDocument()
    expect(
      screen.getByRole('button', {
        name: 'Mark notifications as read, Disabled',
      }),
    ).toBeInTheDocument()
  })

  it.each([
    [/^Button position/, 'Grid videos'],
    [/^Add by clicking the thumbnail/, /holding the modifier key/],
    [/^Mark notifications as read/, /only affects the button inside/],
    [/^General settings/, 'Logging'],
  ])('opens %s and goes back to the main page', (link, content) => {
    render(<Popup />)

    open(link)

    expect(screen.getByText(content)).toBeInTheDocument()
    expect(screen.queryByText('Button visibility')).not.toBeInTheDocument()
    expect(
      screen.getByRole('button', { name: "What's new" }),
    ).toBeInTheDocument()

    open(/^Back$/)

    expect(screen.getByText('Button visibility')).toBeInTheDocument()
  })

  it('shows the full footer on the main page', () => {
    render(<Popup />)

    expect(screen.getByRole('button', { name: 'Contact' })).toBeInTheDocument()
    expect(
      screen.getByRole('button', { name: "What's new" }),
    ).toBeInTheDocument()
  })
})
