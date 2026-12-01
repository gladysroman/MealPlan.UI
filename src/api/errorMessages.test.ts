import { describe, expect, it } from 'vitest'
import { ApiError } from './apiClient'
import { getErrorMessage } from './errorMessages'

describe('getErrorMessage', () => {
  it('lists validation messages with readable field names', () => {
    const error = new ApiError(400, {
      errors: { servings: ['Must be between 1 and 100.'] },
    })
    expect(getErrorMessage(error)).toBe('Servings: Must be between 1 and 100.')
  })

  it('explains a side dish that is in another meal (409)', () => {
    const error = new ApiError(409, { side_dish_ids_in_other_meals: ['sd_1'] })
    expect(getErrorMessage(error)).toMatch(/another meal/)
  })

  it('explains a missing side dish (400)', () => {
    const error = new ApiError(400, { missing_side_dish_ids: ['sd_1'] })
    expect(getErrorMessage(error)).toMatch(/could not be found/)
  })

  it('asks the user to sign in again on 401', () => {
    expect(getErrorMessage(new ApiError(401, undefined))).toMatch(/sign in/)
  })

  it('reports a server problem on 500', () => {
    expect(getErrorMessage(new ApiError(500, 'boom'))).toMatch(/server/)
  })

  it('falls back to a generic message for unknown bodies', () => {
    expect(getErrorMessage(new ApiError(404, undefined))).toBe(
      'Something went wrong. Please try again.',
    )
  })

  it('reports a network failure when the error is not an ApiError', () => {
    expect(getErrorMessage(new TypeError('Failed to fetch'))).toMatch(
      /Could not reach the server/,
    )
  })
})
