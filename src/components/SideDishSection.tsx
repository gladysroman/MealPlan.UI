import { useEffect, useRef } from 'react'
import {
  useFieldArray,
  useWatch,
  type Control,
  type FieldErrors,
  type UseFormRegister,
} from 'react-hook-form'
import type { Ingredient } from '../api/ingredients'
import { amountLine } from '../lib/mealCalculations'
import { SAUCE_CATEGORY, type SECTIONS } from '../lib/mealChoices'
import type { MealFormValues } from '../lib/mealFormSchema'
import { OUTLINE_BUTTON_CLASSES } from './shared/buttonStyles'
import FormField from './shared/FormField'

type SideDishSectionProps = {
  section: (typeof SECTIONS)[number]
  control: Control<MealFormValues>
  register: UseFormRegister<MealFormValues>
  errors: FieldErrors<MealFormValues>
  ingredients: Ingredient[]
  ingredientsById: Map<string, Ingredient>
  servings: number | null
  pickedIds: Set<string>
  canAddRow: boolean
}

const SideDishSection = ({
  section,
  control,
  register,
  errors,
  ingredients,
  ingredientsById,
  servings,
  pickedIds,
  canAddRow,
}: SideDishSectionProps) => {
  const { fields, append, remove } = useFieldArray({
    control,
    name: section.key,
  })
  const rows = useWatch({ control, name: section.key })
  const fieldsetRef = useRef<HTMLFieldSetElement>(null)
  const focusAfterRemove = useRef<number | null>(null)

  useEffect(() => {
    const target = focusAfterRemove.current
    if (target === null) return
    focusAfterRemove.current = null
    const fieldset = fieldsetRef.current
    const selects = fieldset?.querySelectorAll<HTMLSelectElement>(
      '[data-ingredient-select]',
    )
    const next =
      selects?.[target] ??
      fieldset?.querySelector<HTMLButtonElement>('[data-add-row]')
    next?.focus()
  }, [fields.length])

  const handleRemove = (index: number) => {
    focusAfterRemove.current = Math.min(index, fields.length - 2)
    remove(index)
  }

  const options = ingredients.filter((item) =>
    section.categories.includes(item.category),
  )
  const sauces = ingredients.filter((item) => item.category === SAUCE_CATEGORY)

  return (
    <fieldset ref={fieldsetRef} className="space-y-3">
      <legend className="mb-3 text-lg font-bold text-deep-teal">
        {section.label}
      </legend>

      {fields.map((field, index) => {
        const row = rows?.[index]
        const ingredient = ingredientsById.get(row?.ingredientId ?? '')
        const sauce = ingredientsById.get(row?.sauceId ?? '')
        const rowLabel = `${section.label} ${index + 1}`
        const ingredientAmountId = `${field.id}-amount`
        const sauceAmountId = `${field.id}-sauce-amount`
        const showIngredientAmount = servings !== null && ingredient
        const showSauceAmount = servings !== null && sauce
        const describedBy = (...ids: (string | undefined)[]) =>
          ids.filter(Boolean).join(' ') || undefined

        return (
          <div
            key={field.id}
            className="space-y-2 rounded-xl border border-pebble bg-sand/50 p-3"
          >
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
                      aria-describedby={describedBy(
                        props['aria-describedby'],
                        showIngredientAmount ? ingredientAmountId : undefined,
                      )}
                      data-ingredient-select
                      {...register(`${section.key}.${index}.ingredientId`)}
                    >
                      <option value="">Choose a {section.noun}…</option>
                      {options.map((item) => (
                        <option
                          key={item.ingredient_id}
                          value={item.ingredient_id}
                          disabled={
                            pickedIds.has(item.ingredient_id) &&
                            item.ingredient_id !== row?.ingredientId
                          }
                        >
                          {item.name}
                        </option>
                      ))}
                    </select>
                  )}
                </FormField>
              </div>
              <button
                type="button"
                onClick={() => handleRemove(index)}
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
                    aria-describedby={describedBy(
                      props['aria-describedby'],
                      showSauceAmount ? sauceAmountId : undefined,
                    )}
                    {...register(`${section.key}.${index}.sauceId`)}
                  >
                    <option value="">Add a sauce (optional)</option>
                    {sauces.map((item) => (
                      <option
                        key={item.ingredient_id}
                        value={item.ingredient_id}
                      >
                        {item.name}
                      </option>
                    ))}
                  </select>
                )}
              </FormField>
            )}

            {showIngredientAmount && (
              <p id={ingredientAmountId} className="text-sm text-taupe">
                {amountLine(ingredient, servings)}
              </p>
            )}
            {showSauceAmount && (
              <p id={sauceAmountId} className="text-sm text-taupe">
                {sauce.name}: {amountLine(sauce, servings)}
              </p>
            )}
          </div>
        )
      })}

      <button
        type="button"
        onClick={() =>
          append(
            section.hasSauce
              ? { ingredientId: '', sauceId: '' }
              : { ingredientId: '' },
          )
        }
        disabled={!canAddRow}
        data-add-row
        className={`min-h-11 ${OUTLINE_BUTTON_CLASSES}`}
      >
        + Add {fields.length === 0 ? '' : 'another '}
        {section.noun}
      </button>
    </fieldset>
  )
}

export default SideDishSection
