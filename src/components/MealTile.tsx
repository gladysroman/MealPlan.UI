import type { Ref } from 'react'
import type { MealPlan } from '../api/meals'

type MealTileProps = {
  meal: MealPlan
  onSelect: (mealId: string) => void
  ref?: Ref<HTMLButtonElement>
}

const MealTile = ({ meal, onSelect, ref }: MealTileProps) => (
  <button
    ref={ref}
    type="button"
    onClick={() => onSelect(meal.meal_id)}
    className="flex w-full cursor-pointer items-center gap-4 rounded-2xl border border-pebble bg-white p-3 text-left shadow-sm transition-colors hover:bg-sand/50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-deep-teal"
  >
    <span
      aria-hidden="true"
      className="flex size-16 shrink-0 items-center justify-center rounded-xl bg-mist text-xs text-deep-teal"
    >
      Image
    </span>
    <span className="min-w-0">
      <span className="block font-bold text-espresso">{meal.meal_name}</span>
      <span className="block text-sm text-taupe">
        Prep {meal.prep_time_minutes} min · Cook {meal.cook_time_minutes} min
      </span>
      <span className="block text-sm text-taupe">
        {meal.nutrition_per_serving.calories} cal per serving
      </span>
    </span>
  </button>
)

export default MealTile
