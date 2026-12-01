import { mealPlanApi } from './clients'

// Field names match the API's JSON.
export type CreateMealRequest = {
  meal_name?: string
  meal_description?: string
  // 1 to 6 side dishes that already exist and are not in another meal.
  side_dish_ids: string[]
  // The API uses 0 when these are left out.
  prep_time_minutes?: number
  cook_time_minutes?: number
  servings?: number
}

export type Meal = {
  meal_id: string
  user_id: string
  meal_name: string
  meal_description: string
  side_dish_ids: string[]
  prep_time_minutes: number
  cook_time_minutes: number
  servings: number
  liked_amount: number
  created_date: string
  updated_date: string
}

export const createMeal = (request: CreateMealRequest): Promise<Meal> =>
  mealPlanApi.post<Meal>('/meals', request)

// One meal as the list of a user's meals returns it, with its side dishes.
export type MealPlan = {
  meal_id: string
  meal_name: string
  meal_description: string
  prep_time_minutes: number
  cook_time_minutes: number
  servings: number
  side_dishes: { side_dish_id: string; side_dish_name: string }[]
}

export const getUserMeals = (
  userId: string,
  signal?: AbortSignal,
): Promise<MealPlan[]> =>
  mealPlanApi.get<MealPlan[]>(
    `/users/${encodeURIComponent(userId)}/meals`,
    signal,
  )
