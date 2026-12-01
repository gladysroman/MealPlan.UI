import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { fireEvent, render, screen } from '@testing-library/react'
import { axe } from 'vitest-axe'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { getIngredients } from '../api/ingredients'
import type { Ingredient } from '../api/ingredients'
import BuildMealForm from './BuildMealForm'
import BuildMealModal from './BuildMealModal'

vi.mock('../api/ingredients')
vi.mock('../api/meals')
vi.mock('../api/sideDishes')

const ingredient = (overrides: Partial<Ingredient>): Ingredient => ({
  ingredient_id: 'ing_x',
  name: 'Thing',
  category: 'protein',
  allergens: [],
  default_serving_g: 100,
  prep_minutes: 1,
  cook_minutes: 1,
  cooking_step: 'Cook the thing ({amount}).',
  nutrition_per_100g: { calories: 100, carbs_g: 10, protein_g: 10, fat_g: 10 },
  created_date: '2026-11-29',
  updated_date: '2026-11-29',
  ...overrides,
})

const ingredients = [
  ingredient({ ingredient_id: 'ing_001', name: 'Chicken' }),
  ingredient({ ingredient_id: 'ing_021', name: 'Steak' }),
  ingredient({
    ingredient_id: 'ing_008',
    name: 'Broccoli',
    category: 'vegetable',
  }),
  ingredient({
    ingredient_id: 'ing_014',
    name: 'Brown Rice',
    category: 'grain',
  }),
  ingredient({
    ingredient_id: 'ing_024',
    name: 'BBQ Sauce',
    category: 'sauce',
  }),
]

beforeEach(() => {
  vi.resetAllMocks()
  HTMLDialogElement.prototype.showModal = vi.fn(function (
    this: HTMLDialogElement,
  ) {
    this.setAttribute('open', '')
  })
  HTMLDialogElement.prototype.close = vi.fn(function (this: HTMLDialogElement) {
    this.removeAttribute('open')
  })
})

// The names of the rules that failed, with what they found.
const violationsIn = async (container: HTMLElement) => {
  const results = await axe(container)
  return results.violations.map((violation) => ({
    rule: violation.id,
    impact: violation.impact,
    help: violation.help,
    nodes: violation.nodes.map((node) => node.html.slice(0, 140)),
  }))
}

const renderForm = (props: { isSaving?: boolean; error?: string } = {}) =>
  render(
    <BuildMealForm
      ingredients={ingredients}
      titleId="title"
      onSubmit={() => {}}
      onCancel={() => {}}
      isSaving={props.isSaving ?? false}
      error={props.error}
    />,
  )

const choose = (label: string, value: string) =>
  fireEvent.change(screen.getByLabelText(label), { target: { value } })

describe('axe audit: the check itself', () => {
  it('does catch a missing label, so a pass means something', async () => {
    const { container } = render(<input type="text" />)

    const found = await violationsIn(container)

    expect(found.map((item) => item.rule)).toContain('label')
  })
})

describe('axe audit: Build Your Meal form', () => {
  it('empty form', async () => {
    const { container } = renderForm()
    expect(await violationsIn(container)).toEqual([])
  })

  it('filled in, with a sauce and an extra row', async () => {
    const { container } = renderForm()
    choose('Protein 1', 'ing_001')
    choose('Sauce for Protein 1', 'ing_024')
    choose('Fruits & Vegetables 1', 'ing_008')
    choose('Grain 1', 'ing_014')
    fireEvent.click(
      screen.getByRole('button', { name: '+ Add another protein' }),
    )

    expect(await violationsIn(container)).toEqual([])
  })

  it('after Save with problems', async () => {
    const { container } = renderForm()
    fireEvent.change(screen.getByLabelText('Servings'), {
      target: { value: '0' },
    })
    fireEvent.click(screen.getByRole('button', { name: 'Save' }))
    await screen.findByText('Add at least one side dish')

    expect(await violationsIn(container)).toEqual([])
  })

  it('with a duplicate-ingredient problem on a row', async () => {
    const { container } = renderForm()
    choose('Protein 1', 'ing_001')
    fireEvent.click(
      screen.getByRole('button', { name: '+ Add another protein' }),
    )
    // The second row cannot pick Chicken from the list, so force the value.
    fireEvent.change(screen.getByLabelText('Protein 2'), {
      target: { value: 'ing_001' },
    })
    fireEvent.click(screen.getByRole('button', { name: 'Save' }))
    await screen.findByText('This ingredient is already in the meal')

    expect(await violationsIn(container)).toEqual([])
  })

  it('saving, and with a failed-save message', async () => {
    const saving = renderForm({ isSaving: true })
    expect(await violationsIn(saving.container)).toEqual([])
    saving.unmount()

    const failed = renderForm({ error: 'Could not save "Chicken". Try again.' })
    expect(await violationsIn(failed.container)).toEqual([])
  })
})

describe('axe audit: Build Your Meal dialog', () => {
  const renderModal = () =>
    render(
      <QueryClientProvider
        client={
          new QueryClient({ defaultOptions: { queries: { retry: false } } })
        }
      >
        <BuildMealModal
          open
          onClose={() => {}}
          userId="usr_1"
          onSaved={() => {}}
        />
      </QueryClientProvider>,
    )

  it('while the ingredients load', async () => {
    vi.mocked(getIngredients).mockReturnValue(new Promise(() => {}))
    const { container } = renderModal()
    await screen.findByText('Loading ingredients…')

    expect(await violationsIn(container)).toEqual([])
  })

  it('when the ingredients fail to load', async () => {
    vi.mocked(getIngredients).mockRejectedValue(new Error('down'))
    const { container } = renderModal()
    await screen.findByRole('alert')

    expect(await violationsIn(container)).toEqual([])
  })

  it('with the form showing', async () => {
    vi.mocked(getIngredients).mockResolvedValue(ingredients)
    const { container } = renderModal()
    await screen.findByLabelText('Servings')

    expect(await violationsIn(container)).toEqual([])
  })
})
