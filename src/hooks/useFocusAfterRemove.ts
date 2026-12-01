import { useEffect, useRef } from 'react'

export const useFocusAfterRemove = (rowCount: number) => {
  const containerRef = useRef<HTMLFieldSetElement>(null)
  const rowToFocus = useRef<number | null>(null)

  useEffect(() => {
    if (rowToFocus.current === null) return

    const dropdowns = containerRef.current?.querySelectorAll<HTMLSelectElement>(
      '[data-ingredient-select]',
    )
    const addButton =
      containerRef.current?.querySelector<HTMLButtonElement>('[data-add-row]')

    ;(dropdowns?.[rowToFocus.current] ?? addButton)?.focus()
    rowToFocus.current = null
  }, [rowCount])

  const focusNearestRowAfterRemoving = (removedIndex: number) => {
    const lastIndexAfterRemoval = rowCount - 2
    rowToFocus.current = Math.min(removedIndex, lastIndexAfterRemoval)
  }

  return { containerRef, focusNearestRowAfterRemoving }
}
