import { ingredientsApi } from './clients'

// Field names match the API's JSON.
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
  // Grams in one person's serving.
  default_serving_g: number
  prep_minutes: number
  cook_minutes: number
  // One sentence on how it is cooked. "{amount}" is replaced with the amount.
  cooking_step: string
  nutrition_per_100g: Nutrition
  created_date: string
  updated_date: string
}

export const getIngredients = (signal?: AbortSignal): Promise<Ingredient[]> =>
  ingredientsApi.get<Ingredient[]>('/ingredients', signal)
