import { zodResolver } from '@hookform/resolvers/zod'
import { useEffect, useMemo } from 'react'
import { useForm, useWatch } from 'react-hook-form'
import type { Ingredient } from '../api/ingredients'
import {
  caloriesPerServing,
  cookMinutes,
  prepMinutes,
  sideDishName,
  suggestedMealName,
} from '../lib/mealCalculations'
import type { CreateMealInput } from '../hooks'
import {
  SECTIONS,
  buildCreateMealInput,
  choicesFromValues,
} from '../lib/mealChoices'
import { mealFormSchema, type MealFormValues } from '../lib/mealFormSchema'
import SideDishSection from './SideDishSection'
import {
  OUTLINE_BUTTON_CLASSES,
  PRIMARY_BUTTON_CLASSES,
} from './shared/buttonStyles'
import FormCard from './shared/FormCard'
import FormField from './shared/FormField'
import { ERROR_BOX_CLASSES, FIELD_ERROR_CLASSES } from './shared/formStyles'

const MAX_SIDE_DISHES = 6

const defaultValues: MealFormValues = {
  servings: 1,
  protein: [{ ingredientId: '', sauceId: '' }],
  produce: [{ ingredientId: '' }],
  grain: [{ ingredientId: '' }],
  mealName: '',
  mealDescription: '',
}

const isValidServings = (value: number | undefined): value is number =>
  value !== undefined && Number.isInteger(value) && value >= 1 && value <= 100

type BuildMealFormProps = {
  ingredients: Ingredient[]
  titleId: string
  onSubmit: (input: CreateMealInput) => void
  onCancel: () => void
  isSaving: boolean
  isCancelling?: boolean
  error?: string
}

const BuildMealForm = ({
  ingredients,
  titleId,
  onSubmit,
  onCancel,
  isSaving,
  isCancelling = false,
  error,
}: BuildMealFormProps) => {
  const {
    control,
    register,
    handleSubmit,
    setFocus,
    trigger,
    formState: { errors, isSubmitted },
  } = useForm<MealFormValues>({
    resolver: zodResolver(mealFormSchema),
    defaultValues,
  })

  const ingredientsById = useMemo(
    () => new Map(ingredients.map((item) => [item.ingredient_id, item])),
    [ingredients],
  )

  // Every field has a default, so every field is always there.
  const values = useWatch({ control }) as MealFormValues
  const servings = isValidServings(values.servings) ? values.servings : null

  const choices = choicesFromValues(values, ingredientsById)
  const chosenIngredients = choices.flatMap(({ ingredient, sauce }) =>
    sauce ? [ingredient, sauce] : [ingredient],
  )
  const pickedIds = new Set(
    choices.map(({ ingredient }) => ingredient.ingredient_id),
  )
  const rowCount = SECTIONS.reduce(
    (total, { key }) => total + values[key].length,
    0,
  )

  // These errors are about the rows together, so once Save has been pressed,
  // the whole form is checked on every change to the rows.
  const rowsKey = JSON.stringify(SECTIONS.map(({ key }) => values[key]))
  useEffect(() => {
    if (isSubmitted) void trigger()
  }, [rowsKey, isSubmitted, trigger])

  const suggestedName = suggestedMealName(
    choices.map(({ ingredient, sauce }) => sideDishName(ingredient, sauce)),
  )
  const hasMeal = choices.length > 0

  // Not a field, so it is not in the form's typed errors.
  const sideDishesError = (errors as { sideDishes?: { message?: string } })
    .sideDishes?.message

  return (
    <FormCard
      title="Build Your Meal"
      titleId={titleId}
      onSubmit={handleSubmit(
        (values) => onSubmit(buildCreateMealInput(values, ingredientsById)),
        (fieldErrors, event) => {
          // "Add at least one side dish" has no field, so focus the first dropdown,
          // or the first Add button when every row was removed.
          if (!('sideDishes' in fieldErrors)) return
          const first = SECTIONS.find(({ key }) => values[key].length > 0)
          if (first) {
            setFocus(`${first.key}.0.ingredientId`)
          } else if (event?.target instanceof HTMLFormElement) {
            event.target
              .querySelector<HTMLButtonElement>('[data-add-row]')
              ?.focus()
          }
        },
      )}
      noValidate
      widthClassName="max-w-2xl"
    >
      <FormField label="Servings" error={errors.servings?.message}>
        {(props) => (
          <input
            {...props}
            type="number"
            inputMode="numeric"
            min={1}
            max={100}
            step={1}
            {...register('servings', { valueAsNumber: true })}
          />
        )}
      </FormField>

      {SECTIONS.map((section) => (
        <SideDishSection
          key={section.key}
          section={section}
          control={control}
          register={register}
          errors={errors}
          ingredients={ingredients}
          ingredientsById={ingredientsById}
          servings={servings}
          pickedIds={pickedIds}
          canAddRow={rowCount < MAX_SIDE_DISHES}
        />
      ))}

      <div>
        <p role="status" className="text-sm font-bold text-deep-teal">
          {choices.length} of {MAX_SIDE_DISHES} side dishes
        </p>
        {sideDishesError && (
          <p role="alert" className={FIELD_ERROR_CLASSES}>
            {sideDishesError}
          </p>
        )}
      </div>

      <FormField label="Meal name" optional error={errors.mealName?.message}>
        {(props) => (
          <input
            {...props}
            type="text"
            placeholder={suggestedName}
            {...register('mealName')}
          />
        )}
      </FormField>

      <FormField
        label="Description"
        optional
        error={errors.mealDescription?.message}
      >
        {(props) => (
          <textarea rows={3} {...props} {...register('mealDescription')} />
        )}
      </FormField>

      <div role="status">
        <dl className="grid grid-cols-3 gap-3 rounded-xl bg-mist p-4 text-center">
          <div>
            <dt className="text-sm font-bold text-deep-teal">Calories</dt>
            <dd className="text-espresso">
              {hasMeal && servings !== null
                ? `${caloriesPerServing(choices, servings)} per serving`
                : '—'}
            </dd>
          </div>
          <div>
            <dt className="text-sm font-bold text-deep-teal">Prep</dt>
            <dd className="text-espresso">
              {hasMeal ? `${prepMinutes(chosenIngredients)} min` : '—'}
            </dd>
          </div>
          <div>
            <dt className="text-sm font-bold text-deep-teal">Cook</dt>
            <dd className="text-espresso">
              {hasMeal ? `${cookMinutes(chosenIngredients)} min` : '—'}
            </dd>
          </div>
        </dl>
      </div>
      <p className="-mt-3 text-center text-sm text-taupe">
        Calories and times are estimates.
      </p>

      {error && (
        <p role="alert" className={ERROR_BOX_CLASSES}>
          {error}
        </p>
      )}

      <button
        type="submit"
        disabled={isSaving || isCancelling}
        className={`w-full ${PRIMARY_BUTTON_CLASSES}`}
      >
        {isSaving ? 'Saving…' : 'Save'}
      </button>
      <button
        type="button"
        onClick={onCancel}
        disabled={isSaving || isCancelling}
        className={`min-h-11 w-full ${OUTLINE_BUTTON_CLASSES}`}
      >
        {isCancelling ? 'Cancelling…' : 'Cancel'}
      </button>
    </FormCard>
  )
}

export default BuildMealForm
