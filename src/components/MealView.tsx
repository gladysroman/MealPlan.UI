import { useNavigate } from 'react-router'
import { getErrorMessage } from '../api/errorMessages'
import { useCurrentUser, useMeal } from '../hooks'
import MealDetail from './MealDetail'
import { OUTLINE_BUTTON_CLASSES } from './shared/buttonStyles'
import { ERROR_BOX_CLASSES } from './shared/formStyles'

type MealViewProps = {
  mealId: string
}

const MealView = ({ mealId }: MealViewProps) => {
  const meal = useMeal(mealId)
  const { data: user } = useCurrentUser()
  const navigate = useNavigate()

  const goBack = user
    ? () => navigate('/', { state: { fromMealId: mealId } })
    : undefined

  if (meal.isError) {
    return (
      <div className="space-y-3">
        <p role="alert" className={ERROR_BOX_CLASSES}>
          {getErrorMessage(meal.error)}
        </p>
        <button
          type="button"
          onClick={() => void meal.refetch()}
          className={OUTLINE_BUTTON_CLASSES}
        >
          Try again
        </button>
      </div>
    )
  }

  if (meal.isPending) {
    return <p className="text-espresso">Loading meal…</p>
  }

  if (meal.data === null) {
    return (
      <div className="space-y-3">
        <p role="status" className="text-espresso">
          Meal not found.
        </p>
        {user && (
          <button
            type="button"
            onClick={() => navigate('/')}
            className={OUTLINE_BUTTON_CLASSES}
          >
            ← Back
          </button>
        )}
      </div>
    )
  }

  return <MealDetail meal={meal.data} onBack={goBack} />
}

export default MealView
