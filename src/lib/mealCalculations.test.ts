import { describe, expect, it } from 'vitest'
import type { Ingredient } from '../api/ingredients'
import {
  amountG,
  amountLine,
  buildSideDishRequest,
  caloriesPerServing,
  cookMinutes,
  nutritionFor,
  prepMinutes,
  recipeFor,
  sideDishName,
  suggestedMealName,
} from './mealCalculations'

const ingredient = (overrides: Partial<Ingredient>): Ingredient => ({
  ingredient_id: 'ing_x',
  name: 'Thing',
  category: 'protein',
  allergens: [],
  default_serving_g: 100,
  prep_minutes: 0,
  cook_minutes: 0,
  cooking_step: 'Cook the thing ({amount}).',
  nutrition_per_100g: { calories: 100, carbs_g: 10, protein_g: 10, fat_g: 10 },
  created_date: '2026-11-29',
  updated_date: '2026-11-29',
  ...overrides,
})

const chicken = ingredient({
  ingredient_id: 'ing_001',
  name: 'Chicken',
  default_serving_g: 150,
  prep_minutes: 5,
  cook_minutes: 20,
  cooking_step: 'Grill the chicken ({amount}) until it reaches 165°F.',
  nutrition_per_100g: { calories: 165, carbs_g: 0, protein_g: 31, fat_g: 3.6 },
})

const bbq = ingredient({
  ingredient_id: 'ing_024',
  name: 'BBQ Sauce',
  category: 'sauce',
  default_serving_g: 45,
  cooking_step: 'Serve with BBQ sauce ({amount}).',
  nutrition_per_100g: {
    calories: 172,
    carbs_g: 40.8,
    protein_g: 0.8,
    fat_g: 0.6,
  },
})

const rice = ingredient({
  ingredient_id: 'ing_014',
  name: 'Brown Rice',
  category: 'grain',
  default_serving_g: 150,
  prep_minutes: 2,
  cook_minutes: 40,
  cooking_step: 'Simmer the brown rice ({amount}) for 40 minutes until tender.',
  nutrition_per_100g: {
    calories: 112,
    carbs_g: 23.5,
    protein_g: 2.3,
    fat_g: 0.8,
  },
})

describe('amountG', () => {
  it('multiplies the default serving by the servings', () => {
    expect(amountG(chicken, 3)).toBe(450)
  })

  it('works the same way for a sauce', () => {
    expect(amountG(bbq, 2)).toBe(90)
  })
})

describe('amountLine', () => {
  it('shows the serving, the servings and the total', () => {
    expect(amountLine(chicken, 3)).toBe('150 g × 3 servings = 450 g')
  })

  it('says "serving" for one serving', () => {
    expect(amountLine(chicken, 1)).toBe('150 g × 1 serving = 150 g')
  })
})

describe('nutritionFor', () => {
  it('scales per-100 g values to the amount, rounding calories to a whole number', () => {
    // 165 × 450 / 100 = 742.5
    expect(nutritionFor(chicken, 450)).toEqual({
      calories: 743,
      carbs_g: 0,
      protein_g: 139.5,
      fat_g: 16.2,
    })
  })

  it('rounds macros to one decimal', () => {
    // 40.8 × 45 / 100 = 18.36, 0.8 × 45 / 100 = 0.36
    expect(nutritionFor(bbq, 45)).toEqual({
      calories: 77,
      carbs_g: 18.4,
      protein_g: 0.4,
      fat_g: 0.3,
    })
  })

  it('gives zeros for zero grams', () => {
    expect(nutritionFor(chicken, 0)).toEqual({
      calories: 0,
      carbs_g: 0,
      protein_g: 0,
      fat_g: 0,
    })
  })
})

describe('sideDishName', () => {
  it('is the ingredient name on its own', () => {
    expect(sideDishName(chicken)).toBe('Chicken')
  })

  it('adds the sauce', () => {
    expect(sideDishName(chicken, bbq)).toBe('Chicken with BBQ Sauce')
  })

  it('stays within the API limit of 100 characters', () => {
    const long = ingredient({ name: 'x'.repeat(100) })
    expect(sideDishName(long, bbq)).toHaveLength(100)
  })
})

