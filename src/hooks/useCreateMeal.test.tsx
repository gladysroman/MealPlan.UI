import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { act, renderHook } from '@testing-library/react'
import type { ReactNode } from 'react'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { ApiError } from '../api/apiClient'
import { createMeal, getUserMeals } from '../api/meals'
import { createSideDish, deleteSideDish } from '../api/sideDishes'
import type { CreateSideDishRequest } from '../api/sideDishes'
import { readPendingIds } from '../lib/pendingSideDishes'
import { SideDishSaveError, useCreateMeal } from './useCreateMeal'
import { userMealsQueryKey } from './useUserMeals'

vi.mock('../api/sideDishes')
vi.mock('../api/meals')

const sideDish = (name: string): CreateSideDishRequest => ({
  side_dish_name: name,
  side_dish_description: '',
  cooking_recipe: `Cook the ${name}.`,
  ingredients: [],
})

const wrapper = ({ children }: { children: ReactNode }) => (
  <QueryClientProvider
    client={
      new QueryClient({ defaultOptions: { mutations: { retry: false } } })
    }
  >
    {children}
  </QueryClientProvider>
)

const USER = 'usr_1'
const meal = { servings: 2, meal_name: 'Dinner' }

beforeEach(() => {
  vi.resetAllMocks()
  localStorage.clear()
  let next = 0
  vi.mocked(createSideDish).mockImplementation(async () => {
    next += 1
    return { side_dish_id: `sd_${next}` } as never
  })
  vi.mocked(createMeal).mockResolvedValue({ meal_id: 'm_1' } as never)
  vi.mocked(deleteSideDish).mockResolvedValue(undefined)
  vi.mocked(getUserMeals).mockResolvedValue([])
})

