import { describe, expect, it } from 'vitest'
import type { Ingredient } from '../api/ingredients'
import { buildCreateMealInput, choicesFromValues } from './mealChoices'

const ingredient = (id: string, name: string): Ingredient =>
  ({ ingredient_id: id, name }) as Ingredient

const chicken = ingredient('ing_001', 'Chicken')
const bbq = ingredient('ing_024', 'BBQ Sauce')
const broccoli = ingredient('ing_008', 'Broccoli')
const rice = ingredient('ing_014', 'Brown Rice')

const byId = new Map(
  [chicken, bbq, broccoli, rice].map((item) => [item.ingredient_id, item]),
)

describe('choicesFromValues', () => {
  it('turns filled rows into side dishes, protein first', () => {
    const choices = choicesFromValues(
      {
        protein: [{ ingredientId: 'ing_001', sauceId: 'ing_024' }],
        produce: [{ ingredientId: 'ing_008' }],
        grain: [{ ingredientId: 'ing_014' }],
      },
      byId,
    )

    expect(choices).toEqual([
      { ingredient: chicken, sauce: bbq },
      { ingredient: broccoli },
      { ingredient: rice },
    ])
  })

  it('leaves out empty rows and unknown ids', () => {
    const choices = choicesFromValues(
      {
        protein: [{ ingredientId: '', sauceId: 'ing_024' }],
        produce: [{ ingredientId: 'nope' }, { ingredientId: 'ing_008' }],
        grain: [{ ingredientId: '' }],
      },
      byId,
    )

    expect(choices).toEqual([{ ingredient: broccoli }])
  })

  it('has no sauce when the row has none', () => {
    const [choice] = choicesFromValues(
      {
        protein: [{ ingredientId: 'ing_001', sauceId: '' }],
        produce: [],
        grain: [],
      },
      byId,
    )

    expect(choice).toEqual({ ingredient: chicken })
  })
})

describe('buildCreateMealInput', () => {
  const full = (overrides: Partial<Ingredient>): Ingredient => ({
    ingredient_id: 'ing_x',
    name: 'Thing',
    category: 'protein',
    allergens: [],
    default_serving_g: 100,
    prep_minutes: 0,
    cook_minutes: 0,
    cooking_step: 'Cook ({amount}).',
    nutrition_per_100g: { calories: 100, carbs_g: 0, protein_g: 0, fat_g: 0 },
    created_date: '2026-11-29',
    updated_date: '2026-11-29',
    ...overrides,
  })
  const steak = full({
    ingredient_id: 'ing_021',
    name: 'Steak',
    prep_minutes: 5,
    cook_minutes: 12,
  })
  const pasta = full({
    ingredient_id: 'ing_023',
    name: 'Pasta',
    category: 'grain',
    prep_minutes: 1,
    cook_minutes: 10,
  })
  const ids = new Map([steak, pasta].map((item) => [item.ingredient_id, item]))

  const values = {
    servings: 2,
    protein: [{ ingredientId: 'ing_021', sauceId: '' }],
    produce: [{ ingredientId: '' }],
    grain: [{ ingredientId: 'ing_023' }],
    mealName: '  Date night  ',
    mealDescription: ' Easy. ',
  }

  it('builds a side dish for each filled row', () => {
    const input = buildCreateMealInput(values, ids)

    expect(input.sideDishes.map((item) => item.side_dish_name)).toEqual([
      'Steak',
      'Pasta',
    ])
  })

  it('works out servings, times, and the trimmed name and description', () => {
    expect(buildCreateMealInput(values, ids).meal).toEqual({
      meal_name: 'Date night',
      meal_description: 'Easy.',
      servings: 2,
      prep_time_minutes: 6,
      cook_time_minutes: 12,
    })
  })

  it('uses the suggested name when the name is blank', () => {
    const input = buildCreateMealInput({ ...values, mealName: '  ' }, ids)

    expect(input.meal.meal_name).toBe('Steak & Pasta')
  })
})
