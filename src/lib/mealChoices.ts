import type { Ingredient } from '../api/ingredients'
import type { CreateMealInput } from '../hooks'
import {
  buildSideDishRequest,
  cookMinutes,
  prepMinutes,
  sideDishName,
  suggestedMealName,
  type SideDishChoice,
} from './mealCalculations'
import type { MealFormValues } from './mealFormSchema'

export type SectionKey = 'protein' | 'produce' | 'grain'

export const SECTIONS: {
  key: SectionKey
  label: string
  noun: string
  categories: string[]
  hasSauce: boolean
}[] = [
  {
    key: 'protein',
    label: 'Protein',
    noun: 'protein',
    categories: ['protein'],
    hasSauce: true,
  },
  {
    key: 'produce',
    label: 'Fruits & Vegetables',
    noun: 'fruit or vegetable',
    categories: ['fruit', 'vegetable'],
    hasSauce: false,
  },
  {
    key: 'grain',
    label: 'Grain',
    noun: 'grain',
    categories: ['grain'],
    hasSauce: false,
  },
]

export type Section = (typeof SECTIONS)[number]

export const SAUCE_CATEGORY = 'sauce'

export const choicesFromValues = (
  values: Pick<MealFormValues, SectionKey>,
  ingredientsById: Map<string, Ingredient>,
): SideDishChoice[] =>
  SECTIONS.flatMap(({ key }) =>
    values[key].flatMap((row) => {
      const ingredient = ingredientsById.get(row.ingredientId)
      if (!ingredient) return []
      const sauce = row.sauceId ? ingredientsById.get(row.sauceId) : undefined
      return [sauce ? { ingredient, sauce } : { ingredient }]
    }),
  )

export const buildCreateMealInput = (
  values: MealFormValues,
  ingredientsById: Map<string, Ingredient>,
): CreateMealInput => {
  const choices = choicesFromValues(values, ingredientsById)
  const ingredients = choices.flatMap(({ ingredient, sauce }) =>
    sauce ? [ingredient, sauce] : [ingredient],
  )
  const suggestedName = suggestedMealName(
    choices.map(({ ingredient, sauce }) => sideDishName(ingredient, sauce)),
  )

  return {
    sideDishes: choices.map((choice) =>
      buildSideDishRequest(choice, values.servings),
    ),
    meal: {
      meal_name: values.mealName.trim() || suggestedName,
      meal_description: values.mealDescription.trim(),
      servings: values.servings,
      prep_time_minutes: prepMinutes(ingredients),
      cook_time_minutes: cookMinutes(ingredients),
    },
  }
}
