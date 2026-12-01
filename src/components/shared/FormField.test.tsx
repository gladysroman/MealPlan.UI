import { render, screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import FormField from './FormField'

describe('FormField', () => {
  it('connects the label to the input', () => {
    render(
      <FormField label="Servings">{(props) => <input {...props} />}</FormField>,
    )

    expect(screen.getByLabelText('Servings')).toBeInTheDocument()
  })

  it('marks an optional field', () => {
    render(
      <FormField label="Description" optional>
        {(props) => <input {...props} />}
      </FormField>,
    )

    expect(screen.getByLabelText('Description (optional)')).toBeInTheDocument()
  })

  it('keeps a hidden label available to screen readers', () => {
    render(
      <FormField label="Protein" hideLabel>
        {(props) => <input {...props} />}
      </FormField>,
    )

    expect(screen.getByLabelText('Protein')).toBeInTheDocument()
    expect(screen.getByText('Protein')).toHaveClass('sr-only')
  })

  it('has no error message or invalid mark when there is no error', () => {
    render(
      <FormField label="Servings">{(props) => <input {...props} />}</FormField>,
    )

    expect(screen.queryByRole('alert')).not.toBeInTheDocument()
    expect(screen.getByLabelText('Servings')).not.toHaveAttribute(
      'aria-invalid',
    )
  })

  it('shows the error, marks the input invalid, and links the two', () => {
    render(
      <FormField label="Servings" error="Servings must be at least 1">
        {(props) => <input {...props} />}
      </FormField>,
    )

    const input = screen.getByLabelText('Servings')
    expect(screen.getByRole('alert')).toHaveTextContent(
      'Servings must be at least 1',
    )
    expect(input).toHaveAttribute('aria-invalid', 'true')
    expect(input).toHaveAccessibleDescription('Servings must be at least 1')
  })

  it('gives each field its own id', () => {
    render(
      <>
        <FormField label="First">{(props) => <input {...props} />}</FormField>
        <FormField label="Second">{(props) => <input {...props} />}</FormField>
      </>,
    )

    expect(screen.getByLabelText('First').id).not.toBe(
      screen.getByLabelText('Second').id,
    )
  })
})
