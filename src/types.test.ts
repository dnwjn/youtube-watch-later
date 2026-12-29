import { describe, expect, it } from 'vitest'

import { buttonPositionDefault, buttonPositions } from '~/types'

describe('buttonPositionDefault', () => {
  it('uses a known corner for every location', () => {
    Object.values(buttonPositionDefault).forEach((position) => {
      expect(buttonPositions).toContain(position)
    })
  })
})