describe('suggestedMealName', () => {
  it('is empty with no side dishes', () => {
    expect(suggestedMealName([])).toBe('')
  })

  it('is the single name for one side dish', () => {
    expect(suggestedMealName(['Chicken'])).toBe('Chicken')
  })

  it('joins two names with "&"', () => {
    expect(suggestedMealName(['Chicken', 'Brown Rice'])).toBe(
      'Chicken & Brown Rice',
    )
  })

  it('joins three or more as "A, B & C"', () => {
    expect(suggestedMealName(['Chicken', 'Broccoli', 'Brown Rice'])).toBe(
      'Chicken, Broccoli & Brown Rice',
    )
  })

  it('is cut at 150 characters', () => {
    const names = ['a'.repeat(100), 'b'.repeat(100)]
    expect(suggestedMealName(names)).toHaveLength(150)
  })
})

describe('prepMinutes and cookMinutes', () => {
  it('adds up prep time', () => {
    expect(prepMinutes([chicken, rice, bbq])).toBe(7)
  })

  it('takes the longest cook time, since dishes cook together', () => {
    expect(cookMinutes([chicken, rice, bbq])).toBe(40)
  })

  it('are 0 with nothing chosen', () => {
    expect(prepMinutes([])).toBe(0)
    expect(cookMinutes([])).toBe(0)
  })
})

describe('recipeFor', () => {
  it('fills in the amount', () => {
    expect(recipeFor({ ingredient: chicken }, 3)).toBe(
      'Grill the chicken (450 g) until it reaches 165°F.',
    )
  })

  it('adds the sauce step', () => {
    expect(recipeFor({ ingredient: chicken, sauce: bbq }, 3)).toBe(
      'Grill the chicken (450 g) until it reaches 165°F. Serve with BBQ sauce (135 g).',
    )
  })

  it('fills in every {amount} in a step', () => {
    const twice = ingredient({ cooking_step: 'Use {amount}, then {amount}.' })
    expect(recipeFor({ ingredient: twice }, 1)).toBe('Use 100 g, then 100 g.')
  })
})

describe('buildSideDishRequest', () => {
  it('builds the side dish the API expects', () => {
    const request = buildSideDishRequest({ ingredient: chicken, sauce: bbq }, 2)

    expect(request.side_dish_name).toBe('Chicken with BBQ Sauce')
    expect(request.side_dish_description).toBe('')
    expect(request.cooking_recipe).toBe(
      'Grill the chicken (300 g) until it reaches 165°F. Serve with BBQ sauce (90 g).',
    )
    expect(request.meal_id).toBeUndefined()
    expect(request.ingredients).toEqual([
      {
        ingredient_id: 'ing_001',
        ingredient_name: 'Chicken',
        allergens: [],
        amount: 300,
        unit: 'g',
        calories: 495,
        carbs_g: 0,
        protein_g: 93,
        fat_g: 10.8,
      },
      {
        ingredient_id: 'ing_024',
        ingredient_name: 'BBQ Sauce',
        allergens: [],
        amount: 90,
        unit: 'g',
        calories: 155,
        carbs_g: 36.7,
        protein_g: 0.7,
        fat_g: 0.5,
      },
    ])
  })

  it('has one ingredient when there is no sauce', () => {
    const request = buildSideDishRequest({ ingredient: rice }, 1)

    expect(request.side_dish_name).toBe('Brown Rice')
    expect(request.ingredients).toHaveLength(1)
  })
})

describe('caloriesPerServing', () => {
  it('divides the total calories by the servings', () => {
    // Chicken 495 + BBQ 155 + rice 336 = 986 for 2 servings
    expect(
      caloriesPerServing(
        [{ ingredient: chicken, sauce: bbq }, { ingredient: rice }],
        2,
      ),
    ).toBe(493)
  })

  it('is the same for one serving as for the whole meal', () => {
    expect(caloriesPerServing([{ ingredient: rice }], 1)).toBe(168)
  })

  it('is 0 with nothing chosen', () => {
    expect(caloriesPerServing([], 2)).toBe(0)
  })
})
