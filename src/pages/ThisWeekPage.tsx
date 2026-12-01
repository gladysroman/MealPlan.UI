import { useState } from 'react'
import BuildMealModal from '../components/BuildMealModal'
import { PRIMARY_BUTTON_CLASSES } from '../components/shared/buttonStyles'
import { useCurrentUser } from '../hooks'

const ThisWeekPage = () => {
  const { data: user } = useCurrentUser()
  const [isBuilding, setIsBuilding] = useState(false)
  const [savedName, setSavedName] = useState<string>()

  return (
    <div className="space-y-4">
      <div className="flex items-start justify-between gap-4">
        <h1 className="text-2xl font-bold">This Week</h1>
        <button
          type="button"
          aria-label="Build a meal"
          title="Build a meal"
          onClick={() => {
            setSavedName(undefined)
            setIsBuilding(true)
          }}
          className={`text-xl leading-none ${PRIMARY_BUTTON_CLASSES}`}
        >
          +
        </button>
      </div>

      {savedName && (
        <p
          role="status"
          className="rounded-xl border border-lagoon bg-mist px-4 py-3 text-sm font-bold text-deep-teal"
        >
          Saved “{savedName}”.
        </p>
      )}

      {user && (
        <BuildMealModal
          open={isBuilding}
          onClose={() => setIsBuilding(false)}
          userId={user.user_id}
          onSaved={(meal) => {
            setSavedName(meal.meal_name)
            setIsBuilding(false)
          }}
        />
      )}
    </div>
  )
}

export default ThisWeekPage
