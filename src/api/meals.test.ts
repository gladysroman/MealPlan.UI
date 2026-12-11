import { afterEach, expect, test, vi } from 'vitest'
import { queryClient } from '../lib/queryClient'
import { getMeal } from './meals'
import type { MealPlan } from './meals'

const meal: MealPlan = {
  meal_id: 'meal_001',
  user_id: 'usr_001',
  meal_name: 'BBQ Chicken with Broccoli',
  meal_description: '',
  prep_time_minutes: 15,
  cook_time_minutes: 20,
  servings: 2,
  nutrition_per_serving: {
    calories: 216,
    carbs_g: 11.4,
    protein_g: 33.1,
    fat_g: 4,
  },
  allergens: [],
  side_dishes: [],
}

const respondWith = (response: Response) => {
  const fetchMock = vi.fn().mockResolvedValue(response)
  vi.stubGlobal('fetch', fetchMock)
  return fetchMock
}

afterEach(() => {
  vi.unstubAllGlobals()
  queryClient.clear()
})

test('getMeal returns the meal', async () => {
  const fetchMock = respondWith(
    new Response(JSON.stringify(meal), { status: 200 }),
  )

  await expect(getMeal('meal_001')).resolves.toEqual(meal)
  expect(fetchMock.mock.calls[0][0]).toBe('/api/mealplan/meals/meal_001')
})

test('getMeal returns null when there is no such meal', async () => {
  respondWith(new Response(null, { status: 204 }))

  await expect(getMeal('meal_nope')).resolves.toBeNull()
})

test('getMeal encodes the meal id', async () => {
  const fetchMock = respondWith(new Response(null, { status: 204 }))

  await getMeal('a/b c')

  expect(fetchMock.mock.calls[0][0]).toBe('/api/mealplan/meals/a%2Fb%20c')
})
