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

// The three groups of rows in the form.
export type SectionKey = 'protein' | 'produce' | 'grain'

export const SECTIONS: {
  key: SectionKey
  label: string
  // What to call one ingredient of this section, for dropdown text.
  noun: string
  // Ingredient categories shown in the section's dropdown.
  categories: string[]
  // Only protein rows have a sauce.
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

export const SAUCE_CATEGORY = 'sauce'

// The rows that have an ingredient chosen, as side dishes, in the order they
// appear in the form. Empty rows are left out, and so are ids that match no
// ingredient.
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

// Everything the save needs, worked out from what was entered. A blank meal
// name becomes the suggested name, and the generated prep and cook times are
// included.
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
