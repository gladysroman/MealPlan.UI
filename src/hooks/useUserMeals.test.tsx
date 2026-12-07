import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { renderHook, waitFor } from '@testing-library/react'
import type { ReactNode } from 'react'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { getUserMeals } from '../api/meals'
import { useUserMeals } from './useUserMeals'

vi.mock('../api/meals')

const wrapper = ({ children }: { children: ReactNode }) => (
  <QueryClientProvider
    client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}
  >
    {children}
  </QueryClientProvider>
)

beforeEach(() => vi.resetAllMocks())

describe('useUserMeals', () => {
  it('loads the meals for the user', async () => {
    vi.mocked(getUserMeals).mockResolvedValue([
      { meal_id: 'meal_1', meal_name: 'Chicken & Rice' } as never,
    ])

    const { result } = renderHook(() => useUserMeals('user_1'), { wrapper })

    await waitFor(() => expect(result.current.isSuccess).toBe(true))
    expect(result.current.data?.[0].meal_name).toBe('Chicken & Rice')
    expect(getUserMeals).toHaveBeenCalledWith('user_1', expect.anything())
  })

  it('does not load until there is a user id', () => {
    const { result } = renderHook(() => useUserMeals(undefined), { wrapper })

    expect(result.current.fetchStatus).toBe('idle')
    expect(getUserMeals).not.toHaveBeenCalled()
  })

  it('reports an error when the API fails', async () => {
    vi.mocked(getUserMeals).mockRejectedValue(new Error('down'))

    const { result } = renderHook(() => useUserMeals('user_1'), { wrapper })

    await waitFor(() => expect(result.current.isError).toBe(true))
  })
})
