import { useId, useState } from 'react'
import { getErrorMessage } from '../api/errorMessages'
import type { Meal } from '../api/meals'
import {
  SideDishSaveError,
  useCreateMeal,
  useIngredients,
  useLeftoverCleanup,
  type CreateMealInput,
} from '../hooks'
import BuildMealForm from './BuildMealForm'
import {
  OUTLINE_BUTTON_CLASSES,
  PRIMARY_BUTTON_CLASSES,
} from './shared/buttonStyles'
import FormCard from './shared/FormCard'
import { ERROR_BOX_CLASSES } from './shared/formStyles'
import Modal from './shared/Modal'

const UNREMOVED_SIDE_DISHES_NOTICE =
  'Some unsaved side dishes could not be removed. They will be removed the next time you open the app. Press Cancel again to close.'

const getSaveErrorMessage = (error: unknown): string =>
  error instanceof SideDishSaveError
    ? `Could not save "${error.sideDishName}". ${getErrorMessage(error.cause)}`
    : getErrorMessage(error)

type IngredientsNotReadyProps = {
  titleId: string
  failedToLoad: boolean
  onRetry: () => void
  onCancel: () => void
}

const IngredientsNotReady = ({
  titleId,
  failedToLoad,
  onRetry,
  onCancel,
}: IngredientsNotReadyProps) => (
  <FormCard title="Build Your Meal" titleId={titleId}>
    {failedToLoad ? (
      <>
        <p role="alert" className={ERROR_BOX_CLASSES}>
          Could not load the ingredients. Please try again.
        </p>
        <button
          type="button"
          onClick={onRetry}
          className={`w-full ${PRIMARY_BUTTON_CLASSES}`}
        >
          Try again
        </button>
      </>
    ) : (
      <p className="text-center text-espresso">Loading ingredients…</p>
    )}
    <button
      type="button"
      onClick={onCancel}
      className={`w-full ${OUTLINE_BUTTON_CLASSES}`}
    >
      Cancel
    </button>
  </FormCard>
)

type BuildMealModalProps = {
  open: boolean
  onClose: () => void
  userId: string
  onSaved: (meal: Meal) => void
}

const BuildMealModal = ({
  open,
  onClose,
  userId,
  onSaved,
}: BuildMealModalProps) => {
  const titleId = useId()
  const {
    data: ingredients,
    isError: ingredientsFailedToLoad,
    refetch: reloadIngredients,
  } = useIngredients()
  const {
    mutate: saveMeal,
    isPending: isSaving,
    error: saveError,
    reset: resetSave,
    discardCreated: deleteUnsavedSideDishes,
  } = useCreateMeal(userId)
  const [unremovedNotice, setUnremovedNotice] = useState<string>()
  const [isCancelling, setIsCancelling] = useState(false)

  useLeftoverCleanup(userId, open)

  const formMessage =
    unremovedNotice ?? (saveError ? getSaveErrorMessage(saveError) : undefined)

  const handleSave = (input: CreateMealInput) => {
    setUnremovedNotice(undefined)
    saveMeal(input, {
      onSuccess: (meal) => {
        resetSave()
        onSaved(meal)
      },
    })
  }

  const cancelAndClose = async () => {
    if (isSaving || isCancelling) return

    setIsCancelling(true)
    const failedDeletes = await deleteUnsavedSideDishes()
    setIsCancelling(false)

    if (failedDeletes > 0) {
      setUnremovedNotice(UNREMOVED_SIDE_DISHES_NOTICE)
      return
    }
    setUnremovedNotice(undefined)
    resetSave()
    onClose()
  }

  const handleCancel = () => void cancelAndClose()

  return (
    <Modal open={open} onClose={handleCancel} labelledBy={titleId}>
      {ingredients ? (
        <BuildMealForm
          ingredients={ingredients}
          titleId={titleId}
          onSubmit={handleSave}
          onCancel={handleCancel}
          isSaving={isSaving}
          isCancelling={isCancelling}
          error={formMessage}
        />
      ) : (
        <IngredientsNotReady
          titleId={titleId}
          failedToLoad={ingredientsFailedToLoad}
          onRetry={() => void reloadIngredients()}
          onCancel={onClose}
        />
      )}
    </Modal>
  )
}

export default BuildMealModal
