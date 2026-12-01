import { beforeEach, describe, expect, it, vi } from 'vitest'
import {
  addPendingId,
  readPendingIds,
  readPendingIdsOlderThan,
  removePendingId,
} from './pendingSideDishes'

beforeEach(() => {
  localStorage.clear()
  vi.restoreAllMocks()
})

describe('pendingSideDishes', () => {
  it('is empty at first', () => {
    expect(readPendingIds('usr_1')).toEqual([])
  })

  it('remembers added ids, without repeating one', () => {
    addPendingId('usr_1', 'sd_1')
    addPendingId('usr_1', 'sd_2')
    addPendingId('usr_1', 'sd_1')

    expect(readPendingIds('usr_1')).toEqual(['sd_1', 'sd_2'])
  })

  it('forgets a removed id', () => {
    addPendingId('usr_1', 'sd_1')
    addPendingId('usr_1', 'sd_2')

    removePendingId('usr_1', 'sd_1')

    expect(readPendingIds('usr_1')).toEqual(['sd_2'])
  })

  it('leaves no entry behind once the list is empty', () => {
    addPendingId('usr_1', 'sd_1')
    removePendingId('usr_1', 'sd_1')

    expect(localStorage.length).toBe(0)
  })

  it('keeps a separate list for each user', () => {
    addPendingId('usr_1', 'sd_1')

    expect(readPendingIds('usr_2')).toEqual([])
  })

  it('reads a damaged entry as empty', () => {
    localStorage.setItem('mealplan.pendingSideDishes.usr_1', '{oops')
    expect(readPendingIds('usr_1')).toEqual([])

    localStorage.setItem('mealplan.pendingSideDishes.usr_1', '{"a":1}')
    expect(readPendingIds('usr_1')).toEqual([])
  })

  it('does not throw when storage is unavailable', () => {
    vi.spyOn(Storage.prototype, 'getItem').mockImplementation(() => {
      throw new Error('blocked')
    })
    vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
      throw new Error('blocked')
    })

    expect(() => addPendingId('usr_1', 'sd_1')).not.toThrow()
    expect(readPendingIds('usr_1')).toEqual([])
  })

  it('can list only the ids that have been there a while', () => {
    addPendingId('usr_1', 'sd_1', 1_000)
    addPendingId('usr_1', 'sd_2', 55_000)

    expect(readPendingIdsOlderThan('usr_1', 10_000, 60_000)).toEqual(['sd_1'])
    expect(readPendingIdsOlderThan('usr_1', 0, 60_000)).toEqual([
      'sd_1',
      'sd_2',
    ])
  })
})
