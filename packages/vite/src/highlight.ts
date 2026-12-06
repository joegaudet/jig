import { bundledLanguages, createCssVariablesTheme, createHighlighter } from 'shiki'
import type { BundledLanguage, Highlighter, ThemedToken } from 'shiki'

/**
 * Code as HTML: the text of `<code>`. Each token is in a `<span class="jig-code-<kind>">`, and
 * the shell and docs page styles give each kind its colour from `--jig-code-<kind>`.
 */
export type Highlight = (code: string, lang: string) => string

/**
 * Shiki's CSS variables theme. Each token gets a kind (`keyword`, `string`, `comment` and
 * others), not a colour. So the colours follow the light and dark themes of the shell, and the
 * HTML stays small: about half the size of the HTML of two colour themes.
 */
const THEME = createCssVariablesTheme({ name: 'jig', variablePrefix: '--jig-code-' })
const KIND = /^var\(--jig-code-token-([a-z-]+)\)$/
/** The kinds with no colour of their own: the text colour of the block shows them. */
const PLAIN_KINDS = new Set(['punctuation'])
/** Shiki's font style bits, and their classes. */
const FONT_STYLES: [number, string][] = [
  [1, 'jig-code-italic'],
  [2, 'jig-code-bold'],
  [4, 'jig-code-underline'],
]

let shiki: Promise<Highlighter> | undefined

const ENTITIES: Record<string, string> = { '&': '&amp;', '<': '&lt;', '>': '&gt;' }

/** Code as HTML text, with no highlight. */
export const plain = (code: string): string => code.replace(/[&<>]/g, c => ENTITIES[c]!)

const isBundled = (lang: string): lang is BundledLanguage => Object.hasOwn(bundledLanguages, lang)

function span(token: ThemedToken): string {
  const kind = KIND.exec(token.color ?? '')?.[1]
  const classes = [
    ...(kind && !PLAIN_KINDS.has(kind) ? [`jig-code-${kind}`] : []),
    ...FONT_STYLES.filter(([bit]) => (token.fontStyle ?? 0) & bit).map(([, name]) => name),
  ]
  const text = plain(token.content)
  return classes.length ? `<span class="${classes.join(' ')}">${text}</span>` : text
}

/**
 * The highlighter of the build, with the grammars of `langs`. A language is a Shiki name or
 * short name (`gts`, `ts`, `sh`, `md`). The first call starts Shiki, in Node only: no part of
 * it goes to the browser. Code in a language that is not loaded stays plain text.
 */
export async function highlighter(langs: Iterable<string>): Promise<Highlight> {
  const instance = await (shiki ??= createHighlighter({ themes: [THEME], langs: [] }))
  const loaded = new Set(instance.getLoadedLanguages())
  const missing = [...new Set(langs)].filter(isBundled).filter(lang => !loaded.has(lang))
  if (missing.length) await instance.loadLanguage(...missing)
  const known = new Set(instance.getLoadedLanguages())
  return (code, lang) => {
    if (!known.has(lang) || !isBundled(lang)) return plain(code)
    const { tokens } = instance.codeToTokens(code, { lang, theme: THEME.name! })
    return tokens.map(line => line.map(span).join('')).join('\n')
  }
}
