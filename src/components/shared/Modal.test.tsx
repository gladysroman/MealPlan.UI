import { act, render, screen } from '@testing-library/react'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import Modal from './Modal'

// Not every jsdom version implements <dialog>, so stand in for the two methods
// that open and close it.
beforeEach(() => {
  HTMLDialogElement.prototype.showModal = vi.fn(function (
    this: HTMLDialogElement,
  ) {
    this.setAttribute('open', '')
  })
  HTMLDialogElement.prototype.close = vi.fn(function (this: HTMLDialogElement) {
    this.removeAttribute('open')
    this.dispatchEvent(new Event('close'))
  })
})

describe('Modal', () => {
  it('opens as a modal dialog named by its title', () => {
    render(
      <Modal open onClose={() => {}} labelledBy="title">
        <h1 id="title">Build Your Meal</h1>
      </Modal>,
    )

    expect(HTMLDialogElement.prototype.showModal).toHaveBeenCalledTimes(1)
    expect(
      screen.getByRole('dialog', { name: 'Build Your Meal' }),
    ).toBeInTheDocument()
  })

  it('does not show its content while closed', () => {
    render(
      <Modal open={false} onClose={() => {}} labelledBy="title">
        <h1 id="title">Build Your Meal</h1>
      </Modal>,
    )

    expect(HTMLDialogElement.prototype.showModal).not.toHaveBeenCalled()
    expect(screen.queryByText('Build Your Meal')).not.toBeInTheDocument()
  })

  it('closes the dialog when open becomes false, without calling onClose', () => {
    const onClose = vi.fn()
    const { rerender } = render(
      <Modal open onClose={onClose} labelledBy="title">
        <h1 id="title">Build Your Meal</h1>
      </Modal>,
    )

    rerender(
      <Modal open={false} onClose={onClose} labelledBy="title">
        <h1 id="title">Build Your Meal</h1>
      </Modal>,
    )

    expect(HTMLDialogElement.prototype.close).toHaveBeenCalledTimes(1)
    expect(onClose).not.toHaveBeenCalled()
  })

  it('asks to close on Esc, and stays open until told to close', () => {
    const onClose = vi.fn()
    render(
      <Modal open onClose={onClose} labelledBy="title">
        <h1 id="title">Build Your Meal</h1>
      </Modal>,
    )
    const escape = new Event('cancel', { cancelable: true })

    act(() => {
      screen.getByRole('dialog').dispatchEvent(escape)
    })

    expect(onClose).toHaveBeenCalledTimes(1)
    // The browser would close the dialog itself unless this is prevented.
    expect(escape.defaultPrevented).toBe(true)
    expect(HTMLDialogElement.prototype.close).not.toHaveBeenCalled()
  })

  it('puts focus back on the button that opened it', () => {
    const Example = ({ open }: { open: boolean }) => (
      <>
        <button type="button">Open</button>
        <Modal open={open} onClose={() => {}} labelledBy="title">
          <h1 id="title">Build Your Meal</h1>
        </Modal>
      </>
    )
    const { rerender } = render(<Example open={false} />)
    const opener = screen.getByRole('button', { name: 'Open' })
    opener.focus()

    rerender(<Example open />)
    ;(document.activeElement as HTMLElement).blur()
    rerender(<Example open={false} />)

    expect(opener).toHaveFocus()
  })

  it('shows again, and asks to close, when the browser closes it by itself', () => {
    const onClose = vi.fn()
    render(
      <Modal open onClose={onClose} labelledBy="title">
        <h1 id="title">Build Your Meal</h1>
      </Modal>,
    )
    const dialog = screen.getByRole('dialog')

    // Chrome closes the dialog on a second Esc even after the first was refused.
    act(() => {
      dialog.removeAttribute('open')
      dialog.dispatchEvent(new Event('close'))
    })

    expect(HTMLDialogElement.prototype.showModal).toHaveBeenCalledTimes(2)
    expect(dialog).toHaveAttribute('open')
    expect(onClose).toHaveBeenCalledTimes(1)
  })
})
