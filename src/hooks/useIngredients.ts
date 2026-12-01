import { useQuery } from '@tanstack/react-query'
import { getIngredients } from '../api/ingredients'

export const useIngredients = () =>
  useQuery({
    queryKey: ['ingredients'],
    queryFn: ({ signal }) => getIngredients(signal),
    staleTime: 5 * 60_000,
  })
