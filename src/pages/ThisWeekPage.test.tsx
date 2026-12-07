import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { fireEvent, render, screen, waitFor } from '@testing-library/react'
import { MemoryRouter, Route, Routes } from 'react-router'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { getCurrentUser } from '../api/auth'
import { getIngredients } from '../api/ingredients'
import type { Ingredient } from '../api/ingredients'
import { createMeal, getUserMeals } from '../api/meals'
import type { MealPlan } from '../api/meals'
import { ApiError } from '../api/apiClient'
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

const savedMeal: MealPlan = {
  meal_id: 'm_1',
  user_id: 'usr_1',
  meal_name: 'Chicken',
  meal_description: 'Grilled.',
  prep_time_minutes: 5,
  cook_time_minutes: 20,
  servings: 1,
  nutrition_per_serving: {
    calories: 248,
    carbs_g: 0,
    protein_g: 46.5,
    fat_g: 5.4,
  },
  allergens: [],
  side_dishes: [
    {
      side_dish_id: 'sd_1',
      side_dish_name: 'Chicken',
      side_dish_description: '',
      cooking_recipe: 'Grill the chicken (150 g).',
      allergens: [],
      ingredients: [],
    },
  ],
}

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

const renderPage = (
  entry: string | { pathname: string; state: unknown } = '/',
) =>
  render(
    <QueryClientProvider
      client={
        new QueryClient({ defaultOptions: { queries: { retry: false } } })
      }
    >
      <MemoryRouter initialEntries={[entry]}>
        <Routes>
          <Route path="/" element={<ThisWeekPage />} />
          <Route path="/meals/:mealId" element={<p>Opened a meal</p>} />
        </Routes>
      </MemoryRouter>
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

  it('closes the dialog when cancelled', async () => {
    renderPage()
    await openForm()

    fireEvent.click(screen.getByRole('button', { name: 'Cancel' }))

    await waitFor(() =>
      expect(screen.queryByLabelText('Servings')).not.toBeInTheDocument(),
    )
  })

  it('closes the dialog and shows the new meal after saving', async () => {
    let saved = false
    vi.mocked(createMeal).mockImplementation(async () => {
      saved = true
      return savedMeal as never
    })
    vi.mocked(getUserMeals).mockImplementation(async () =>
      saved ? [savedMeal] : [],
    )
    renderPage()
    expect(
      await screen.findByText('No meals yet. Use + to build one.'),
    ).toBeInTheDocument()
    fireEvent.change(await openForm(), { target: { value: 'ing_001' } })

    fireEvent.click(screen.getByRole('button', { name: 'Save' }))

    expect(
      await screen.findByRole('button', { name: /Chicken/ }),
    ).toBeInTheDocument()
    expect(screen.queryByLabelText('Servings')).not.toBeInTheDocument()
    expect(screen.queryByText(/^Saved/)).not.toBeInTheDocument()
    expect(
      screen.queryByText('No meals yet. Use + to build one.'),
    ).not.toBeInTheDocument()
  })

  it('opens the dialog with a fresh form each time', async () => {
    renderPage()
    fireEvent.change(await openForm(), { target: { value: 'ing_001' } })
    fireEvent.click(screen.getByRole('button', { name: 'Save' }))
    await waitFor(() =>
      expect(screen.queryByLabelText('Servings')).not.toBeInTheDocument(),
    )

    expect(await openForm()).toHaveValue('')
  })
})

describe('ThisWeekPage meals', () => {
  const otherMeal: MealPlan = {
    ...savedMeal,
    meal_id: 'm_2',
    meal_name: 'Steak',
    side_dishes: [],
  }

  it('shows a loading message, then a tile for each meal', async () => {
    vi.mocked(getUserMeals).mockResolvedValue([savedMeal, otherMeal])
    renderPage()

    expect(screen.getByText('Loading meals…')).toBeInTheDocument()

    const tiles = await screen.findAllByRole('button', {
      name: /cal per serving/,
    })
    expect(tiles).toHaveLength(2)
    expect(tiles[0]).toHaveTextContent('Chicken')
    expect(tiles[1]).toHaveTextContent('Steak')
  })

  it('invites the user to build a meal when there are none', async () => {
    renderPage()

    expect(
      await screen.findByText('No meals yet. Use + to build one.'),
    ).toBeInTheDocument()
  })

  it('shows an error with a way to try again', async () => {
    vi.mocked(getUserMeals).mockRejectedValueOnce(new ApiError(500, undefined))
    vi.mocked(getUserMeals).mockResolvedValue([savedMeal])
    renderPage()

    expect(await screen.findByRole('alert')).toHaveTextContent(
      'The server had a problem. Please try again in a moment.',
    )

    fireEvent.click(screen.getByRole('button', { name: 'Try again' }))

    expect(
      await screen.findByRole('button', { name: /Chicken/ }),
    ).toBeInTheDocument()
  })

  it('opens the meal page when a tile is selected', async () => {
    vi.mocked(getUserMeals).mockResolvedValue([savedMeal, otherMeal])
    renderPage()

    fireEvent.click(await screen.findByRole('button', { name: /Steak/ }))

    expect(screen.getByText('Opened a meal')).toBeInTheDocument()
    expect(
      screen.queryByRole('heading', { level: 1, name: 'This Week' }),
    ).not.toBeInTheDocument()
  })

  it('puts focus on the tile of the meal the user came back from', async () => {
    vi.mocked(getUserMeals).mockResolvedValue([savedMeal, otherMeal])
    renderPage({ pathname: '/', state: { fromMealId: 'm_2' } })

    await screen.findAllByRole('button', { name: /cal per serving/ })

    expect(screen.getByRole('button', { name: /Steak/ })).toHaveFocus()
  })

  it('leaves focus alone when it was not reached from a meal', async () => {
    vi.mocked(getUserMeals).mockResolvedValue([savedMeal, otherMeal])
    renderPage()

    await screen.findAllByRole('button', { name: /cal per serving/ })

    expect(screen.getByRole('button', { name: /Steak/ })).not.toHaveFocus()
    expect(screen.getByRole('button', { name: /Chicken/ })).not.toHaveFocus()
  })

  it('ignores a meal it came back from that is not in the list', async () => {
    vi.mocked(getUserMeals).mockResolvedValue([savedMeal])
    renderPage({ pathname: '/', state: { fromMealId: 'm_gone' } })

    await screen.findByRole('button', { name: /Chicken/ })

    expect(screen.getByRole('button', { name: /Chicken/ })).not.toHaveFocus()
  })
})
