import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { act, fireEvent, render, screen, waitFor } from '@testing-library/react'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { ApiError } from '../api/apiClient'
import { getIngredients } from '../api/ingredients'
import type { Ingredient } from '../api/ingredients'
import { createMeal, getUserMeals } from '../api/meals'
import { createSideDish, deleteSideDish } from '../api/sideDishes'
import { addPendingId, readPendingIds } from '../lib/pendingSideDishes'
import BuildMealModal from './BuildMealModal'

vi.mock('../api/ingredients')
vi.mock('../api/meals')
vi.mock('../api/sideDishes')

const USER = 'usr_1'

const chicken = {
  ingredient_id: 'ing_001',
  name: 'Chicken',
  category: 'protein',
  allergens: [],
  default_serving_g: 150,
  prep_minutes: 5,
  cook_minutes: 20,
  cooking_step: 'Grill the chicken ({amount}).',
  nutrition_per_100g: { calories: 165, carbs_g: 0, protein_g: 31, fat_g: 3.6 },
  created_date: '2026-11-29',
  updated_date: '2026-11-29',
} satisfies Ingredient

beforeEach(() => {
  vi.resetAllMocks()
  localStorage.clear()
  HTMLDialogElement.prototype.showModal = vi.fn(function (
    this: HTMLDialogElement,
  ) {
    this.setAttribute('open', '')
  })
  HTMLDialogElement.prototype.close = vi.fn(function (this: HTMLDialogElement) {
    this.removeAttribute('open')
  })
  vi.mocked(getIngredients).mockResolvedValue([chicken])
  vi.mocked(getUserMeals).mockResolvedValue([])
  vi.mocked(createSideDish).mockResolvedValue({ side_dish_id: 'sd_1' } as never)
  vi.mocked(createMeal).mockResolvedValue({ meal_id: 'm_1' } as never)
  vi.mocked(deleteSideDish).mockResolvedValue(undefined)
})

const renderModal = (open = true) => {
  const onClose = vi.fn()
  const onSaved = vi.fn()
  render(
    <QueryClientProvider
      client={
        new QueryClient({ defaultOptions: { queries: { retry: false } } })
      }
    >
      <BuildMealModal
        open={open}
        onClose={onClose}
        userId={USER}
        onSaved={onSaved}
      />
    </QueryClientProvider>,
  )
  return { onClose, onSaved }
}

// Fills in the form with one protein and presses Save.
const saveChickenMeal = async () => {
  fireEvent.change(await screen.findByLabelText('Protein 1'), {
    target: { value: 'ing_001' },
  })
  fireEvent.click(screen.getByRole('button', { name: 'Save' }))
}

const pressEsc = () =>
  act(() => {
    screen
      .getByRole('dialog')
      .dispatchEvent(new Event('cancel', { cancelable: true }))
  })

