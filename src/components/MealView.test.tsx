import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { fireEvent, render, screen } from '@testing-library/react'
import { MemoryRouter, Route, Routes, useLocation } from 'react-router'
import { axe } from 'vitest-axe'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { ApiError } from '../api/apiClient'
import { getCurrentUser } from '../api/auth'
import type { CurrentUser } from '../api/auth'
import { getMeal } from '../api/meals'
import type { MealPlan } from '../api/meals'
import MealView from './MealView'

vi.mock('../api/auth')
vi.mock('../api/meals')

const user: CurrentUser = {
  user_id: 'usr_1',
  name: 'Jordan',
  email: 'jordan@email.com',
  pref_units: 'metric',
}

const meal: MealPlan = {
  meal_id: 'meal_1',
  user_id: 'usr_1',
  meal_name: 'Salmon & Rice',
  meal_description: 'A light dinner.',
  prep_time_minutes: 15,
  cook_time_minutes: 30,
  servings: 2,
  nutrition_per_serving: {
    calories: 610,
    carbs_g: 52,
    protein_g: 38.5,
    fat_g: 24,
  },
  allergens: [],
  side_dishes: [],
}

const ListScreen = () => {
  const { state } = useLocation()
  return <p>List screen, from {state?.fromMealId ?? 'nowhere'}</p>
}

const renderView = () =>
  render(
    <QueryClientProvider
      client={
        new QueryClient({ defaultOptions: { queries: { retry: false } } })
      }
    >
      <MemoryRouter initialEntries={['/meals/meal_1']}>
        <Routes>
          <Route path="/" element={<ListScreen />} />
          <Route path="/meals/:mealId" element={<MealView mealId="meal_1" />} />
        </Routes>
      </MemoryRouter>
    </QueryClientProvider>,
  )

beforeEach(() => {
  vi.resetAllMocks()
  vi.mocked(getCurrentUser).mockResolvedValue(user)
})

describe('MealView', () => {
  it('shows a loading message, then the meal', async () => {
    vi.mocked(getMeal).mockResolvedValue(meal)
    renderView()

    expect(screen.getByText('Loading meal…')).toBeInTheDocument()

    expect(
      await screen.findByRole('heading', { level: 2, name: 'Salmon & Rice' }),
    ).toBeInTheDocument()
    expect(getMeal).toHaveBeenCalledWith('meal_1', expect.anything())
  })

  it('says so when there is no such meal, and goes back to the list', async () => {
    vi.mocked(getMeal).mockResolvedValue(null)
    renderView()

    expect(await screen.findByText('Meal not found.')).toBeInTheDocument()

    fireEvent.click(screen.getByRole('button', { name: /back/i }))

    expect(screen.getByText('List screen, from nowhere')).toBeInTheDocument()
  })

  it('shows an error with a way to try again', async () => {
    vi.mocked(getMeal).mockRejectedValueOnce(new ApiError(500, undefined))
    vi.mocked(getMeal).mockResolvedValue(meal)
    renderView()

    expect(await screen.findByRole('alert')).toHaveTextContent(
      'The server had a problem. Please try again in a moment.',
    )

    fireEvent.click(screen.getByRole('button', { name: 'Try again' }))

    expect(
      await screen.findByRole('heading', { name: 'Salmon & Rice' }),
    ).toBeInTheDocument()
  })

  it('goes back to the list and says which meal it came from', async () => {
    vi.mocked(getMeal).mockResolvedValue(meal)
    renderView()

    fireEvent.click(await screen.findByRole('button', { name: /back/i }))

    expect(screen.getByText('List screen, from meal_1')).toBeInTheDocument()
  })

  it('has no Back button when nobody is signed in', async () => {
    vi.mocked(getCurrentUser).mockResolvedValue(null)
    vi.mocked(getMeal).mockResolvedValue(meal)
    renderView()
    await screen.findByRole('heading', { name: 'Salmon & Rice' })

    expect(screen.queryByRole('button', { name: /back/i })).toBeNull()
  })

  it('has no Back button on "Meal not found." when nobody is signed in', async () => {
    vi.mocked(getCurrentUser).mockResolvedValue(null)
    vi.mocked(getMeal).mockResolvedValue(null)
    renderView()
    await screen.findByText('Meal not found.')

    expect(screen.queryByRole('button', { name: /back/i })).toBeNull()
  })

  it('has no accessibility violations', async () => {
    vi.mocked(getMeal).mockResolvedValue(meal)
    const { container } = renderView()
    await screen.findByRole('heading', { name: 'Salmon & Rice' })

    const results = await axe(container)

    expect(results.violations).toEqual([])
  })
})
