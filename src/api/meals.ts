import { mealPlanApi } from './clients'
import type { Nutrition } from './ingredients'
import type { SideDishIngredient } from './sideDishes'

export type CreateMealRequest = {
  meal_name?: string
  meal_description?: string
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

export type MealPlanSideDish = {
  side_dish_id: string
  side_dish_name: string
  side_dish_description: string
  cooking_recipe: string
  allergens: string[]
  ingredients: SideDishIngredient[]
}

export type MealPlan = {
  meal_id: string
  user_id: string
  meal_name: string
  meal_description: string
  prep_time_minutes: number
  cook_time_minutes: number
  servings: number
  nutrition_per_serving: Nutrition
  allergens: string[]
  side_dishes: MealPlanSideDish[]
}

export const getMeal = async (
  mealId: string,
  signal?: AbortSignal,
): Promise<MealPlan | null> =>
  (await mealPlanApi.get<MealPlan | undefined>(
    `/meals/${encodeURIComponent(mealId)}`,
    signal,
  )) ?? null

export const getUserMeals = (
  userId: string,
  signal?: AbortSignal,
): Promise<MealPlan[]> =>
  mealPlanApi.get<MealPlan[]>(
    `/users/${encodeURIComponent(userId)}/meals`,
    signal,
  )
