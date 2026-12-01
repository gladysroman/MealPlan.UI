import type { FieldErrors, UseFormRegister } from 'react-hook-form'
import type { Ingredient } from '../api/ingredients'
import { amountLine } from '../lib/mealCalculations'
import type { Section } from '../lib/mealChoices'
import type { MealFormValues } from '../lib/mealFormSchema'
import { OUTLINE_BUTTON_CLASSES } from './shared/buttonStyles'
import FormField from './shared/FormField'

const joinIds = (...ids: (string | undefined)[]) =>
  ids.filter(Boolean).join(' ') || undefined

type SideDishRowProps = {
  section: Section
  index: number
  rowId: string
  register: UseFormRegister<MealFormValues>
  errors: FieldErrors<MealFormValues>
  ingredientOptions: Ingredient[]
  sauceOptions: Ingredient[]
  chosenIngredient: Ingredient | undefined
  chosenSauce: Ingredient | undefined
  pickedIngredientIds: Set<string>
  servings: number | null
  onRemove: () => void
}

const SideDishRow = ({
  section,
  index,
  rowId,
  register,
  errors,
  ingredientOptions,
  sauceOptions,
  chosenIngredient,
  chosenSauce,
  pickedIngredientIds,
  servings,
  onRemove,
}: SideDishRowProps) => {
  const rowLabel = `${section.label} ${index + 1}`
  const ingredientAmountId = `${rowId}-amount`
  const sauceAmountId = `${rowId}-sauce-amount`

  const ingredientAmount =
    chosenIngredient && servings !== null
      ? amountLine(chosenIngredient, servings)
      : undefined
  const sauceAmount =
    chosenSauce && servings !== null
      ? `${chosenSauce.name}: ${amountLine(chosenSauce, servings)}`
      : undefined

  return (
    <div className="space-y-2 rounded-xl border border-pebble bg-sand/50 p-3">
      <div className="flex items-start gap-2">
        <div className="min-w-0 flex-1">
          <FormField
            label={rowLabel}
            hideLabel
            error={errors[section.key]?.[index]?.ingredientId?.message}
          >
            {(props) => (
              <select
                {...props}
                aria-describedby={joinIds(
                  props['aria-describedby'],
                  ingredientAmount ? ingredientAmountId : undefined,
                )}
                data-ingredient-select
                {...register(`${section.key}.${index}.ingredientId`)}
              >
                <option value="">Choose a {section.noun}…</option>
                {ingredientOptions.map((option) => (
                  <option
                    key={option.ingredient_id}
                    value={option.ingredient_id}
                    disabled={
                      pickedIngredientIds.has(option.ingredient_id) &&
                      option.ingredient_id !== chosenIngredient?.ingredient_id
                    }
                  >
                    {option.name}
                  </option>
                ))}
              </select>
            )}
          </FormField>
        </div>
        <button
          type="button"
          onClick={onRemove}
          aria-label={`Remove ${rowLabel}`}
          className={`min-h-11 ${OUTLINE_BUTTON_CLASSES}`}
        >
          Remove
        </button>
      </div>

      {section.hasSauce && (
        <FormField label={`Sauce for ${rowLabel}`} hideLabel>
          {(props) => (
            <select
              {...props}
              aria-describedby={joinIds(
                props['aria-describedby'],
                sauceAmount ? sauceAmountId : undefined,
              )}
              {...register(`${section.key}.${index}.sauceId`)}
            >
              <option value="">Add a sauce (optional)</option>
              {sauceOptions.map((option) => (
                <option key={option.ingredient_id} value={option.ingredient_id}>
                  {option.name}
                </option>
              ))}
            </select>
          )}
        </FormField>
      )}

      {ingredientAmount && (
        <p id={ingredientAmountId} className="text-sm text-taupe">
          {ingredientAmount}
        </p>
      )}
      {sauceAmount && (
        <p id={sauceAmountId} className="text-sm text-taupe">
          {sauceAmount}
        </p>
      )}
    </div>
  )
}

export default SideDishRow
