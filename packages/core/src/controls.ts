/** The kinds of control a story can declare. */
export type ControlType = 'string' | 'number' | 'boolean' | 'select' | 'date'

interface BaseControl<T> {
  /** The label in the Controls panel. */
  label: string
  defaultValue: T
  /** A line of help below the control. */
  description?: string
}

export interface StringControl extends BaseControl<string> {
  type: 'string'
  /** Shows a text area. */
  multiline?: boolean
}

export interface NumberControl extends BaseControl<number> {
  type: 'number'
  min?: number
  max?: number
  step?: number
}

export interface BooleanControl extends BaseControl<boolean> {
  type: 'boolean'
}

export interface SelectControl<T extends string = string> extends BaseControl<T> {
  type: 'select'
  options: readonly T[]
}

/** The value is an ISO date, `YYYY-MM-DD`. */
export interface DateControl extends BaseControl<string> {
  type: 'date'
}

export type Control = StringControl | NumberControl | BooleanControl | SelectControl | DateControl

export type ControlDefinitions = Record<string, Control>

/**
 * The value type of one control. It comes from the control's `type`, not from its default, so
 * that `defaultValue: false` gives `boolean` and a callback can write `true` back.
 */
export type ValueOf<C extends Control> = C extends { type: 'select'; options: readonly (infer T)[] }
  ? T
  : C extends { type: 'number' }
    ? number
    : C extends { type: 'boolean' }
      ? boolean
      : string

/** The args of a story: one value for each control. */
export type ArgsOf<T extends ControlDefinitions> = { -readonly [K in keyof T]: ValueOf<T[K]> }

export type Args = Record<string, unknown>

/** The default value of every control. */
export function defaultArgs<T extends ControlDefinitions>(controls: T): ArgsOf<T> {
  return Object.fromEntries(
    Object.entries(controls).map(([name, control]) => [name, control.defaultValue]),
  ) as ArgsOf<T>
}

const ISO_DATE = /^\d{4}-\d{2}-\d{2}$/

/** `raw` as a value of the control's type. A value that does not fit becomes the default. */
export function normalizeArg(control: Control, raw: unknown): unknown {
  switch (control.type) {
    case 'string':
      return raw == null ? control.defaultValue : String(raw)
    case 'number': {
      const n = raw === '' || raw == null ? NaN : Number(raw)
      if (Number.isNaN(n)) return control.defaultValue
      return Math.min(control.max ?? Infinity, Math.max(control.min ?? -Infinity, n))
    }
    case 'boolean':
      return raw === 'false' ? false : Boolean(raw)
    case 'select':
      return control.options.includes(raw as string) ? raw : control.defaultValue
    case 'date':
      return ISO_DATE.test(String(raw)) ? raw : control.defaultValue
  }
}

/** The args that are not the default, as JSON for a URL. Empty when all are the default. */
export function encodeArgs(controls: ControlDefinitions, args: Args): string {
  const changed = Object.entries(controls).filter(
    ([name, control]) => name in args && args[name] !== control.defaultValue,
  )
  return changed.length
    ? JSON.stringify(Object.fromEntries(changed.map(([name]) => [name, args[name]])))
    : ''
}

/** Full args from {@link encodeArgs} output. Unknown names and bad input are ignored. */
export function decodeArgs(controls: ControlDefinitions, encoded: string | undefined | null): Args {
  let given: Args = {}
  try {
    const parsed: unknown = encoded ? JSON.parse(encoded) : {}
    if (parsed && typeof parsed === 'object') given = parsed as Args
  } catch {
    // A hand-edited URL: the defaults apply.
  }
  return Object.fromEntries(
    Object.entries(controls).map(([name, control]) => [
      name,
      name in given ? normalizeArg(control, given[name]) : control.defaultValue,
    ]),
  )
}
