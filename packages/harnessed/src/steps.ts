// Adapted from @harnessed-ts/storybook's `withSteps`, which cannot be imported without
// Storybook itself.
import { findHostMeta, ScopedHarness } from '@harnessed-ts/core'

/** Runs one named step and returns what the work returns. Jig's `step` has this shape. */
export type StepRunner = <T>(label: string, work: () => T | Promise<T>) => Promise<T>

const SECRET = /pass|secret|token|credential/i
// Short names match whole words only, so `author` and `keyboard` stay visible.
const SECRET_WORD = /^(key|pin|otp|auth)$/i
const WORD_BREAK = /[^a-zA-Z0-9]+|(?<=[a-z0-9])(?=[A-Z])|(?<=[A-Z])(?=[A-Z][a-z])/
const REDACTED = '•••'
const MAX_ARG = 40

const AsyncFunction = (async () => {}).constructor

const proxies = new WeakMap<object, unknown>()

/**
 * The harness, with every public async method run as one step: the Interactions panel reads
 * `login.signIn("ada@…", "•••")`, where `login` is the test id of the harness host.
 *
 * Methods run on the real instance, so a harness that calls its own methods logs one step,
 * and `accessor` fields keep their private slots. Sync methods stay sync. A harness that a
 * method returns is wrapped too.
 *
 * shortcut: async is detected by `AsyncFunction`, so a plain method that returns a promise
 * logs no step. Upgrade if a harness needs that.
 */
export function withSteps<T extends ScopedHarness>(harness: T, step: StepRunner): T {
  const cached = proxies.get(harness)
  if (cached !== undefined) return cached as T
  const className = harnessName(harness)

  const wrap = (value: unknown): unknown => {
    if (value instanceof ScopedHarness) return withSteps(value, step)
    if (Array.isArray(value) && value.some(item => item instanceof ScopedHarness)) {
      return value.map(wrap)
    }
    return value
  }

  const proxy = new Proxy(harness, {
    get(target, prop) {
      const value: unknown = Reflect.get(target, prop, target)
      if (typeof value !== 'function') return wrap(value)
      const method = value as (...args: unknown[]) => unknown
      if (typeof prop !== 'string' || prop === 'constructor' || prop.startsWith('_')) {
        return method.bind(target)
      }
      if (method instanceof AsyncFunction) {
        return async (...args: unknown[]) =>
          wrap(
            await step(stepLabel(className, method, args, prop), () => method.apply(target, args)),
          )
      }
      return (...args: unknown[]) => wrap(method.apply(target, args))
    },
    // An accessor's setter writes a private slot that only the real instance has.
    set: (target, prop, value) => Reflect.set(target, prop, value, target),
  })
  proxies.set(harness, proxy)
  return proxy
}

/**
 * The name of a harness in a step label. A production build shortens class names, so the
 * label uses a name that stays: a static `displayName`, or the test id of the host.
 */
function harnessName(harness: ScopedHarness): string {
  const Class = harness.constructor as { displayName?: string; name: string }
  if (Class.displayName) return Class.displayName
  const host = findHostMeta(Class as never)?.host
  if (host?.type === 'testId' && typeof host.testId === 'string') return host.testId
  return Class.name || 'harness'
}

/**
 * `Harness.method(args…)`. Each argument is shortened. An argument whose parameter name, or
 * object key, looks like a secret shows as `•••`.
 */
export function stepLabel(
  className: string,
  method: (...args: never[]) => unknown,
  args: readonly unknown[],
  name: string = method.name,
): string {
  const params = parameterNames(method)
  const shown = args.map((arg, index) =>
    isSecret(params[index] ?? '') ? JSON.stringify(REDACTED) : formatArg(arg),
  )
  return `${className}.${name}(${shown.join(', ')})`
}

function isSecret(name: string): boolean {
  return SECRET.test(name) || name.split(WORD_BREAK).some(word => SECRET_WORD.test(word))
}

function formatArg(arg: unknown): string {
  if (typeof arg === 'function') return 'ƒ'
  if (arg instanceof ScopedHarness) return arg.constructor.name
  if (typeof arg === 'string') {
    return JSON.stringify(arg.length > MAX_ARG ? `${arg.slice(0, MAX_ARG)}…` : arg)
  }
  const json =
    JSON.stringify(arg, (key, value: unknown) => (isSecret(key) ? REDACTED : value)) ?? String(arg)
  return json.length > MAX_ARG ? `${json.slice(0, MAX_ARG)}…` : json
}

/** Plain parameter names from the source. None when they are destructured. */
function parameterNames(method: (...args: never[]) => unknown): string[] {
  const list = /\(([^)]*)\)/.exec(Function.prototype.toString.call(method))?.[1] ?? ''
  if (/[{[]/.test(list)) return []
  return list.split(',').map(param => param.replace(/[=:].*$/s, '').trim())
}