describe('BuildMealModal', () => {
  it('shows a loading message until the ingredients arrive', async () => {
    vi.mocked(getIngredients).mockReturnValue(new Promise(() => {}))

    renderModal()

    expect(await screen.findByText('Loading ingredients…')).toBeInTheDocument()
  })

  it('shows the form once the ingredients load', async () => {
    renderModal()

    expect(
      await screen.findByRole('dialog', { name: 'Build Your Meal' }),
    ).toBeInTheDocument()
    expect(await screen.findByLabelText('Servings')).toBeInTheDocument()
  })

  it('offers another try when the ingredients fail to load', async () => {
    vi.mocked(getIngredients).mockReset()
    vi.mocked(getIngredients).mockRejectedValueOnce(new Error('down'))
    vi.mocked(getIngredients).mockResolvedValueOnce([chicken])

    renderModal()

    expect(await screen.findByRole('alert')).toHaveTextContent(
      'Could not load the ingredients',
    )
    fireEvent.click(screen.getByRole('button', { name: 'Try again' }))
    expect(await screen.findByLabelText('Servings')).toBeInTheDocument()
  })

  it('closes from Cancel while loading', async () => {
    vi.mocked(getIngredients).mockReturnValue(new Promise(() => {}))
    const { onClose } = renderModal()

    fireEvent.click(await screen.findByRole('button', { name: 'Cancel' }))

    expect(onClose).toHaveBeenCalledTimes(1)
  })

  it('shows nothing while closed', () => {
    renderModal(false)

    expect(screen.queryByText('Build Your Meal')).not.toBeInTheDocument()
  })

  describe('saving', () => {
    it('saves the side dish, then the meal, then reports it saved', async () => {
      const { onSaved } = renderModal()

      await saveChickenMeal()

      await waitFor(() => expect(onSaved).toHaveBeenCalledTimes(1))
      expect(onSaved).toHaveBeenCalledWith({ meal_id: 'm_1' })
      expect(vi.mocked(createSideDish).mock.calls[0][0]).toMatchObject({
        side_dish_name: 'Chicken',
        cooking_recipe: 'Grill the chicken (150 g).',
      })
      expect(createMeal).toHaveBeenCalledWith({
        meal_name: 'Chicken',
        meal_description: '',
        servings: 1,
        prep_time_minutes: 5,
        cook_time_minutes: 20,
        side_dish_ids: ['sd_1'],
      })
    })

    it('shows Saving… and switches the buttons off while saving', async () => {
      vi.mocked(createSideDish).mockReturnValue(new Promise(() => {}))
      renderModal()

      await saveChickenMeal()

      expect(
        await screen.findByRole('button', { name: 'Saving…' }),
      ).toBeDisabled()
      expect(screen.getByRole('button', { name: 'Cancel' })).toBeDisabled()
    })

    it('ignores Esc while saving', async () => {
      vi.mocked(createSideDish).mockReturnValue(new Promise(() => {}))
      const { onClose } = renderModal()
      await saveChickenMeal()
      await screen.findByRole('button', { name: 'Saving…' })

      pressEsc()

      expect(onClose).not.toHaveBeenCalled()
    })

    it('names the side dish that could not be saved and keeps the entries', async () => {
      vi.mocked(createSideDish).mockRejectedValue(new ApiError(400, undefined))
      renderModal()

      await saveChickenMeal()

      expect(await screen.findByRole('alert')).toHaveTextContent(
        'Could not save "Chicken".',
      )
      expect(screen.getByLabelText('Protein 1')).toHaveValue('ing_001')
      expect(screen.getByRole('button', { name: 'Save' })).toBeEnabled()
    })

    it('shows a failed meal save, and Save again reuses the side dish', async () => {
      vi.mocked(createMeal).mockRejectedValueOnce(new ApiError(409, {}))
      const { onSaved } = renderModal()
      await saveChickenMeal()
      await screen.findByRole('alert')

      fireEvent.click(screen.getByRole('button', { name: 'Save' }))

      await waitFor(() => expect(onSaved).toHaveBeenCalledTimes(1))
      expect(createSideDish).toHaveBeenCalledTimes(1)
    })
  })

  describe('cancelling', () => {
    it('deletes the side dishes of a failed save, then closes', async () => {
      vi.mocked(createMeal).mockRejectedValue(new ApiError(500, undefined))
      const { onClose } = renderModal()
      await saveChickenMeal()
      await screen.findByRole('alert')

      fireEvent.click(screen.getByRole('button', { name: 'Cancel' }))

      await waitFor(() => expect(onClose).toHaveBeenCalledTimes(1))
      expect(deleteSideDish).toHaveBeenCalledWith('sd_1')
      expect(readPendingIds(USER)).toEqual([])
    })

    it('does the same on Esc', async () => {
      vi.mocked(createMeal).mockRejectedValue(new ApiError(500, undefined))
      const { onClose } = renderModal()
      await saveChickenMeal()
      await screen.findByRole('alert')

      pressEsc()

      await waitFor(() => expect(onClose).toHaveBeenCalledTimes(1))
      expect(deleteSideDish).toHaveBeenCalledWith('sd_1')
    })

    it('deletes nothing when nothing was saved', async () => {
      const { onClose } = renderModal()
      await screen.findByLabelText('Servings')

      fireEvent.click(screen.getByRole('button', { name: 'Cancel' }))

      await waitFor(() => expect(onClose).toHaveBeenCalledTimes(1))
      expect(deleteSideDish).not.toHaveBeenCalled()
    })

    it('says so when a side dish could not be removed, and closes on the next Cancel', async () => {
      vi.mocked(createMeal).mockRejectedValue(new ApiError(500, undefined))
      vi.mocked(deleteSideDish).mockRejectedValue(new ApiError(500, undefined))
      const { onClose } = renderModal()
      await saveChickenMeal()
      await screen.findByRole('alert')

      fireEvent.click(screen.getByRole('button', { name: 'Cancel' }))

      expect(await screen.findByRole('alert')).toHaveTextContent(
        'could not be removed',
      )
      expect(onClose).not.toHaveBeenCalled()

      fireEvent.click(screen.getByRole('button', { name: 'Cancel' }))
      await waitFor(() => expect(onClose).toHaveBeenCalledTimes(1))
      expect(readPendingIds(USER)).toEqual(['sd_1'])
    })

    it('switches Save off while the side dishes are being deleted', async () => {
      vi.mocked(createMeal).mockRejectedValue(new ApiError(500, undefined))
      vi.mocked(deleteSideDish).mockReturnValue(new Promise(() => {}))
      const { onClose } = renderModal()
      await saveChickenMeal()
      await screen.findByRole('alert')

      fireEvent.click(screen.getByRole('button', { name: 'Cancel' }))

      expect(
        await screen.findByRole('button', { name: 'Cancelling…' }),
      ).toBeDisabled()
      expect(screen.getByRole('button', { name: 'Save' })).toBeDisabled()
      expect(onClose).not.toHaveBeenCalled()
    })
  })

  describe('leftovers from an earlier crash', () => {
    it('are deleted when the dialog opens', async () => {
      addPendingId(USER, 'sd_old', 0)

      renderModal()

      await waitFor(() => expect(deleteSideDish).toHaveBeenCalledWith('sd_old'))
      expect(getUserMeals).toHaveBeenCalledWith(USER)
      expect(readPendingIds(USER)).toEqual([])
    })

    it('are left alone when they joined a meal', async () => {
      addPendingId(USER, 'sd_old', 0)
      vi.mocked(getUserMeals).mockResolvedValue([
        { meal_id: 'm_9', side_dishes: [{ side_dish_id: 'sd_old' }] } as never,
      ])

      renderModal()

      await waitFor(() => expect(readPendingIds(USER)).toEqual([]))
      expect(deleteSideDish).not.toHaveBeenCalled()
    })
  })

  describe('error messages', () => {
    it('explains a side dish that is already in another meal (409)', async () => {
      vi.mocked(createMeal).mockRejectedValue(
        new ApiError(409, { side_dish_ids_in_other_meals: ['sd_1'] }),
      )
      renderModal()

      await saveChickenMeal()

      expect(await screen.findByRole('alert')).toHaveTextContent(
        'already belongs to another meal',
      )
    })

    it('shows the API validation messages (400)', async () => {
      vi.mocked(createMeal).mockRejectedValue(
        new ApiError(400, { errors: { servings: ['Too many.'] } }),
      )
      renderModal()

      await saveChickenMeal()

      expect(await screen.findByRole('alert')).toHaveTextContent(
        'Servings: Too many.',
      )
    })
  })
})
