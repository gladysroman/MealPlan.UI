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

  const options = ingredients.filter((item) =>
    section.categories.includes(item.category),
  )
  const sauces = ingredients.filter((item) => item.category === SAUCE_CATEGORY)

  return (
    <fieldset className="space-y-3">
      <legend className="mb-3 text-lg font-bold text-deep-teal">
        {section.label}
      </legend>

      {fields.map((field, index) => {
        const row = rows?.[index]
        const ingredient = ingredientsById.get(row?.ingredientId ?? '')
        const sauce = ingredientsById.get(row?.sauceId ?? '')
        const rowLabel = `${section.label} ${index + 1}`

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
                onClick={() => remove(index)}
                aria-label={`Remove ${rowLabel}`}
                className={OUTLINE_BUTTON_CLASSES}
              >
                Remove
              </button>
            </div>

            {section.hasSauce && (
              <FormField label={`Sauce for ${rowLabel}`} hideLabel>
                {(props) => (
                  <select
                    {...props}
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

            {servings !== null && ingredient && (
              <p className="text-sm text-taupe">
                {amountLine(ingredient, servings)}
              </p>
            )}
            {servings !== null && sauce && (
              <p className="text-sm text-taupe">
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
        className={OUTLINE_BUTTON_CLASSES}
      >
        + Add {fields.length === 0 ? '' : 'another '}
        {section.noun}
      </button>
    </fieldset>
  )
}

export default SideDishSection
