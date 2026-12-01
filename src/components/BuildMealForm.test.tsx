import { fireEvent, render, screen, waitFor } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'
import type { Ingredient } from '../api/ingredients'
import BuildMealForm from './BuildMealForm'

const ingredient = (overrides: Partial<Ingredient>): Ingredient => ({
  ingredient_id: 'ing_x',
  name: 'Thing',
  category: 'protein',
  allergens: [],
  default_serving_g: 100,
  prep_minutes: 0,
  cook_minutes: 0,
  cooking_step: 'Cook the thing ({amount}).',
  nutrition_per_100g: { calories: 100, carbs_g: 10, protein_g: 10, fat_g: 10 },
  created_date: '2026-11-29',
  updated_date: '2026-11-29',
  ...overrides,
})

const ingredients: Ingredient[] = [
  ingredient({
    ingredient_id: 'ing_001',
    name: 'Chicken',
    default_serving_g: 150,
    prep_minutes: 5,
    cook_minutes: 20,
    nutrition_per_100g: {
      calories: 165,
      carbs_g: 0,
      protein_g: 31,
      fat_g: 3.6,
    },
  }),
  ingredient({ ingredient_id: 'ing_021', name: 'Steak' }),
  ingredient({
    ingredient_id: 'ing_008',
    name: 'Broccoli',
    category: 'vegetable',
  }),
  ingredient({ ingredient_id: 'ing_011', name: 'Banana', category: 'fruit' }),
  ingredient({
    ingredient_id: 'ing_014',
    name: 'Brown Rice',
    category: 'grain',
    default_serving_g: 150,
    prep_minutes: 2,
    cook_minutes: 40,
    nutrition_per_100g: {
      calories: 112,
      carbs_g: 23.5,
      protein_g: 2.3,
      fat_g: 0.8,
    },
  }),
  ingredient({
    ingredient_id: 'ing_024',
    name: 'BBQ Sauce',
    category: 'sauce',
    default_serving_g: 45,
  }),
]

const setup = (props: { isSaving?: boolean; error?: string } = {}) => {
  const onSubmit = vi.fn()
  const onCancel = vi.fn()
  render(
    <BuildMealForm
      ingredients={ingredients}
      titleId="title"
      onSubmit={onSubmit}
      onCancel={onCancel}
      isSaving={props.isSaving ?? false}
      error={props.error}
    />,
  )
  return { onSubmit, onCancel }
}

const choose = (label: string, value: string) =>
  fireEvent.change(screen.getByLabelText(label), { target: { value } })

const save = () => fireEvent.click(screen.getByRole('button', { name: 'Save' }))

