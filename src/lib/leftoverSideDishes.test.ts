import { beforeEach, describe, expect, it, vi } from 'vitest'
import { ApiError } from '../api/apiClient'
import { getUserMeals } from '../api/meals'
import { deleteSideDish } from '../api/sideDishes'
import {
  cleanUpLeftoverSideDishes,
  deleteAndForget,
} from './leftoverSideDishes'
import { addPendingId, readPendingIds } from './pendingSideDishes'

vi.mock('../api/meals')
vi.mock('../api/sideDishes')

const USER = 'usr_1'

const mealWith = (...ids: string[]) =>
  ({
    meal_id: 'm_1',
    side_dishes: ids.map((id) => ({ side_dish_id: id })),
  }) as never

beforeEach(() => {
  vi.resetAllMocks()
  localStorage.clear()
  vi.mocked(deleteSideDish).mockResolvedValue(undefined)
  vi.mocked(getUserMeals).mockResolvedValue([])
})

describe('deleteAndForget', () => {
  it('deletes and takes it off the list', async () => {
    addPendingId(USER, 'sd_1')

    expect(await deleteAndForget(USER, 'sd_1')).toBe(true)

    expect(deleteSideDish).toHaveBeenCalledWith('sd_1')
    expect(readPendingIds(USER)).toEqual([])
  })

  it('counts a side dish that is already gone as deleted', async () => {
    addPendingId(USER, 'sd_1')
    vi.mocked(deleteSideDish).mockRejectedValue(new ApiError(404, undefined))

    expect(await deleteAndForget(USER, 'sd_1')).toBe(true)
    expect(readPendingIds(USER)).toEqual([])
  })

  it('keeps it on the list when the delete fails', async () => {
    addPendingId(USER, 'sd_1')
    vi.mocked(deleteSideDish).mockRejectedValue(new ApiError(500, undefined))

    expect(await deleteAndForget(USER, 'sd_1')).toBe(false)
    expect(readPendingIds(USER)).toEqual(['sd_1'])
  })
})

describe('cleanUpLeftoverSideDishes', () => {
  it('does nothing, and makes no calls, when the list is empty', async () => {
    await cleanUpLeftoverSideDishes(USER)

    expect(getUserMeals).not.toHaveBeenCalled()
    expect(deleteSideDish).not.toHaveBeenCalled()
  })

  it('deletes side dishes that are in no meal', async () => {
    addPendingId(USER, 'sd_1', 0)
    addPendingId(USER, 'sd_2', 0)

    await cleanUpLeftoverSideDishes(USER)

    expect(getUserMeals).toHaveBeenCalledWith(USER)
    expect(deleteSideDish).toHaveBeenCalledWith('sd_1')
    expect(deleteSideDish).toHaveBeenCalledWith('sd_2')
    expect(readPendingIds(USER)).toEqual([])
  })

  it('does not delete a side dish that joined a meal before the crash', async () => {
    addPendingId(USER, 'sd_1', 0)
    addPendingId(USER, 'sd_2', 0)
    vi.mocked(getUserMeals).mockResolvedValue([mealWith('sd_1')])

    await cleanUpLeftoverSideDishes(USER)

    expect(deleteSideDish).toHaveBeenCalledTimes(1)
    expect(deleteSideDish).toHaveBeenCalledWith('sd_2')
    expect(readPendingIds(USER)).toEqual([])
  })

  it('keeps a side dish whose delete failed, and carries on with the rest', async () => {
    addPendingId(USER, 'sd_1', 0)
    addPendingId(USER, 'sd_2', 0)
    vi.mocked(deleteSideDish).mockRejectedValueOnce(
      new ApiError(500, undefined),
    )

    await cleanUpLeftoverSideDishes(USER)

    expect(readPendingIds(USER)).toEqual(['sd_1'])
  })

  it('leaves the list alone when the meals cannot be loaded', async () => {
    addPendingId(USER, 'sd_1', 0)
    vi.mocked(getUserMeals).mockRejectedValue(new ApiError(500, undefined))

    await expect(cleanUpLeftoverSideDishes(USER)).rejects.toBeInstanceOf(
      ApiError,
    )

    expect(deleteSideDish).not.toHaveBeenCalled()
    expect(readPendingIds(USER)).toEqual(['sd_1'])
  })

  it('leaves alone a side dish added just now, which another tab may be saving', async () => {
    addPendingId(USER, 'sd_old', 0)
    addPendingId(USER, 'sd_new')

    await cleanUpLeftoverSideDishes(USER)

    expect(deleteSideDish).toHaveBeenCalledTimes(1)
    expect(deleteSideDish).toHaveBeenCalledWith('sd_old')
    expect(readPendingIds(USER)).toEqual(['sd_new'])
  })
})
