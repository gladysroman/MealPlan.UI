import { useMutation, useQueryClient } from '@tanstack/react-query'
import { useRef } from 'react'
import { ApiError } from '../api/apiClient'
import { createMeal } from '../api/meals'
import type { CreateMealRequest } from '../api/meals'
import { createSideDish } from '../api/sideDishes'
import type { CreateSideDishRequest } from '../api/sideDishes'
import { deleteUnlessInMeal } from '../lib/leftoverSideDishes'
import { addPendingId, removePendingId } from '../lib/pendingSideDishes'
import { userMealsQueryKey } from './useUserMeals'

export type CreateMealInput = {
  sideDishes: CreateSideDishRequest[]
  meal: Omit<CreateMealRequest, 'side_dish_ids'>
}

export class SideDishSaveError extends Error {
  readonly sideDishName: string
  readonly cause: unknown

  constructor(sideDishName: string, cause: unknown) {
    super(`Could not save the side dish "${sideDishName}"`)
    this.name = 'SideDishSaveError'
    this.sideDishName = sideDishName
    this.cause = cause
  }
}

type CreatedSideDish = { request: string; id: string }

const createdIds = (items: (CreatedSideDish | undefined)[]): string[] =>
  items.flatMap((item) => (item ? [item.id] : []))

const hasItems = (body: unknown, key: string): boolean => {
  if (typeof body !== 'object' || body === null) return false
  const value = (body as Record<string, unknown>)[key]
  return Array.isArray(value) && value.length > 0
}

const isSideDishIdsError = (error: unknown): boolean =>
  error instanceof ApiError &&
  ((error.status === 400 && hasItems(error.body, 'missing_side_dish_ids')) ||
    (error.status === 409 &&
      hasItems(error.body, 'side_dish_ids_in_other_meals')))

export const useCreateMeal = (userId: string) => {
  const queryClient = useQueryClient()
  const created = useRef<(CreatedSideDish | undefined)[]>([])

  const deleteAll = async (ids: string[]): Promise<number> => {
    try {
      return await deleteUnlessInMeal(userId, ids)
    } catch {
      return ids.length
    }
  }

  const mutation = useMutation({
    mutationFn: async ({ sideDishes, meal }: CreateMealInput) => {
      const ids: string[] = []

      for (const [index, sideDish] of sideDishes.entries()) {
        const request = JSON.stringify(sideDish)
        const existing = created.current[index]
        if (existing?.request === request) {
          ids.push(existing.id)
          continue
        }
        if (existing) {
          // Forgotten before the delete, so a failure can't leave the row pointing
          // at a side dish that is gone.
          created.current[index] = undefined
          await deleteAll([existing.id])
        }
        let side_dish_id: string
        try {
          ;({ side_dish_id } = await createSideDish(sideDish))
        } catch (error) {
          throw new SideDishSaveError(sideDish.side_dish_name, error)
        }
        addPendingId(userId, side_dish_id)
        created.current[index] = { request, id: side_dish_id }
        ids.push(side_dish_id)
      }

      const extras = created.current.splice(sideDishes.length)
      await deleteAll(createdIds(extras))

      let saved
      try {
        saved = await createMeal({ ...meal, side_dish_ids: ids })
      } catch (error) {
        if (isSideDishIdsError(error)) created.current = []
        throw error
      }
      ids.forEach((id) => removePendingId(userId, id))
      created.current = []
      return saved
    },
    onSuccess: () =>
      queryClient.invalidateQueries({ queryKey: userMealsQueryKey(userId) }),
  })

  const discardCreated = async (): Promise<number> => {
    const ids = createdIds(created.current)
    created.current = []
    return deleteAll(ids)
  }

  return { ...mutation, discardCreated }
}
