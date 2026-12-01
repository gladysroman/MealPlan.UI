import type { Ingredient, Nutrition } from '../api/ingredients'
import type { CreateSideDishRequest } from '../api/sideDishes'

// One row of the form: the ingredient picked, and the sauce picked with it
// (protein rows only). A row becomes one side dish.
export type SideDishChoice = {
  ingredient: Ingredient
  sauce?: Ingredient
}

// API limits on names.
const MAX_SIDE_DISH_NAME = 100
const MAX_MEAL_NAME = 150

const roundToOneDecimal = (value: number): number => Math.round(value * 10) / 10

const choiceIngredients = ({ ingredient, sauce }: SideDishChoice) =>
  sauce ? [ingredient, sauce] : [ingredient]

// Grams of an ingredient for the whole meal.
export const amountG = (ingredient: Ingredient, servings: number): number =>
  ingredient.default_serving_g * servings

// For example "150 g × 3 servings = 450 g".
export const amountLine = (ingredient: Ingredient, servings: number): string =>
  `${ingredient.default_serving_g} g × ${servings} ${
    servings === 1 ? 'serving' : 'servings'
  } = ${amountG(ingredient, servings)} g`

// Calories are a whole number and the rest have one decimal.
export const nutritionFor = (
  ingredient: Ingredient,
  grams: number,
): Nutrition => {
  const per100g = ingredient.nutrition_per_100g
  const scale = (value: number) => (value * grams) / 100
  return {
    calories: Math.round(scale(per100g.calories)),
    carbs_g: roundToOneDecimal(scale(per100g.carbs_g)),
    protein_g: roundToOneDecimal(scale(per100g.protein_g)),
    fat_g: roundToOneDecimal(scale(per100g.fat_g)),
  }
}

export const sideDishName = (
  ingredient: Ingredient,
  sauce?: Ingredient,
): string =>
  (sauce ? `${ingredient.name} with ${sauce.name}` : ingredient.name).slice(
    0,
    MAX_SIDE_DISH_NAME,
  )

// "A", "A & B" or "A, B & C". It shows as the placeholder of the meal name.
export const suggestedMealName = (names: string[]): string => {
  const text =
    names.length <= 2
      ? names.join(' & ')
      : `${names.slice(0, -1).join(', ')} & ${names[names.length - 1]}`
  return text.slice(0, MAX_MEAL_NAME)
}

export const prepMinutes = (ingredients: Ingredient[]): number =>
  ingredients.reduce((total, item) => total + item.prep_minutes, 0)

// The side dishes cook at the same time, so the longest one decides.
export const cookMinutes = (ingredients: Ingredient[]): number =>
  Math.max(0, ...ingredients.map((item) => item.cook_minutes))

// Each cooking step with its {amount} filled in, the sauce's step last.
export const recipeFor = (choice: SideDishChoice, servings: number): string =>
  choiceIngredients(choice)
    .map((item) =>
      item.cooking_step.replaceAll('{amount}', `${amountG(item, servings)} g`),
    )
    .join(' ')

// The side dish the API saves for one row.
export const buildSideDishRequest = (
  choice: SideDishChoice,
  servings: number,
): CreateSideDishRequest => ({
  side_dish_name: sideDishName(choice.ingredient, choice.sauce),
  side_dish_description: '',
  cooking_recipe: recipeFor(choice, servings),
  ingredients: choiceIngredients(choice).map((item) => {
    const grams = amountG(item, servings)
    return {
      ingredient_id: item.ingredient_id,
      ingredient_name: item.name,
      allergens: item.allergens,
      amount: grams,
      unit: 'g',
      ...nutritionFor(item, grams),
    }
  }),
})

// Whole-number calories in one serving of the meal.
export const caloriesPerServing = (
  choices: SideDishChoice[],
  servings: number,
): number => {
  const total = choices
    .flatMap(choiceIngredients)
    .reduce(
      (sum, item) => sum + nutritionFor(item, amountG(item, servings)).calories,
      0,
    )
  return Math.round(total / servings)
}
