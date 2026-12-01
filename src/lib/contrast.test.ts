import css from '../index.css?raw'
import { describe, expect, it } from 'vitest'

// axe cannot measure colour contrast in the test environment, so the colours
// the form depends on are checked here, from the theme in index.css.

const color = (name: string): [number, number, number] => {
  const hex = css.match(
    new RegExp(`--color-${name}:\\s*#([0-9a-f]{6})`, 'i'),
  )?.[1]
  if (!hex) throw new Error(`No colour named ${name} in index.css`)
  return [0, 2, 4].map((i) => parseInt(hex.slice(i, i + 2), 16)) as [
    number,
    number,
    number,
  ]
}

const WHITE: [number, number, number] = [255, 255, 255]

// The row cards use sand at 50% over white.
const sandHalf = (): [number, number, number] => {
  const sand = color('sand')
  return [0, 1, 2].map((i) => Math.round((sand[i] + WHITE[i]) / 2)) as [
    number,
    number,
    number,
  ]
}

const luminance = ([r, g, b]: [number, number, number]) => {
  const [lr, lg, lb] = [r, g, b].map((value) => {
    const channel = value / 255
    return channel <= 0.03928
      ? channel / 12.92
      : ((channel + 0.055) / 1.055) ** 2.4
  })
  return 0.2126 * lr + 0.7152 * lg + 0.0722 * lb
}

const contrast = (a: [number, number, number], b: [number, number, number]) => {
  const [lighter, darker] = [luminance(a), luminance(b)].sort((x, y) => y - x)
  return (lighter + 0.05) / (darker + 0.05)
}

describe('colour contrast in the form', () => {
  const backgrounds: [string, [number, number, number]][] = [
    ['white', WHITE],
    ['cream', color('cream')],
    ['the row cards', sandHalf()],
  ]

  it.each(backgrounds)(
    'taupe text (placeholder, optional, amounts) is readable on %s',
    (_name, background) => {
      expect(contrast(color('taupe'), background)).toBeGreaterThanOrEqual(4.5)
    },
  )

  it.each(backgrounds)(
    'taupe input borders can be seen on %s',
    (_name, background) => {
      expect(contrast(color('taupe'), background)).toBeGreaterThanOrEqual(3)
    },
  )

  it.each([...backgrounds, ['the Save button', color('apricot-5')]] as [
    string,
    [number, number, number],
  ][])('the deep-teal focus ring can be seen on %s', (_name, background) => {
    expect(contrast(color('deep-teal'), background)).toBeGreaterThanOrEqual(3)
  })

  it('the summary text is readable on mist', () => {
    expect(contrast(color('deep-teal'), color('mist'))).toBeGreaterThanOrEqual(
      4.5,
    )
    expect(contrast(color('espresso'), color('mist'))).toBeGreaterThanOrEqual(
      4.5,
    )
  })
})
