import { z } from 'zod'

// API limits.
const MAX_SIDE_DISHES = 6
const MAX_NAME = 150
const MAX_DESCRIPTION = 1000

const SERVINGS_MESSAGE = 'Servings must be a whole number between 1 and 100'

// One row of the form. An empty ingredientId means nothing is chosen yet.
// sauceId is only on protein rows.
const rowSchema = z.object({
  ingredientId: z.string(),
  sauceId: z.string().optional(),
})

const SECTIONS = ['protein', 'produce', 'grain'] as const

export const mealFormSchema = z
  .object({
    servings: z
      .number({ error: SERVINGS_MESSAGE })
      .int({ error: SERVINGS_MESSAGE })
      .min(1, { error: SERVINGS_MESSAGE })
      .max(100, { error: SERVINGS_MESSAGE }),
    protein: z.array(rowSchema),
    produce: z.array(rowSchema),
    grain: z.array(rowSchema),
    mealName: z
      .string()
      .max(MAX_NAME, `Meal name must be ${MAX_NAME} characters or fewer`),
    mealDescription: z
      .string()
      .max(
        MAX_DESCRIPTION,
        `Description must be ${MAX_DESCRIPTION} characters or fewer`,
      ),
  })
  .check((context) => {
    const values = context.value
    const seen = new Set<string>()
    let filledRows = 0

    for (const section of SECTIONS) {
      values[section].forEach((row, index) => {
        if (row.ingredientId === '') {
          // A sauce on its own has no dish to go with.
          if (row.sauceId) {
            context.issues.push({
              code: 'custom',
              message: 'Choose a protein for this sauce',
              path: [section, index, 'ingredientId'],
              input: values,
            })
          }
          return
        }

        filledRows += 1
        if (seen.has(row.ingredientId)) {
          context.issues.push({
            code: 'custom',
            message: 'This ingredient is already in the meal',
            path: [section, index, 'ingredientId'],
            input: values,
          })
        }
        seen.add(row.ingredientId)
      })
    }

    if (filledRows === 0) {
      context.issues.push({
        code: 'custom',
        message: 'Add at least one side dish',
        path: ['sideDishes'],
        input: values,
      })
    } else if (filledRows > MAX_SIDE_DISHES) {
      context.issues.push({
        code: 'custom',
        message: `A meal can have at most ${MAX_SIDE_DISHES} side dishes`,
        path: ['sideDishes'],
        input: values,
      })
    }
  })

export type MealFormValues = z.infer<typeof mealFormSchema>
