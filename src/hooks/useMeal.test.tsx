import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { renderHook, waitFor } from '@testing-library/react'
import type { ReactNode } from 'react'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { getMeal } from '../api/meals'
import { useMeal } from './useMeal'

vi.mock('../api/meals')

const wrapper = ({ children }: { children: ReactNode }) => (
  <QueryClientProvider
    client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}
  >
    {children}
  </QueryClientProvider>
)

beforeEach(() => vi.resetAllMocks())

describe('useMeal', () => {
  it('loads the meal', async () => {
    vi.mocked(getMeal).mockResolvedValue({
      meal_id: 'meal_1',
      meal_name: 'Chicken & Rice',
    } as never)

    const { result } = renderHook(() => useMeal('meal_1'), { wrapper })

    await waitFor(() => expect(result.current.isSuccess).toBe(true))
    expect(result.current.data?.meal_name).toBe('Chicken & Rice')
    expect(getMeal).toHaveBeenCalledWith('meal_1', expect.anything())
  })

  it('gives null when there is no such meal', async () => {
    vi.mocked(getMeal).mockResolvedValue(null)

    const { result } = renderHook(() => useMeal('meal_nope'), { wrapper })

    await waitFor(() => expect(result.current.isSuccess).toBe(true))
    expect(result.current.data).toBeNull()
  })

  it('does not load until there is a meal id', () => {
    const { result } = renderHook(() => useMeal(undefined), { wrapper })

    expect(result.current.fetchStatus).toBe('idle')
    expect(getMeal).not.toHaveBeenCalled()
  })

  it('reports an error when the API fails', async () => {
    vi.mocked(getMeal).mockRejectedValue(new Error('down'))

    const { result } = renderHook(() => useMeal('meal_1'), { wrapper })

    await waitFor(() => expect(result.current.isError).toBe(true))
  })
})
