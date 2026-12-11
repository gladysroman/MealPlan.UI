import { fireEvent, render, screen } from '@testing-library/react'
import { axe } from 'vitest-axe'
import { describe, expect, it, vi } from 'vitest'
import type { MealPlan } from '../api/meals'
import MealDetail from './MealDetail'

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
  allergens: ['Fish'],
  side_dishes: [
    {
      side_dish_id: 'sd_1',
      side_dish_name: 'Salmon',
      side_dish_description: '',
      cooking_recipe: 'Pan-sear 300 g of salmon.',
      allergens: ['Fish'],
      ingredients: [
        {
          ingredient_id: 'ing_1',
          ingredient_name: 'Salmon',
          allergens: ['Fish'],
          amount: 300,
          unit: 'g',
          calories: 600,
          carbs_g: 0,
          protein_g: 60,
          fat_g: 36,
        },
      ],
    },
  ],
}

describe('MealDetail', () => {
  it('shows the meal, its nutrition and allergens, and each side dish', () => {
    render(<MealDetail meal={meal} onBack={() => {}} />)

    expect(
      screen.getByRole('heading', { level: 2, name: 'Salmon & Rice' }),
    ).toBeInTheDocument()
    expect(screen.getByText('A light dinner.')).toBeInTheDocument()
    expect(screen.getByText('Prep 15 min')).toBeInTheDocument()
    expect(screen.getByText('Cook 30 min')).toBeInTheDocument()
    expect(screen.getByText('2 servings')).toBeInTheDocument()
    expect(screen.getByText('610 cal')).toBeInTheDocument()
    expect(screen.getByText('Protein 38.5 g')).toBeInTheDocument()
    expect(screen.getByText('Fish', { selector: 'li' })).toBeInTheDocument()
    expect(
      screen.getByRole('heading', { level: 4, name: 'Salmon' }),
    ).toBeInTheDocument()
    expect(screen.getByText('Salmon 300 g')).toBeInTheDocument()
    expect(screen.getByText('Pan-sear 300 g of salmon.')).toBeInTheDocument()
  })

  it('says "1 serving" for a single serving', () => {
    render(<MealDetail meal={{ ...meal, servings: 1 }} onBack={() => {}} />)

    expect(screen.getByText('1 serving')).toBeInTheDocument()
  })

  it('leaves out the description, allergens, and side dishes when empty', () => {
    render(
      <MealDetail
        meal={{
          ...meal,
          meal_description: '',
          allergens: [],
          side_dishes: [],
        }}
        onBack={() => {}}
      />,
    )

    expect(screen.queryByText('A light dinner.')).not.toBeInTheDocument()
    expect(
      screen.queryByRole('heading', { name: 'Allergens' }),
    ).not.toBeInTheDocument()
    expect(
      screen.queryByRole('heading', { name: 'Ingredients and recipe' }),
    ).not.toBeInTheDocument()
  })

  it('moves focus to the meal name when it opens', () => {
    render(<MealDetail meal={meal} onBack={() => {}} />)

    expect(screen.getByRole('heading', { name: 'Salmon & Rice' })).toHaveFocus()
  })

  it('goes back when Back is pressed', () => {
    const onBack = vi.fn()
    render(<MealDetail meal={meal} onBack={onBack} />)

    fireEvent.click(screen.getByRole('button', { name: /back/i }))

    expect(onBack).toHaveBeenCalledTimes(1)
  })

  it('has no accessibility violations', async () => {
    const { container } = render(<MealDetail meal={meal} onBack={() => {}} />)

    const results = await axe(container)

    expect(results.violations).toEqual([])
  })
})