describe('BuildMealForm', () => {
  it('starts with 1 serving and one empty row in each section', () => {
    setup()

    expect(screen.getByLabelText('Servings')).toHaveValue(1)
    expect(screen.getByLabelText('Protein 1')).toHaveValue('')
    expect(screen.getByLabelText('Fruits & Vegetables 1')).toHaveValue('')
    expect(screen.getByLabelText('Grain 1')).toHaveValue('')
    expect(screen.getByText('0 of 6 side dishes')).toBeInTheDocument()
  })

  it('fills each dropdown from its own categories', () => {
    setup()

    const names = (label: string) =>
      Array.from(
        (screen.getByLabelText(label) as HTMLSelectElement).options,
      ).map((option) => option.text)

    expect(names('Protein 1')).toEqual([
      'Choose a protein…',
      'Chicken',
      'Steak',
    ])
    expect(names('Fruits & Vegetables 1')).toEqual([
      'Choose a fruit or vegetable…',
      'Broccoli',
      'Banana',
    ])
    expect(names('Grain 1')).toEqual(['Choose a grain…', 'Brown Rice'])
    expect(names('Sauce for Protein 1')).toEqual([
      'Add a sauce (optional)',
      'BBQ Sauce',
    ])
  })

  it('has a sauce dropdown on protein rows only', () => {
    setup()

    expect(screen.getAllByLabelText(/^Sauce for/)).toHaveLength(1)
  })

  it('shows the calculated amount, and updates it with the servings', () => {
    setup()

    choose('Protein 1', 'ing_001')
    expect(screen.getByText('150 g × 1 serving = 150 g')).toBeInTheDocument()

    fireEvent.change(screen.getByLabelText('Servings'), {
      target: { value: '3' },
    })
    expect(screen.getByText('150 g × 3 servings = 450 g')).toBeInTheDocument()
  })

  it('shows the sauce amount on the same row', () => {
    setup()

    choose('Protein 1', 'ing_001')
    choose('Sauce for Protein 1', 'ing_024')

    expect(
      screen.getByText('BBQ Sauce: 45 g × 1 serving = 45 g'),
    ).toBeInTheDocument()
  })

  it('shows calories, prep and cook time, and counts the side dishes', () => {
    setup()

    choose('Protein 1', 'ing_001')
    choose('Grain 1', 'ing_014')

    // Chicken 248 + rice 168 = 416 for one serving
    expect(screen.getByText('416 per serving')).toBeInTheDocument()
    expect(screen.getByText('7 min')).toBeInTheDocument()
    expect(screen.getByText('40 min')).toBeInTheDocument()
    expect(screen.getByText('2 of 6 side dishes')).toBeInTheDocument()
  })

  it('suggests a meal name from the chosen dishes', () => {
    setup()

    choose('Protein 1', 'ing_001')
    choose('Sauce for Protein 1', 'ing_024')
    choose('Grain 1', 'ing_014')

    expect(screen.getByLabelText('Meal name (optional)')).toHaveAttribute(
      'placeholder',
      'Chicken with BBQ Sauce & Brown Rice',
    )
  })

  it('does not offer an ingredient that is already picked in another row', () => {
    setup()
    choose('Protein 1', 'ing_001')

    fireEvent.click(
      screen.getByRole('button', { name: '+ Add another protein' }),
    )

    const second = screen.getByLabelText('Protein 2') as HTMLSelectElement
    const chicken = Array.from(second.options).find(
      (option) => option.text === 'Chicken',
    )
    expect(chicken).toBeDisabled()
  })

  it('removes a row', () => {
    setup()

    fireEvent.click(screen.getByRole('button', { name: 'Remove Grain 1' }))

    expect(screen.queryByLabelText('Grain 1')).not.toBeInTheDocument()
    expect(
      screen.getByRole('button', { name: '+ Add grain' }),
    ).toBeInTheDocument()
  })

  it('stops adding rows at 6', () => {
    setup()

    // Three rows to start with.
    fireEvent.click(
      screen.getByRole('button', { name: '+ Add another protein' }),
    )
    fireEvent.click(screen.getByRole('button', { name: '+ Add another grain' }))
    fireEvent.click(
      screen.getByRole('button', { name: '+ Add another fruit or vegetable' }),
    )

    expect(
      screen.getByRole('button', { name: '+ Add another protein' }),
    ).toBeDisabled()
    expect(
      screen.getByRole('button', { name: '+ Add another grain' }),
    ).toBeDisabled()
  })

  it('will not save with no side dish', async () => {
    const { onSubmit } = setup()

    save()

    expect(
      await screen.findByText('Add at least one side dish'),
    ).toBeInTheDocument()
    expect(onSubmit).not.toHaveBeenCalled()
  })

  it('shows a problem with the servings', async () => {
    const { onSubmit } = setup()
    choose('Protein 1', 'ing_001')
    fireEvent.change(screen.getByLabelText('Servings'), {
      target: { value: '0' },
    })

    save()

    expect(
      await screen.findByText(
        'Servings must be a whole number between 1 and 100',
      ),
    ).toBeInTheDocument()
    expect(onSubmit).not.toHaveBeenCalled()
  })

  it('passes what was entered to onSubmit', async () => {
    const { onSubmit } = setup()
    choose('Protein 1', 'ing_001')
    choose('Sauce for Protein 1', 'ing_024')
    choose('Grain 1', 'ing_014')
    fireEvent.change(screen.getByLabelText('Servings'), {
      target: { value: '2' },
    })
    fireEvent.change(screen.getByLabelText('Meal name (optional)'), {
      target: { value: 'Dinner' },
    })

    save()

    await waitFor(() => expect(onSubmit).toHaveBeenCalledTimes(1))
    const input = onSubmit.mock.calls[0][0]
    expect(input.meal).toEqual({
      meal_name: 'Dinner',
      meal_description: '',
      servings: 2,
      prep_time_minutes: 7,
      cook_time_minutes: 40,
    })
    expect(
      input.sideDishes.map(
        (item: { side_dish_name: string }) => item.side_dish_name,
      ),
    ).toEqual(['Chicken with BBQ Sauce', 'Brown Rice'])
  })

  it('shows Saving… and switches the buttons off while saving', () => {
    setup({ isSaving: true })

    expect(screen.getByRole('button', { name: 'Saving…' })).toBeDisabled()
    expect(screen.getByRole('button', { name: 'Cancel' })).toBeDisabled()
  })

  it('shows an error from a failed save', () => {
    setup({ error: 'Could not save "Chicken".' })

    expect(screen.getByRole('alert')).toHaveTextContent('Could not save')
  })

  it('calls onCancel', () => {
    const { onCancel } = setup()

    fireEvent.click(screen.getByRole('button', { name: 'Cancel' }))

    expect(onCancel).toHaveBeenCalledTimes(1)
  })

  it('moves focus to the first field with a problem on save', async () => {
    setup()
    choose('Protein 1', 'ing_001')
    fireEvent.change(screen.getByLabelText('Servings'), {
      target: { value: '0' },
    })

    save()

    await waitFor(() => expect(screen.getByLabelText('Servings')).toHaveFocus())
  })

  it('moves focus to the first dropdown when there is no side dish', async () => {
    setup()

    save()

    await screen.findByText('Add at least one side dish')
    await waitFor(() =>
      expect(screen.getByLabelText('Protein 1')).toHaveFocus(),
    )
  })

  it('links a field problem to its input for screen readers', async () => {
    setup()
    fireEvent.change(screen.getByLabelText('Servings'), {
      target: { value: '0' },
    })

    save()

    const servings = await screen.findByLabelText('Servings')
    expect(servings).toHaveAttribute('aria-invalid', 'true')
    expect(servings).toHaveAccessibleDescription(
      'Servings must be a whole number between 1 and 100',
    )
  })

  it('takes away "Add at least one side dish" once one is chosen', async () => {
    setup()
    save()
    await screen.findByText('Add at least one side dish')

    choose('Protein 1', 'ing_001')

    await waitFor(() =>
      expect(
        screen.queryByText('Add at least one side dish'),
      ).not.toBeInTheDocument(),
    )
  })

  it('moves focus to the first Add button when every row was removed', async () => {
    setup()
    for (const label of ['Protein 1', 'Fruits & Vegetables 1', 'Grain 1']) {
      fireEvent.click(screen.getByRole('button', { name: `Remove ${label}` }))
    }

    save()

    await screen.findByText('Add at least one side dish')
    await waitFor(() =>
      expect(screen.getByRole('button', { name: /Add protein/ })).toHaveFocus(),
    )
  })

  it('switches both buttons off while cancelling', () => {
    render(
      <BuildMealForm
        ingredients={ingredients}
        titleId="title"
        onSubmit={vi.fn()}
        onCancel={vi.fn()}
        isSaving={false}
        isCancelling
      />,
    )

    expect(screen.getByRole('button', { name: 'Save' })).toBeDisabled()
    expect(screen.getByRole('button', { name: 'Cancelling…' })).toBeDisabled()
  })
  describe('accessibility', () => {
    it('focuses the dropdown of a row that was just added', async () => {
      setup()

      fireEvent.click(
        screen.getByRole('button', { name: '+ Add another protein' }),
      )

      await waitFor(() =>
        expect(screen.getByLabelText('Protein 2')).toHaveFocus(),
      )
    })

    it('moves focus to the next row after removing a row', async () => {
      setup()
      fireEvent.click(
        screen.getByRole('button', { name: '+ Add another protein' }),
      )

      fireEvent.click(screen.getByRole('button', { name: 'Remove Protein 1' }))

      await waitFor(() =>
        expect(screen.getByLabelText('Protein 1')).toHaveFocus(),
      )
    })

    it('moves focus to the row above after removing the last row', async () => {
      setup()
      fireEvent.click(
        screen.getByRole('button', { name: '+ Add another protein' }),
      )

      fireEvent.click(screen.getByRole('button', { name: 'Remove Protein 2' }))

      await waitFor(() =>
        expect(screen.getByLabelText('Protein 1')).toHaveFocus(),
      )
    })

    it('moves focus to the Add button after removing the only row', async () => {
      setup()

      fireEvent.click(screen.getByRole('button', { name: 'Remove Grain 1' }))

      await waitFor(() =>
        expect(
          screen.getByRole('button', { name: '+ Add grain' }),
        ).toHaveFocus(),
      )
    })

    it('announces the side dish count and the summary when they change', () => {
      setup()

      expect(screen.getByText('0 of 6 side dishes')).toHaveAttribute(
        'role',
        'status',
      )
      expect(screen.getByText('Calories').closest('[role]')).toHaveAttribute(
        'role',
        'status',
      )
    })

    it('reads the calculated amount when a dropdown is focused', () => {
      setup()
      choose('Protein 1', 'ing_001')
      choose('Sauce for Protein 1', 'ing_024')

      expect(screen.getByLabelText('Protein 1')).toHaveAccessibleDescription(
        '150 g × 1 serving = 150 g',
      )
      expect(
        screen.getByLabelText('Sauce for Protein 1'),
      ).toHaveAccessibleDescription('BBQ Sauce: 45 g × 1 serving = 45 g')
    })

    it('keeps a row problem and the amount in the description together', async () => {
      setup()
      choose('Protein 1', 'ing_001')
      fireEvent.click(
        screen.getByRole('button', { name: '+ Add another protein' }),
      )
      fireEvent.change(screen.getByLabelText('Protein 2'), {
        target: { value: 'ing_001' },
      })
      save()

      await screen.findByText('This ingredient is already in the meal')

      expect(screen.getByLabelText('Protein 2')).toHaveAccessibleDescription(
        'This ingredient is already in the meal 150 g × 1 serving = 150 g',
      )
    })

    it('makes the buttons at least 44 px tall', () => {
      setup()

      for (const name of [
        'Remove Protein 1',
        '+ Add another protein',
        'Cancel',
      ]) {
        expect(screen.getByRole('button', { name })).toHaveClass('min-h-11')
      }
    })
  })
})
