import { useEffect } from 'react'
import { cleanUpLeftoverSideDishes } from '../lib/leftoverSideDishes'

export const useLeftoverCleanup = (userId: string, open: boolean) => {
  useEffect(() => {
    cleanUpLeftoverSideDishes(userId).catch(() => undefined)
  }, [userId, open])
}
