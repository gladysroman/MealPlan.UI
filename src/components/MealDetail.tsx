import { useEffect, useRef } from 'react'
import type { MealPlan } from '../api/meals'
import { OUTLINE_BUTTON_CLASSES } from './shared/buttonStyles'

type MealDetailProps = {
  meal: MealPlan
  onBack?: () => void
}

const PILL_CLASSES =
  'rounded-full bg-mist px-3 py-0.5 text-sm font-bold text-deep-teal'
const SECTION_HEADING_CLASSES = 'mb-2 text-sm font-bold text-deep-teal'

const MealDetail = ({ meal, onBack }: MealDetailProps) => {
  const headingRef = useRef<HTMLHeadingElement>(null)
  const { nutrition_per_serving: nutrition } = meal

  useEffect(() => {
    headingRef.current?.focus()
  }, [])

  return (
    <article className="space-y-5">
      {onBack && (
        <button
          type="button"
          onClick={onBack}
          className={OUTLINE_BUTTON_CLASSES}
        >
          ← Back
        </button>
      )}

      <div
        aria-hidden="true"
        className="flex h-40 items-center justify-center rounded-2xl bg-mist text-deep-teal"
      >
        Image
      </div>

      <div className="space-y-2">
        <h2
          ref={headingRef}
          tabIndex={-1}
          className="text-2xl font-bold text-espresso outline-none"
        >
          {meal.meal_name}
        </h2>
        {meal.meal_description && (
          <p className="text-espresso">{meal.meal_description}</p>
        )}
        <ul className="flex flex-wrap gap-2">
          <li className={PILL_CLASSES}>Prep {meal.prep_time_minutes} min</li>
          <li className={PILL_CLASSES}>Cook {meal.cook_time_minutes} min</li>
          <li className={PILL_CLASSES}>
            {meal.servings} {meal.servings === 1 ? 'serving' : 'servings'}
          </li>
        </ul>
      </div>

      <section aria-labelledby="nutrition-heading">
        <h3 id="nutrition-heading" className={SECTION_HEADING_CLASSES}>
          Nutrition per serving
        </h3>
        <ul className="flex flex-wrap gap-2">
          <li className={PILL_CLASSES}>{nutrition.calories} cal</li>
          <li className={PILL_CLASSES}>Carbs {nutrition.carbs_g} g</li>
          <li className={PILL_CLASSES}>Protein {nutrition.protein_g} g</li>
          <li className={PILL_CLASSES}>Fat {nutrition.fat_g} g</li>
        </ul>
      </section>

      {meal.allergens.length > 0 && (
        <section aria-labelledby="allergens-heading">
          <h3 id="allergens-heading" className={SECTION_HEADING_CLASSES}>
            Allergens
          </h3>
          <ul className="flex flex-wrap gap-2">
            {meal.allergens.map((allergen) => (
              <li
                key={allergen}
                className="rounded-full bg-apricot-2 px-3 py-0.5 text-sm font-bold text-apricot-8"
              >
                {allergen}
              </li>
            ))}
          </ul>
        </section>
      )}

      {meal.side_dishes.length > 0 && (
        <section aria-labelledby="recipe-heading">
          <h3 id="recipe-heading" className={SECTION_HEADING_CLASSES}>
            Ingredients and recipe
          </h3>
          <ul className="space-y-3">
            {meal.side_dishes.map((sideDish) => (
              <li
                key={sideDish.side_dish_id}
                className="space-y-1 rounded-xl border border-pebble bg-white p-4"
              >
                <h4 className="font-bold text-espresso">
                  {sideDish.side_dish_name}
                </h4>
                {sideDish.ingredients.length > 0 && (
                  <ul className="text-sm text-taupe">
                    {sideDish.ingredients.map((ingredient) => (
                      <li key={ingredient.ingredient_id}>
                        {ingredient.ingredient_name} {ingredient.amount}{' '}
                        {ingredient.unit}
                      </li>
                    ))}
                  </ul>
                )}
                {sideDish.cooking_recipe && (
                  <p className="text-espresso">{sideDish.cooking_recipe}</p>
                )}
              </li>
            ))}
          </ul>
        </section>
      )}
    </article>
  )
}

export default MealDetail
