import { useEffect, useState } from 'react'

import { getButtonLabels } from '~/helpers/system'
import type { ButtonLabels } from '~/interfaces'

// The labels come from the isolated world (the MAIN world has no extension
// i18n) and reload when the user changes the language.
const useButtonLabels = () => {
  const [labels, setLabels] = useState<ButtonLabels | null>(null)

  useEffect(() => {
    const loadLabels = () =>
      getButtonLabels()
        .then(setLabels)
        .catch(() => {})

    loadLabels()
    window.addEventListener('ytwl-language-changed', loadLabels)

    return () => window.removeEventListener('ytwl-language-changed', loadLabels)
  }, [])

  return labels
}

export default useButtonLabels
