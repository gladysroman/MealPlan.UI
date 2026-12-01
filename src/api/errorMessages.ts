import { ApiError } from './apiClient'

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === 'object' && value !== null

// Field names as the API reports them, in words a person would use.
const FIELD_LABELS: Record<string, string> = {
  meal_name: 'Meal name',
  meal_description: 'Description',
  side_dish_ids: 'Side dishes',
  servings: 'Servings',
  prep_time_minutes: 'Prep time',
  cook_time_minutes: 'Cook time',
}

const label = (field: string): string => FIELD_LABELS[field] ?? field

// ASP.NET validation failures look like { errors: { field: ["message"] } }.
const validationMessages = (body: Record<string, unknown>): string[] => {
  if (!isRecord(body.errors)) return []
  return Object.entries(body.errors).flatMap(([field, messages]) =>
    Array.isArray(messages)
      ? messages.map((message) => `${label(field)}: ${String(message)}`)
      : [],
  )
}

const hasItems = (value: unknown): boolean =>
  Array.isArray(value) && value.length > 0

// Turns any error from the API into a message that can be shown on screen.
export const getErrorMessage = (error: unknown): string => {
  if (!(error instanceof ApiError)) {
    return 'Could not reach the server. Check your connection and try again.'
  }

  if (error.status === 401) {
    return 'Your session has expired. Please sign in again.'
  }

  if (isRecord(error.body)) {
    if (
      error.status === 409 &&
      hasItems(error.body.side_dish_ids_in_other_meals)
    ) {
      return 'One of the side dishes already belongs to another meal. Please try again.'
    }
    if (error.status === 400 && hasItems(error.body.missing_side_dish_ids)) {
      return 'One of the side dishes could not be found. Please try again.'
    }
    if (error.status === 400) {
      const messages = validationMessages(error.body)
      if (messages.length > 0) return messages.join(' ')
    }
  }

  if (error.status >= 500) {
    return 'The server had a problem. Please try again in a moment.'
  }
  return 'Something went wrong. Please try again.'
}
