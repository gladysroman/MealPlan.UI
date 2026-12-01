import { ingredientsApi } from './clients'

export type Nutrition = {
  calories: number
  carbs_g: number
  protein_g: number
  fat_g: number
}

export type Ingredient = {
  ingredient_id: string
  name: string
  category: string
  allergens: string[]
  default_serving_g: number
  prep_minutes: number
  cook_minutes: number
  // "{amount}" is replaced with the amount in grams.
  cooking_step: string
  nutrition_per_100g: Nutrition
  created_date: string
  updated_date: string
}

export const getIngredients = (signal?: AbortSignal): Promise<Ingredient[]> =>
  ingredientsApi.get<Ingredient[]>('/ingredients', signal)