describe('useCreateMeal', () => {
  it('creates each side dish, then the meal with their ids', async () => {
    const { result } = renderHook(() => useCreateMeal(USER), { wrapper })

    await act(() =>
      result.current.mutateAsync({
        sideDishes: [sideDish('Chicken'), sideDish('Rice')],
        meal,
      }),
    )

    expect(createSideDish).toHaveBeenCalledTimes(2)
    expect(createMeal).toHaveBeenCalledWith({
      ...meal,
      side_dish_ids: ['sd_1', 'sd_2'],
    })
  })

  it('refreshes the list of meals after the meal is saved', async () => {
    const client = new QueryClient({
      defaultOptions: { mutations: { retry: false } },
    })
    const invalidate = vi.spyOn(client, 'invalidateQueries')
    const sharedWrapper = ({ children }: { children: ReactNode }) => (
      <QueryClientProvider client={client}>{children}</QueryClientProvider>
    )
    const { result } = renderHook(() => useCreateMeal(USER), {
      wrapper: sharedWrapper,
    })

    await act(() =>
      result.current.mutateAsync({ sideDishes: [sideDish('Chicken')], meal }),
    )

    expect(invalidate).toHaveBeenCalledWith({
      queryKey: userMealsQueryKey(USER),
    })
  })

  it('does not refresh the list of meals when the meal fails to save', async () => {
    vi.mocked(createMeal).mockRejectedValueOnce(new ApiError(500, undefined))
    const client = new QueryClient({
      defaultOptions: { mutations: { retry: false } },
    })
    const invalidate = vi.spyOn(client, 'invalidateQueries')
    const sharedWrapper = ({ children }: { children: ReactNode }) => (
      <QueryClientProvider client={client}>{children}</QueryClientProvider>
    )
    const { result } = renderHook(() => useCreateMeal(USER), {
      wrapper: sharedWrapper,
    })

    await act(() =>
      result.current
        .mutateAsync({ sideDishes: [sideDish('Chicken')], meal })
        .catch(() => undefined),
    )

    expect(invalidate).not.toHaveBeenCalled()
  })

  it('reuses side dishes already created when trying again', async () => {
    vi.mocked(createMeal).mockRejectedValueOnce(new ApiError(500, undefined))
    const { result } = renderHook(() => useCreateMeal(USER), { wrapper })
    const input = { sideDishes: [sideDish('Chicken')], meal }

    await act(() => result.current.mutateAsync(input).catch(() => undefined))
    await act(() => result.current.mutateAsync(input))

    expect(createSideDish).toHaveBeenCalledTimes(1)
    expect(createMeal).toHaveBeenLastCalledWith({
      ...meal,
      side_dish_ids: ['sd_1'],
    })
  })

  it('replaces a side dish whose row changed before trying again', async () => {
    vi.mocked(createMeal).mockRejectedValueOnce(new ApiError(500, undefined))
    const { result } = renderHook(() => useCreateMeal(USER), { wrapper })

    await act(() =>
      result.current
        .mutateAsync({ sideDishes: [sideDish('Chicken')], meal })
        .catch(() => undefined),
    )
    await act(() =>
      result.current.mutateAsync({ sideDishes: [sideDish('Steak')], meal }),
    )

    expect(deleteSideDish).toHaveBeenCalledWith('sd_1')
    expect(createMeal).toHaveBeenLastCalledWith({
      ...meal,
      side_dish_ids: ['sd_2'],
    })
  })

  it('deletes side dishes for rows removed before trying again', async () => {
    vi.mocked(createMeal).mockRejectedValueOnce(new ApiError(500, undefined))
    const { result } = renderHook(() => useCreateMeal(USER), { wrapper })
    const chicken = sideDish('Chicken')

    await act(() =>
      result.current
        .mutateAsync({ sideDishes: [chicken, sideDish('Rice')], meal })
        .catch(() => undefined),
    )
    await act(() => result.current.mutateAsync({ sideDishes: [chicken], meal }))

    expect(deleteSideDish).toHaveBeenCalledWith('sd_2')
    expect(createMeal).toHaveBeenLastCalledWith({
      ...meal,
      side_dish_ids: ['sd_1'],
    })
  })

  it('keeps the side dishes already made when a later one fails', async () => {
    vi.mocked(createSideDish)
      .mockResolvedValueOnce({ side_dish_id: 'sd_1' } as never)
      .mockRejectedValueOnce(new ApiError(400, undefined))
    const { result } = renderHook(() => useCreateMeal(USER), { wrapper })

    await act(() =>
      result.current
        .mutateAsync({
          sideDishes: [sideDish('Chicken'), sideDish('Rice')],
          meal,
        })
        .catch(() => undefined),
    )

    expect(createMeal).not.toHaveBeenCalled()
    await act(() => result.current.discardCreated())
    expect(deleteSideDish).toHaveBeenCalledWith('sd_1')
  })

  it('discardCreated deletes what was created and reports failures', async () => {
    vi.mocked(createMeal).mockRejectedValueOnce(new ApiError(500, undefined))
    vi.mocked(deleteSideDish)
      .mockRejectedValueOnce(new ApiError(500, undefined))
      .mockResolvedValueOnce(undefined)
    const { result } = renderHook(() => useCreateMeal(USER), { wrapper })

    await act(() =>
      result.current
        .mutateAsync({
          sideDishes: [sideDish('Chicken'), sideDish('Rice')],
          meal,
        })
        .catch(() => undefined),
    )
    let failed = 0
    await act(async () => {
      failed = await result.current.discardCreated()
    })

    expect(deleteSideDish).toHaveBeenCalledTimes(2)
    expect(failed).toBe(1)
  })

  it('discardCreated does nothing when nothing was created', async () => {
    const { result } = renderHook(() => useCreateMeal(USER), { wrapper })

    await act(() => result.current.discardCreated())

    expect(deleteSideDish).not.toHaveBeenCalled()
  })
  it('names the side dish that could not be saved', async () => {
    const cause = new ApiError(400, undefined)
    vi.mocked(createSideDish).mockRejectedValueOnce(cause)
    const { result } = renderHook(() => useCreateMeal(USER), { wrapper })

    const error = await act(() =>
      result.current
        .mutateAsync({ sideDishes: [sideDish('Chicken')], meal })
        .catch((caught: unknown) => caught),
    )

    expect(error).toBeInstanceOf(SideDishSaveError)
    expect((error as SideDishSaveError).sideDishName).toBe('Chicken')
    expect((error as SideDishSaveError).cause).toBe(cause)
  })

  describe('the list of leftovers kept in the browser', () => {
    it('holds each side dish until the meal is saved', async () => {
      vi.mocked(createMeal).mockImplementationOnce(async () => {
        expect(readPendingIds(USER)).toEqual(['sd_1', 'sd_2'])
        return { meal_id: 'm_1' } as never
      })
      const { result } = renderHook(() => useCreateMeal(USER), { wrapper })

      await act(() =>
        result.current.mutateAsync({
          sideDishes: [sideDish('Chicken'), sideDish('Rice')],
          meal,
        }),
      )

      expect(readPendingIds(USER)).toEqual([])
    })

    it('keeps them when the meal fails to save', async () => {
      vi.mocked(createMeal).mockRejectedValueOnce(new ApiError(500, undefined))
      const { result } = renderHook(() => useCreateMeal(USER), { wrapper })

      await act(() =>
        result.current
          .mutateAsync({ sideDishes: [sideDish('Chicken')], meal })
          .catch(() => undefined),
      )

      expect(readPendingIds(USER)).toEqual(['sd_1'])
    })

    it('drops them once deleted on cancel', async () => {
      vi.mocked(createMeal).mockRejectedValueOnce(new ApiError(500, undefined))
      const { result } = renderHook(() => useCreateMeal(USER), { wrapper })
      await act(() =>
        result.current
          .mutateAsync({ sideDishes: [sideDish('Chicken')], meal })
          .catch(() => undefined),
      )

      await act(() => result.current.discardCreated())

      expect(readPendingIds(USER)).toEqual([])
    })

    it('keeps one whose delete failed, to try again next time', async () => {
      vi.mocked(createMeal).mockRejectedValueOnce(new ApiError(500, undefined))
      vi.mocked(deleteSideDish).mockRejectedValueOnce(
        new ApiError(500, undefined),
      )
      const { result } = renderHook(() => useCreateMeal(USER), { wrapper })
      await act(() =>
        result.current
          .mutateAsync({ sideDishes: [sideDish('Chicken')], meal })
          .catch(() => undefined),
      )

      await act(() => result.current.discardCreated())

      expect(readPendingIds(USER)).toEqual(['sd_1'])
    })
  })

  describe('a save that failed in a way that trying again cannot fix', () => {
    it('discardCreated keeps side dishes whose meal was saved after all', async () => {
      // The meal saved on the server, but the answer never arrived.
      vi.mocked(createMeal).mockRejectedValueOnce(new Error('network'))
      vi.mocked(getUserMeals).mockResolvedValue([
        { meal_id: 'm_1', side_dishes: [{ side_dish_id: 'sd_1' }] } as never,
      ])
      const { result } = renderHook(() => useCreateMeal(USER), { wrapper })
      await act(() =>
        result.current
          .mutateAsync({ sideDishes: [sideDish('Chicken')], meal })
          .catch(() => undefined),
      )

      let failed = -1
      await act(async () => {
        failed = await result.current.discardCreated()
      })

      expect(deleteSideDish).not.toHaveBeenCalled()
      expect(failed).toBe(0)
      expect(readPendingIds(USER)).toEqual([])
    })

    it('discardCreated deletes nothing when the meals cannot be loaded', async () => {
      vi.mocked(createMeal).mockRejectedValueOnce(new ApiError(500, undefined))
      vi.mocked(getUserMeals).mockRejectedValue(new ApiError(500, undefined))
      const { result } = renderHook(() => useCreateMeal(USER), { wrapper })
      await act(() =>
        result.current
          .mutateAsync({ sideDishes: [sideDish('Chicken')], meal })
          .catch(() => undefined),
      )

      let failed = -1
      await act(async () => {
        failed = await result.current.discardCreated()
      })

      expect(deleteSideDish).not.toHaveBeenCalled()
      expect(failed).toBe(1)
      expect(readPendingIds(USER)).toEqual(['sd_1'])
    })

    it('does not reuse a side dish that was deleted to make room for a failed one', async () => {
      vi.mocked(createMeal).mockRejectedValueOnce(new ApiError(500, undefined))
      vi.mocked(createSideDish)
        .mockResolvedValueOnce({ side_dish_id: 'sd_1' } as never)
        .mockRejectedValueOnce(new Error('network'))
        .mockResolvedValueOnce({ side_dish_id: 'sd_3' } as never)
      const { result } = renderHook(() => useCreateMeal(USER), { wrapper })
      const chicken = { sideDishes: [sideDish('Chicken')], meal }

      await act(() =>
        result.current.mutateAsync(chicken).catch(() => undefined),
      )
      // Changed to Steak: Chicken is deleted, then saving Steak fails.
      await act(() =>
        result.current
          .mutateAsync({ sideDishes: [sideDish('Steak')], meal })
          .catch(() => undefined),
      )
      // Changed back to Chicken.
      await act(() => result.current.mutateAsync(chicken))

      expect(deleteSideDish).toHaveBeenCalledWith('sd_1')
      expect(createMeal).toHaveBeenLastCalledWith({
        ...meal,
        side_dish_ids: ['sd_3'],
      })
    })

    it('makes new side dishes after the API says the old ones are gone', async () => {
      vi.mocked(createMeal).mockRejectedValueOnce(
        new ApiError(400, { missing_side_dish_ids: ['sd_1'] }),
      )
      const { result } = renderHook(() => useCreateMeal(USER), { wrapper })
      const input = { sideDishes: [sideDish('Chicken')], meal }

      await act(() => result.current.mutateAsync(input).catch(() => undefined))
      await act(() => result.current.mutateAsync(input))

      expect(createSideDish).toHaveBeenCalledTimes(2)
      expect(createMeal).toHaveBeenLastCalledWith({
        ...meal,
        side_dish_ids: ['sd_2'],
      })
    })
  })
})
