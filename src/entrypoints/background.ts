import packageJson from '@root/package.json'
import { browser } from 'wxt/browser'

import { changelog, type ChangelogVersion } from '~/changelog'
import type { MessageName } from '~/helpers/messaging'
import { readSettings } from '~/helpers/settings'
import { getStored, setStored } from '~/helpers/storage'
import { readVisitorCookies } from '~/helpers/visitor-cookie'
import {
  ButtonPosition,
  ButtonPositionContext,
  buttonPositionDefault,
  buttonPositions,
} from '~/types'

// Locations that offered fewer corners when the legacy single position was
// split per location. The migration still maps onto those, so users coming
// from before that split get the same result as they always did.
const legacyAllowed: Record<string, string[]> = {
  [ButtonPositionContext.Notification]: [
    ButtonPosition.TopRight,
    ButtonPosition.BottomRight,
  ],
  [ButtonPositionContext.Endscreen]: [
    ButtonPosition.TopLeft,
    ButtonPosition.BottomLeft,
  ],
}

const clampToAllowed = (position: string, allowed: string[]): string => {
  if (allowed.includes(position)) return position

  const isTop =
    position === ButtonPosition.TopLeft || position === ButtonPosition.TopRight

  const sameVerticalHalf = allowed.find((candidate) => {
    const candidateIsTop =
      candidate === ButtonPosition.TopLeft ||
      candidate === ButtonPosition.TopRight

    return candidateIsTop === isTop
  })

  return sameVerticalHalf ?? allowed[0]
}

const migrateButtonPosition = async () => {
  const legacyPosition = await getStored<string>('buttonPosition')

  if (!legacyPosition) return

  await Promise.all(
    Object.keys(buttonPositionDefault).map(async (context) => {
      const existing = await getStored<string>(context)

      if (existing) return

      await setStored(
        context,
        clampToAllowed(
          legacyPosition,
          legacyAllowed[context] ?? buttonPositions,
        ),
      )
    }),
  )
}

export default defineBackground(() => {
  browser.runtime.onInstalled.addListener(async ({ reason }) => {
    if (reason === 'update') {
      await migrateButtonPosition()
    }

    if (
      reason === 'update' &&
      changelog.some((c: ChangelogVersion) => c.version === packageJson.version)
    ) {
      const openWhatsNewOnUpdate = await getStored<boolean>(
        'openWhatsNewOnUpdate',
      )

      if (openWhatsNewOnUpdate ?? true) {
        browser.tabs.create({ url: browser.runtime.getURL('/whats-new.html') })
      }
    }
  })

  browser.runtime.onMessage.addListener(
    (message: { name?: MessageName }, sender) => {
      if (message?.name === 'settings') {
        return readSettings().then((data) => ({ data }))
      }

      if (message?.name === 'visitor-cookie') {
        const cookieStoreId = (sender.tab as { cookieStoreId?: string })
          ?.cookieStoreId

        return readVisitorCookies(cookieStoreId).then(
          (data) => ({ data }),
          (error: Error) => ({ error: error.message }),
        )
      }
    },
  )
})
