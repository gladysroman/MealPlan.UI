import { ApiError } from '../api/apiClient'
import { getUserMeals } from '../api/meals'
import { deleteSideDish } from '../api/sideDishes'
import { readPendingIdsOlderThan, removePendingId } from './pendingSideDishes'

export const deleteAndForget = async (
  userId: string,
  sideDishId: string,
): Promise<boolean> => {
  try {
    await deleteSideDish(sideDishId)
  } catch (error) {
    if (!(error instanceof ApiError && error.status === 404)) return false
  }
  removePendingId(userId, sideDishId)
  return true
}

// A delete does not check for a meal, and a save that looked failed may
// have saved the meal after all.
export const deleteUnlessInMeal = async (
  userId: string,
  sideDishIds: string[],
): Promise<number> => {
  if (sideDishIds.length === 0) return 0

  const meals = await getUserMeals(userId)
  const inMeals = new Set(
    meals.flatMap((meal) => meal.side_dishes.map((item) => item.side_dish_id)),
  )

  let failed = 0
  for (const id of sideDishIds) {
    if (inMeals.has(id)) {
      removePendingId(userId, id)
    } else if (!(await deleteAndForget(userId, id))) {
      failed += 1
    }
  }
  return failed
}

// Longer than any save, so one still running in another tab is left alone.
export const LEFTOVER_MIN_AGE_MS = 5 * 60_000

export const cleanUpLeftoverSideDishes = async (
  userId: string,
): Promise<void> => {
  await deleteUnlessInMeal(
    userId,
    readPendingIdsOlderThan(userId, LEFTOVER_MIN_AGE_MS),
  )
}
