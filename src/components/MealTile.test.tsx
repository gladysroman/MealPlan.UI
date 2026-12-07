import { fireEvent, render, screen } from '@testing-library/react'
import { axe } from 'vitest-axe'
import { describe, expect, it, vi } from 'vitest'
import type { MealPlan } from '../api/meals'
import MealTile from './MealTile'

const meal: MealPlan = {
  meal_id: 'meal_1',
  user_id: 'usr_1',
  meal_name: 'Chicken & Broccoli',
  meal_description: '',
  prep_time_minutes: 10,
  cook_time_minutes: 25,
  servings: 2,
  nutrition_per_serving: {
    calories: 540,
    carbs_g: 30,
    protein_g: 45,
    fat_g: 20,
  },
  allergens: [],
  side_dishes: [],
}

describe('MealTile', () => {
  it('shows the name, prep and cook time, and calories per serving', () => {
    render(<MealTile meal={meal} onSelect={() => {}} />)

    const tile = screen.getByRole('button')
    expect(tile).toHaveTextContent('Chicken & Broccoli')
    expect(tile).toHaveTextContent('Prep 10 min · Cook 25 min')
    expect(tile).toHaveTextContent('540 cal per serving')
  })

  it('reports which meal was selected', () => {
    const onSelect = vi.fn()
    render(<MealTile meal={meal} onSelect={onSelect} />)

    fireEvent.click(screen.getByRole('button'))

    expect(onSelect).toHaveBeenCalledWith('meal_1')
  })

  it('has no accessibility violations', async () => {
    const { container } = render(<MealTile meal={meal} onSelect={() => {}} />)

    const results = await axe(container)

    expect(results.violations).toEqual([])
  })
})
