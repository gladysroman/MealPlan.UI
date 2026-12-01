import { mealPlanApi } from './clients'

// Field names match the API's JSON.
export type SideDishIngredient = {
  ingredient_id: string
  ingredient_name: string
  allergens: string[]
  amount: number
  unit: string
  calories: number
  carbs_g: number
  protein_g: number
  fat_g: number
}

export type CreateSideDishRequest = {
  // Left out: the meal does not exist yet. Creating the meal attaches it.
  meal_id?: string
  side_dish_name: string
  side_dish_description: string
  cooking_recipe: string
  ingredients: SideDishIngredient[]
}

export type SideDish = {
  side_dish_id: string
  meal_id: string
  user_id: string
  side_dish_name: string
  side_dish_description: string
  cooking_recipe: string
  ingredients: SideDishIngredient[]
  created_date: string
  updated_date: string
}

export const createSideDish = (
  request: CreateSideDishRequest,
): Promise<SideDish> => mealPlanApi.post<SideDish>('/sideDishes', request)

export const deleteSideDish = (sideDishId: string): Promise<void> =>
  mealPlanApi.delete(`/sideDishes/${encodeURIComponent(sideDishId)}`)
