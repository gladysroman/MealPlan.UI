import { useEffect, useRef, useState } from 'react'
import { useLocation, useNavigate } from 'react-router'
import { getErrorMessage } from '../api/errorMessages'
import BuildMealModal from '../components/BuildMealModal'
import MealTile from '../components/MealTile'
import {
  OUTLINE_BUTTON_CLASSES,
  PRIMARY_BUTTON_CLASSES,
} from '../components/shared/buttonStyles'
import { ERROR_BOX_CLASSES } from '../components/shared/formStyles'
import { useCurrentUser, useUserMeals } from '../hooks'

const cameFromMealId = (state: unknown): string | undefined => {
  if (typeof state !== 'object' || state === null) return undefined
  const { fromMealId } = state as { fromMealId?: unknown }
  return typeof fromMealId === 'string' ? fromMealId : undefined
}

const ThisWeekPage = () => {
  const { data: user } = useCurrentUser()
  const meals = useUserMeals(user?.user_id)
  const [isBuilding, setIsBuilding] = useState(false)
  const navigate = useNavigate()
  const fromMealId = cameFromMealId(useLocation().state)
  const tiles = useRef(new Map<string, HTMLButtonElement>())
  const hasFocusedTile = useRef(false)

  useEffect(() => {
    if (hasFocusedTile.current || fromMealId === undefined || !meals.data)
      return
    tiles.current.get(fromMealId)?.focus()
    hasFocusedTile.current = true
  }, [fromMealId, meals.data])

  return (
    <div className="space-y-4">
      <div className="flex items-start justify-between gap-4">
        <h1 className="text-2xl font-bold">This Week</h1>
        <button
          type="button"
          aria-label="Build a meal"
          title="Build a meal"
          onClick={() => setIsBuilding(true)}
          className={`text-xl leading-none ${PRIMARY_BUTTON_CLASSES}`}
        >
          +
        </button>
      </div>

      {meals.isError ? (
        <div className="space-y-3">
          <p role="alert" className={ERROR_BOX_CLASSES}>
            {getErrorMessage(meals.error)}
          </p>
          <button
            type="button"
            onClick={() => void meals.refetch()}
            className={OUTLINE_BUTTON_CLASSES}
          >
            Try again
          </button>
        </div>
      ) : meals.isPending ? (
        <p className="text-espresso">Loading meals…</p>
      ) : meals.data.length === 0 ? (
        <p className="text-espresso">No meals yet. Use + to build one.</p>
      ) : (
        <ul className="space-y-3">
          {meals.data.map((meal) => (
            <li key={meal.meal_id}>
              <MealTile
                meal={meal}
                onSelect={(mealId) =>
                  navigate(`/meals/${encodeURIComponent(mealId)}`)
                }
                ref={(element) => {
                  if (element) tiles.current.set(meal.meal_id, element)
                  else tiles.current.delete(meal.meal_id)
                }}
              />
            </li>
          ))}
        </ul>
      )}

      {user && (
        <BuildMealModal
          open={isBuilding}
          onClose={() => setIsBuilding(false)}
          userId={user.user_id}
          onSaved={() => setIsBuilding(false)}
        />
      )}
    </div>
  )
}

export default ThisWeekPage
