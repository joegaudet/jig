import { describe, expect, expectTypeOf, it } from 'vitest'
import { decodeArgs, defaultArgs, encodeArgs, normalizeArg } from '../src/index'
import type { ControlDefinitions } from '../src/index'

const controls = {
  label: { type: 'string', label: 'Label', defaultValue: 'Save' },
  count: { type: 'number', label: 'Count', defaultValue: 2, min: 0, max: 10 },
  disabled: { type: 'boolean', label: 'Disabled', defaultValue: false },
  size: { type: 'select', label: 'Size', defaultValue: 'md', options: ['sm', 'md', 'lg'] },
  due: { type: 'date', label: 'Due', defaultValue: '2026-01-01' },
} satisfies ControlDefinitions

describe('controls', () => {
  it('reads the default value of every control', () => {
    expect(defaultArgs(controls)).toEqual({
      label: 'Save',
      count: 2,
      disabled: false,
      size: 'md',
      due: '2026-01-01',
    })
  })

  it('normalizes a raw value to the control type', () => {
    expect(normalizeArg(controls.count, '7')).toBe(7)
    expect(normalizeArg(controls.count, '70')).toBe(10)
    expect(normalizeArg(controls.count, 'abc')).toBe(2)
    expect(normalizeArg(controls.disabled, 'true')).toBe(true)
    expect(normalizeArg(controls.disabled, 0)).toBe(false)
    expect(normalizeArg(controls.size, 'lg')).toBe('lg')
    expect(normalizeArg(controls.size, 'huge')).toBe('md')
    expect(normalizeArg(controls.label, 12)).toBe('12')
    expect(normalizeArg(controls.due, 'not a date')).toBe('2026-01-01')
  })

  it('encodes only the values that are not the default', () => {
    expect(encodeArgs(controls, defaultArgs(controls))).toBe('')
    const encoded = encodeArgs(controls, { ...defaultArgs(controls), label: 'Go', count: 3 })
    expect(JSON.parse(encoded)).toEqual({ label: 'Go', count: 3 })
  })

  it('decodes to full args and ignores unknown or bad input', () => {
    expect(decodeArgs(controls, '{"label":"Go","nope":1,"size":"huge"}')).toEqual({
      ...defaultArgs(controls),
      label: 'Go',
    })
    expect(decodeArgs(controls, 'not json')).toEqual(defaultArgs(controls))
    expect(decodeArgs(controls, undefined)).toEqual(defaultArgs(controls))
  })
})

describe('ArgsOf', () => {
  it('widens each default to its control type, and keeps a select to its options', () => {
    const controls = {
      open: { type: 'boolean', label: 'Open', defaultValue: false },
      count: { type: 'number', label: 'Count', defaultValue: 2 },
      label: { type: 'string', label: 'Label', defaultValue: 'Save' },
      day: { type: 'date', label: 'Day', defaultValue: '2026-01-01' },
      size: { type: 'select', label: 'Size', defaultValue: 'sm', options: ['sm', 'lg'] },
    } as const
    const args = defaultArgs(controls)
    expect(args).toEqual({ open: false, count: 2, label: 'Save', day: '2026-01-01', size: 'sm' })
    expectTypeOf(args).toEqualTypeOf<{
      open: boolean
      count: number
      label: string
      day: string
      size: 'sm' | 'lg'
    }>()
  })
})
