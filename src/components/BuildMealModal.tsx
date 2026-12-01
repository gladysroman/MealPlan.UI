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

const saveErrorMessage = (error: unknown): string =>
  error instanceof SideDishSaveError
    ? `Could not save "${error.sideDishName}". ${getErrorMessage(error.cause)}`
    : getErrorMessage(error)

const LEFTOVER_NOTICE =
  'Some unsaved side dishes could not be removed. They will be removed the next time you open the app. Press Cancel again to close.'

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
  const { data: ingredients, isPending, isError, refetch } = useIngredients()
  const {
    mutate,
    isPending: isSaving,
    error,
    reset,
    discardCreated,
  } = useCreateMeal(userId)
  const [notice, setNotice] = useState<string>()
  const [isCancelling, setIsCancelling] = useState(false)

  useLeftoverCleanup(userId, open)

  const handleSubmit = (input: CreateMealInput) => {
    setNotice(undefined)
    mutate(input, {
      onSuccess: (meal) => {
        reset()
        onSaved(meal)
      },
    })
  }

  const handleCancel = async () => {
    if (isSaving || isCancelling) return
    setIsCancelling(true)
    const failed = await discardCreated()
    setIsCancelling(false)
    if (failed > 0) {
      setNotice(LEFTOVER_NOTICE)
      return
    }
    setNotice(undefined)
    reset()
    onClose()
  }

  return (
    <Modal open={open} onClose={() => void handleCancel()} labelledBy={titleId}>
      {ingredients ? (
        <BuildMealForm
          ingredients={ingredients}
          titleId={titleId}
          onSubmit={handleSubmit}
          onCancel={() => void handleCancel()}
          isSaving={isSaving}
          isCancelling={isCancelling}
          error={notice ?? (error ? saveErrorMessage(error) : undefined)}
        />
      ) : (
        <FormCard title="Build Your Meal" titleId={titleId}>
          {isPending && (
            <p className="text-center text-espresso">Loading ingredients…</p>
          )}
          {isError && (
            <>
              <p role="alert" className={ERROR_BOX_CLASSES}>
                Could not load the ingredients. Please try again.
              </p>
              <button
                type="button"
                onClick={() => void refetch()}
                className={`w-full ${PRIMARY_BUTTON_CLASSES}`}
              >
                Try again
              </button>
            </>
          )}
          <button
            type="button"
            onClick={onClose}
            className={`w-full ${OUTLINE_BUTTON_CLASSES}`}
          >
            Cancel
          </button>
        </FormCard>
      )}
    </Modal>
  )
}

export default BuildMealModal
