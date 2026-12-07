import { useQuery } from '@tanstack/react-query'
import { getUserMeals } from '../api/meals'

export const userMealsQueryKey = (userId: string | undefined) =>
  ['users', userId, 'meals'] as const

export const useUserMeals = (userId: string | undefined) =>
  useQuery({
    queryKey: userMealsQueryKey(userId),
    queryFn: ({ signal }) => getUserMeals(userId!, signal),
    enabled: userId !== undefined,
  })
