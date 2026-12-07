import { useQuery } from '@tanstack/react-query'
import { getMeal } from '../api/meals'

export const useMeal = (mealId: string | undefined) =>
  useQuery({
    queryKey: ['meals', mealId],
    queryFn: ({ signal }) => getMeal(mealId!, signal),
    enabled: mealId !== undefined,
  })
