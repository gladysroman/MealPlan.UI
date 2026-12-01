import { describe, expect, it } from 'vitest'
import { mealFormSchema, type MealFormValues } from './mealFormSchema'

const valid: MealFormValues = {
  servings: 2,
  protein: [{ ingredientId: 'ing_001', sauceId: '' }],
  produce: [{ ingredientId: 'ing_008' }],
  grain: [{ ingredientId: 'ing_014' }],
  mealName: '',
  mealDescription: '',
}

// Every message, keyed by where it belongs, for example "produce.0.ingredientId".
const errorsFor = (values: unknown): Record<string, string> => {
  const result = mealFormSchema.safeParse(values)
  if (result.success) return {}
  return Object.fromEntries(
    result.error.issues.map((issue) => [issue.path.join('.'), issue.message]),
  )
}

describe('mealFormSchema', () => {
  it('accepts a complete meal', () => {
    expect(mealFormSchema.safeParse(valid).success).toBe(true)
  })

  it('accepts a single side dish', () => {
    const values = {
      ...valid,
      protein: [],
      produce: [],
      grain: [{ ingredientId: 'ing_014' }],
    }
    expect(mealFormSchema.safeParse(values).success).toBe(true)
  })

  describe('servings', () => {
    it.each([1, 100])('accepts %i', (servings) => {
      expect(errorsFor({ ...valid, servings })).toEqual({})
    })

    it.each([0, 101, 2.5, -1, NaN])('rejects %s', (servings) => {
      expect(errorsFor({ ...valid, servings }).servings).toBe(
        'Servings must be a whole number between 1 and 100',
      )
    })
  })

  describe('side dishes', () => {
    it('needs at least one', () => {
      const values = { ...valid, protein: [], produce: [], grain: [] }
      expect(errorsFor(values).sideDishes).toBe('Add at least one side dish')
    })

    it('ignores empty rows, so they do not count as a side dish', () => {
      const values = {
        ...valid,
        protein: [{ ingredientId: '', sauceId: '' }],
        produce: [{ ingredientId: '' }],
        grain: [{ ingredientId: '' }],
      }
      expect(errorsFor(values).sideDishes).toBe('Add at least one side dish')
    })

    it('ignores empty rows next to filled ones', () => {
      const values = {
        ...valid,
        produce: [{ ingredientId: '' }, { ingredientId: 'ing_008' }],
      }
      expect(errorsFor(values)).toEqual({})
    })

    it('allows six', () => {
      const values = {
        ...valid,
        protein: [
          { ingredientId: 'ing_001', sauceId: '' },
          { ingredientId: 'ing_002', sauceId: '' },
        ],
        produce: [{ ingredientId: 'ing_008' }, { ingredientId: 'ing_009' }],
        grain: [{ ingredientId: 'ing_014' }, { ingredientId: 'ing_015' }],
      }
      expect(errorsFor(values)).toEqual({})
    })

    it('rejects seven', () => {
      const values = {
        ...valid,
        protein: [
          { ingredientId: 'ing_001', sauceId: '' },
          { ingredientId: 'ing_002', sauceId: '' },
        ],
        produce: [
          { ingredientId: 'ing_008' },
          { ingredientId: 'ing_009' },
          { ingredientId: 'ing_010' },
        ],
        grain: [{ ingredientId: 'ing_014' }, { ingredientId: 'ing_015' }],
      }
      expect(errorsFor(values).sideDishes).toBe(
        'A meal can have at most 6 side dishes',
      )
    })

    it('does not count empty rows towards the six', () => {
      const values = {
        ...valid,
        produce: [
          { ingredientId: '' },
          { ingredientId: '' },
          { ingredientId: '' },
          { ingredientId: '' },
          { ingredientId: '' },
          { ingredientId: '' },
        ],
      }
      expect(errorsFor(values)).toEqual({})
    })
  })

  describe('duplicates', () => {
    it('rejects the same ingredient twice in one section', () => {
      const values = {
        ...valid,
        produce: [{ ingredientId: 'ing_008' }, { ingredientId: 'ing_008' }],
      }
      expect(errorsFor(values)).toEqual({
        'produce.1.ingredientId': 'This ingredient is already in the meal',
      })
    })

    it('rejects the same ingredient in two sections', () => {
      const values = { ...valid, grain: [{ ingredientId: 'ing_001' }] }
      expect(errorsFor(values)).toEqual({
        'grain.0.ingredientId': 'This ingredient is already in the meal',
      })
    })

    it('allows the same sauce on two different proteins', () => {
      const values = {
        ...valid,
        protein: [
          { ingredientId: 'ing_001', sauceId: 'ing_024' },
          { ingredientId: 'ing_002', sauceId: 'ing_024' },
        ],
      }
      expect(errorsFor(values)).toEqual({})
    })
  })

  describe('sauce', () => {
    it('needs a protein to go with it', () => {
      const values = {
        ...valid,
        protein: [{ ingredientId: '', sauceId: 'ing_024' }],
      }
      expect(errorsFor(values)).toEqual({
        'protein.0.ingredientId': 'Choose a protein for this sauce',
      })
    })
  })

  describe('name and description', () => {
    it('accepts the longest allowed', () => {
      const values = {
        ...valid,
        mealName: 'a'.repeat(150),
        mealDescription: 'b'.repeat(1000),
      }
      expect(errorsFor(values)).toEqual({})
    })

    it('rejects a name over 150 characters', () => {
      expect(errorsFor({ ...valid, mealName: 'a'.repeat(151) }).mealName).toBe(
        'Meal name must be 150 characters or fewer',
      )
    })

    it('rejects a description over 1000 characters', () => {
      expect(
        errorsFor({ ...valid, mealDescription: 'b'.repeat(1001) })
          .mealDescription,
      ).toBe('Description must be 1000 characters or fewer')
    })
  })
})
