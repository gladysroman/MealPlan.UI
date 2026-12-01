import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { fireEvent, render, screen, waitFor } from '@testing-library/react'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { getCurrentUser } from '../api/auth'
import { getIngredients } from '../api/ingredients'
import type { Ingredient } from '../api/ingredients'
import { createMeal, getUserMeals } from '../api/meals'
import { createSideDish } from '../api/sideDishes'
import ThisWeekPage from './ThisWeekPage'

vi.mock('../api/auth')
vi.mock('../api/ingredients')
vi.mock('../api/meals')
vi.mock('../api/sideDishes')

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
  vi.mocked(getCurrentUser).mockResolvedValue({
    user_id: 'usr_1',
    name: 'Jordan',
    email: 'jordan@email.com',
    pref_units: 'metric',
  })
  vi.mocked(getIngredients).mockResolvedValue([chicken])
  vi.mocked(getUserMeals).mockResolvedValue([])
  vi.mocked(createSideDish).mockResolvedValue({ side_dish_id: 'sd_1' } as never)
  vi.mocked(createMeal).mockResolvedValue({
    meal_id: 'm_1',
    meal_name: 'Chicken',
  } as never)
})

const renderPage = () =>
  render(
    <QueryClientProvider
      client={
        new QueryClient({ defaultOptions: { queries: { retry: false } } })
      }
    >
      <ThisWeekPage />
    </QueryClientProvider>,
  )

const openForm = async () => {
  fireEvent.click(screen.getByRole('button', { name: 'Build a meal' }))
  return screen.findByLabelText('Protein 1')
}

describe('ThisWeekPage', () => {
  it('has the heading and a + button', () => {
    renderPage()

    expect(
      screen.getByRole('heading', { level: 1, name: 'This Week' }),
    ).toBeInTheDocument()
    expect(
      screen.getByRole('button', { name: 'Build a meal' }),
    ).toHaveTextContent('+')
  })

  it('opens the Build Your Meal dialog from the + button', async () => {
    renderPage()

    await openForm()

    expect(
      screen.getByRole('dialog', { name: 'Build Your Meal' }),
    ).toBeInTheDocument()
  })

  it('closes the dialog without a message when cancelled', async () => {
    renderPage()
    await openForm()

    fireEvent.click(screen.getByRole('button', { name: 'Cancel' }))

    await waitFor(() =>
      expect(screen.queryByLabelText('Servings')).not.toBeInTheDocument(),
    )
    expect(screen.queryByRole('status')).not.toBeInTheDocument()
  })

  it('closes the dialog and confirms with the meal name after saving', async () => {
    renderPage()
    fireEvent.change(await openForm(), { target: { value: 'ing_001' } })

    fireEvent.click(screen.getByRole('button', { name: 'Save' }))

    expect(await screen.findByRole('status')).toHaveTextContent(
      'Saved “Chicken”.',
    )
    expect(screen.queryByLabelText('Servings')).not.toBeInTheDocument()
  })

  it('removes the confirmation when the dialog opens again, with a fresh form', async () => {
    renderPage()
    fireEvent.change(await openForm(), { target: { value: 'ing_001' } })
    fireEvent.click(screen.getByRole('button', { name: 'Save' }))
    await screen.findByRole('status')

    const protein = await openForm()

    expect(screen.queryByRole('status')).not.toBeInTheDocument()
    expect(protein).toHaveValue('')
  })
})
