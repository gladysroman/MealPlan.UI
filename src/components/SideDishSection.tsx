import {
  useFieldArray,
  useWatch,
  type Control,
  type FieldErrors,
  type UseFormRegister,
} from 'react-hook-form'
import type { Ingredient } from '../api/ingredients'
import { useFocusAfterRemove } from '../hooks'
import { SAUCE_CATEGORY, type Section } from '../lib/mealChoices'
import type { MealFormValues } from '../lib/mealFormSchema'
import SideDishRow from './SideDishRow'
import { OUTLINE_BUTTON_CLASSES } from './shared/buttonStyles'

type SideDishSectionProps = {
  section: Section
  control: Control<MealFormValues>
  register: UseFormRegister<MealFormValues>
  errors: FieldErrors<MealFormValues>
  ingredients: Ingredient[]
  ingredientsById: Map<string, Ingredient>
  servings: number | null
  pickedIngredientIds: Set<string>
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
  pickedIngredientIds,
  canAddRow,
}: SideDishSectionProps) => {
  const {
    fields: rows,
    append: addRow,
    remove: removeRow,
  } = useFieldArray({ control, name: section.key })
  const rowValues = useWatch({ control, name: section.key })
  const { containerRef, focusNearestRowAfterRemoving } = useFocusAfterRemove(
    rows.length,
  )

  const ingredientOptions = ingredients.filter((ingredient) =>
    section.categories.includes(ingredient.category),
  )
  const sauceOptions = ingredients.filter(
    (ingredient) => ingredient.category === SAUCE_CATEGORY,
  )
  const emptyRow = section.hasSauce
    ? { ingredientId: '', sauceId: '' }
    : { ingredientId: '' }

  const handleRemove = (index: number) => {
    focusNearestRowAfterRemoving(index)
    removeRow(index)
  }

  return (
    <fieldset ref={containerRef} className="space-y-3">
      <legend className="mb-3 text-lg font-bold text-deep-teal">
        {section.label}
      </legend>

      {rows.map((row, index) => (
        <SideDishRow
          key={row.id}
          rowId={row.id}
          section={section}
          index={index}
          register={register}
          errors={errors}
          ingredientOptions={ingredientOptions}
          sauceOptions={sauceOptions}
          chosenIngredient={ingredientsById.get(
            rowValues?.[index]?.ingredientId ?? '',
          )}
          chosenSauce={ingredientsById.get(rowValues?.[index]?.sauceId ?? '')}
          pickedIngredientIds={pickedIngredientIds}
          servings={servings}
          onRemove={() => handleRemove(index)}
        />
      ))}

      <button
        type="button"
        onClick={() => addRow(emptyRow)}
        disabled={!canAddRow}
        data-add-row
        className={`min-h-11 ${OUTLINE_BUTTON_CLASSES}`}
      >
        + Add {rows.length === 0 ? '' : 'another '}
        {section.noun}
      </button>
    </fieldset>
  )
}

export default SideDishSection
