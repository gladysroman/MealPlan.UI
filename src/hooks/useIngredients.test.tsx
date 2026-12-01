import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { renderHook, waitFor } from '@testing-library/react'
import type { ReactNode } from 'react'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { getIngredients } from '../api/ingredients'
import { useIngredients } from './useIngredients'

vi.mock('../api/ingredients')

const wrapper = ({ children }: { children: ReactNode }) => (
  <QueryClientProvider
    client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}
  >
    {children}
  </QueryClientProvider>
)

beforeEach(() => vi.resetAllMocks())

describe('useIngredients', () => {
  it('loads the ingredient list', async () => {
    vi.mocked(getIngredients).mockResolvedValue([
      { ingredient_id: 'ing_001', name: 'Chicken' } as never,
    ])

    const { result } = renderHook(() => useIngredients(), { wrapper })

    await waitFor(() => expect(result.current.isSuccess).toBe(true))
    expect(result.current.data?.[0].name).toBe('Chicken')
  })

  it('reports an error when the API fails', async () => {
    vi.mocked(getIngredients).mockRejectedValue(new Error('down'))

    const { result } = renderHook(() => useIngredients(), { wrapper })

    await waitFor(() => expect(result.current.isError).toBe(true))
  })
})
