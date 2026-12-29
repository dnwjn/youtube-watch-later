import { useEffect, useState } from 'react'

import { notificationHasMenuButton } from '~/helpers/matching'

// Whether a notification shows YouTube's three-dots menu, so the button can
// move below it instead of covering it. The menu can render (or be hidden)
// after the button mounts, so it is watched rather than read once.
const useNotificationMenuPresence = (
  isInNotification: boolean,
  element: Element,
) => {
  const [hasMenu, setHasMenu] = useState(
    () => isInNotification && notificationHasMenuButton(element),
  )

  useEffect(() => {
    if (!isInNotification) return

    const update = () => setHasMenu(notificationHasMenuButton(element))
    update()

    const observer = new MutationObserver(update)
    observer.observe(element, {
      subtree: true,
      childList: true,
      attributes: true,
      attributeFilter: ['hidden'],
    })

    return () => observer.disconnect()
  }, [isInNotification, element])

  return hasMenu
}

export default useNotificationMenuPresence
