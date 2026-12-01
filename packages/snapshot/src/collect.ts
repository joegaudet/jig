import { existsSync, readFileSync } from 'node:fs'
import { extname, join, resolve } from 'node:path'
import type { Page } from 'playwright'
import {
  componentName,
  identifier,
  mapTokens,
  tokenName,
  writeDesignSystem,
  type ComponentAction,
  type ComponentControl,
  type ComponentModel,
  type ComponentStory,
  type TextStyle,
  type TokenSource,
} from './design-system.js'
import { serve } from './server.js'

export interface DesignSystemOptions {
  /** The folder of a Jig static build: `dist-jig`. */
  dist: string
  /** Where to write `project/` and `kitchen-sink.html`. */
  out?: string
  /** The name of the design system. The default is the title of the Jig page. */
  title?: string
  viewport?: { width: number; height: number }
  /** Called for each story with what happened to it. */
  onStory?: (story: string, status: 'exported' | 'docs' | 'failed') => void
}

export interface DesignSystemReport {
  files: string[]
  components: number
  tokens: number
  exported: string[]
  failed: string[]
  notExported: string[]
}

const DONE =
  'html[data-jig-phase="ready"], html[data-jig-phase="played"], html[data-jig-phase="failed"]'

interface DocsSection {
  name: string
  prose: string
  controls: string[][]
  /** Each row of its actions table: the name and the description. */
  actions: string[][]
  /** The docs page lists actions. The docs pages of an older Jig do not. */
  actionsListed: boolean
}

/** What the canvas page shows: the story, or a docs page. Runs in the browser. */
function readStory(): {
  docs?: { prose: string; sections: DocsSection[] }
  html: string
  height: number
} {
  const root = document.querySelector<HTMLElement>('[data-jig-story]')
  if (!root) return { html: '', height: 0 }
  const text = (element: Element | null | undefined) =>
    (element?.textContent ?? '').replace(/\s+/g, ' ').trim()
  const docs = root.querySelector('[data-jig-docs]')
  if (docs) {
    return {
      html: '',
      height: 0,
      docs: {
        prose: text(docs.querySelector('[data-jig-docs-prose] p')),
        sections: [...docs.querySelectorAll('[data-jig-docs-story]')].map(section => ({
          name: section.getAttribute('data-jig-docs-story') ?? '',
          prose: text(section.querySelector('[data-jig-docs-story-prose] p')),
          // An older Jig has one table, the controls, without an attribute.
          controls: [
            ...section.querySelectorAll(':scope > table:not([data-jig-docs-actions]) tbody tr'),
          ].map(row => [...row.querySelectorAll('td')].map(cell => text(cell))),
          actions: [
            ...section.querySelectorAll(':scope > table[data-jig-docs-actions] tbody tr'),
          ].map(row => [...row.querySelectorAll('td')].map(cell => text(cell))),
          actionsListed: section.hasAttribute('data-jig-docs-actions-listed'),
        })),
      },
    }
  }
  // The form values are properties: copy them to attributes, so that the HTML shows them.
  for (const input of root.querySelectorAll('input')) {
    if (input.type === 'checkbox' || input.type === 'radio')
      input.toggleAttribute('checked', input.checked)
    else input.setAttribute('value', input.value)
  }
  for (const area of root.querySelectorAll('textarea')) area.textContent = area.value
  for (const option of root.querySelectorAll('option'))
    option.toggleAttribute('selected', option.selected)
  for (const image of root.querySelectorAll('img[src]'))
    image.setAttribute('src', (image as HTMLImageElement).src)
  // A `blob:` URL ends with the page.
  for (const element of root.querySelectorAll('[src^="blob:"], [href^="blob:"]')) {
    element.removeAttribute('src')
    element.removeAttribute('href')
  }
  for (const element of root.querySelectorAll('[id^="ember"]')) {
    if (/^ember\d+$/.test(element.id)) element.removeAttribute('id')
  }
  for (const element of root.querySelectorAll('[data-jig-highlight]'))
    element.removeAttribute('data-jig-highlight')
  const walker = document.createTreeWalker(root, NodeFilter.SHOW_COMMENT)
  const comments: Node[] = []
  while (walker.nextNode()) comments.push(walker.currentNode)
  for (const comment of comments) comment.parentNode?.removeChild(comment)
  return { html: root.innerHTML.trim(), height: Math.ceil(root.getBoundingClientRect().height) }
}

/** The custom properties on `:root`, with their declared text and where the CSS uses them. */
function readVariables(): { name: string; declared: string; usage?: string }[] {
  const ROOT = /^\s*(?::root|html|:host)\s*$/
  const declared = new Map<string, string>()
  const uses = new Map<string, Set<string>>()
  // A media rule (for example a dark scheme) does not replace the text of the plain rule.
  const walk = (rules: CSSRuleList, media: boolean) => {
    for (const rule of rules) {
      if (rule instanceof CSSStyleRule) {
        const isRoot = rule.selectorText.split(',').some(part => ROOT.test(part))
        for (const declaration of rule.style.cssText.split(';')) {
          const at = declaration.indexOf(':')
          if (at < 0) continue
          const property = declaration.slice(0, at).trim()
          const value = declaration
            .slice(at + 1)
            .replace(/!important/, '')
            .trim()
          if (isRoot && property.startsWith('--') && !(media && declared.has(property)))
            declared.set(property, value)
          for (const match of value.matchAll(/var\(\s*(--[\w-]+)/g)) {
            const set = uses.get(match[1]!) ?? new Set<string>()
            set.add(property)
            uses.set(match[1]!, set)
          }
        }
      }
      if ('cssRules' in rule)
        walk((rule as CSSGroupingRule).cssRules, media || rule instanceof CSSMediaRule)
    }
  }
  for (const sheet of document.styleSheets) {
    try {
      walk(sheet.cssRules, false)
    } catch {
      // A stylesheet from another origin: the browser does not give its rules.
    }
  }
  return [...declared].map(([name, value]) => {
    const properties = [...(uses.get(name) ?? [])]
    const plain = properties.filter(property => !property.startsWith('--'))
    const usage = plain.length
      ? `Used for ${plain.slice(0, 4).join(', ')}${plain.length > 4 ? ' and more' : ''}.`
      : properties.length
        ? `Used by the tokens ${properties
            .slice(0, 3)
            .map(p => p.replace(/^--/, ''))
            .join(', ')}.`
        : undefined
    return { name, declared: value, ...(usage ? { usage } : {}) }
  })
}

/** The computed values of the custom properties, and the px value of each calc(). */
function readValues(names: string[]): {
  values: Record<string, string>
  px: Record<string, string>
} {
  const style = getComputedStyle(document.documentElement)
  const values: Record<string, string> = {}
  const px: Record<string, string> = {}
  const probe = document.createElement('div')
  probe.style.position = 'absolute'
  document.body.append(probe)
  for (const name of names) {
    const value = style.getPropertyValue(name).trim()
    values[name] = value
    if (/calc\(|var\(/.test(value)) {
      probe.style.marginLeft = ''
      probe.style.marginLeft = value
      if (probe.style.marginLeft) px[name] = getComputedStyle(probe).marginLeft
    }
  }
  probe.remove()
  return { values, px }
}

/** The font of the body, the headings, small text and code. */
function readText(): { families: Record<string, string>; styles: TextStyle[] } {
  const box = document.createElement('div')
  box.style.cssText = 'position: absolute; left: -9999px; top: 0;'
  for (const tag of ['h1', 'h2', 'h3', 'small', 'code']) box.append(document.createElement(tag))
  for (const element of box.children) element.textContent = 'Text'
  document.body.append(box)
  const families: Record<string, string> = {}
  const keys = new Map<string, string>()
  const keyOf = (stack: string, wanted: string) => {
    if (!keys.has(stack)) {
      keys.set(stack, wanted)
      families[wanted] = stack
    }
    return keys.get(stack)!
  }
  const styles: TextStyle[] = []
  const read = (name: string, element: Element, family: string) => {
    const style = getComputedStyle(element)
    styles.push({
      name,
      family: keyOf(style.fontFamily, family),
      fontSize: style.fontSize,
      lineHeight: style.lineHeight,
      fontWeight: style.fontWeight,
    })
  }
  read('body', document.body, 'sans')
  for (const element of box.children) {
    const tag = element.tagName.toLowerCase()
    read(tag, element, tag === 'code' ? 'mono' : tag)
  }
  box.remove()
  return { families, styles }
}

/**
 * The CSS of the page as text, without Jig's own rules. `strip` names the custom properties to
 * leave out of the `:root` and theme rules: tokens.css declares them.
 */
function readCss(strip: string[]): { css: string; fonts: string[]; other: string[] } {
  const skip = new Set(strip)
  const THEME = /^\s*(?::root|html|:host)?(?:\.[\w-]+|\[[\w-]+(?:=[^\]]*)?\])*\s*$/
  const fonts: string[] = []
  const other: string[] = []
  const absolute = (css: string, base: string) =>
    css.replace(/url\((['"]?)([^'")]+)\1\)/g, (match, _quote: string, url: string) =>
      url.startsWith('data:') || url.startsWith('#') ? match : `url("${new URL(url, base).href}")`,
    )
  const serialize = (rule: CSSRule, base: string): string => {
    if (rule instanceof CSSStyleRule) {
      if (/\.jig-|\[data-jig/.test(rule.selectorText)) return ''
      if (skip.size && rule.selectorText.split(',').every(part => THEME.test(part))) {
        const kept = rule.style.cssText
          .split(';')
          .filter(declaration => !skip.has(declaration.slice(0, declaration.indexOf(':')).trim()))
          .join(';')
          .trim()
        return kept ? `${rule.selectorText} { ${kept} }` : ''
      }
      return absolute(rule.cssText, base)
    }
    if (rule instanceof CSSImportRule) {
      if (rule.href.includes('fonts.googleapis.com')) fonts.push(rule.href)
      else if (rule.styleSheet)
        return [...rule.styleSheet.cssRules]
          .map(child => serialize(child, rule.styleSheet!.href ?? base))
          .join('\n')
      return ''
    }
    if (rule instanceof CSSGroupingRule && !(rule instanceof CSSStyleRule)) {
      const head = rule.cssText.slice(0, rule.cssText.indexOf('{'))
      const body = [...rule.cssRules].map(child => serialize(child, base)).filter(Boolean)
      return body.length ? `${head}{\n${body.join('\n')}\n}` : ''
    }
    return absolute(rule.cssText, base)
  }
  const parts: string[] = []
  for (const sheet of document.styleSheets) {
    let rules: CSSRuleList
    try {
      rules = sheet.cssRules
    } catch {
      if (sheet.href?.includes('fonts.googleapis.com')) fonts.push(sheet.href)
      else if (sheet.href) other.push(sheet.href)
      continue
    }
    const base = sheet.href ?? location.href
    parts.push(...[...rules].map(rule => serialize(rule, base)).filter(Boolean))
  }
  return { css: parts.join('\n'), fonts: [...new Set(fonts)], other }
}

const MIME: Record<string, string> = {
  '.woff2': 'font/woff2',
  '.woff': 'font/woff',
  '.ttf': 'font/ttf',
  '.otf': 'font/otf',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.gif': 'image/gif',
  '.webp': 'image/webp',
}

/** Puts each file of the build that the text links to into the text as a `data:` URI. */
function inline(text: string, url: string, dist: string): string {
  const escaped = url.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
  return text.replace(new RegExp(`${escaped}[^"')\\s]*`, 'g'), link => {
    const path = join(dist, decodeURIComponent(new URL(link).pathname))
    const type = MIME[extname(path).toLowerCase()]
    if (!type || !existsSync(path)) return link
    return `data:${type};base64,${readFileSync(path).toString('base64')}`
  })
}

async function open(page: Page, url: string, story: string): Promise<void> {
  await page.goto(`${url}?jig-canvas&story=${encodeURIComponent(story)}`)
  await page.locator(DONE).waitFor({ state: 'attached', timeout: 15_000 })
}

/** Sets a theme on the canvas page, the way the toolbar does, with an optional class. */
async function applyTheme(
  page: Page,
  id: string,
  className: string | null,
  media: boolean,
  all: string[],
) {
  await page.emulateMedia({ colorScheme: media ? 'dark' : 'light' })
  await page.evaluate(
    ({ theme, name, themes }) => {
      const root = document.documentElement
      root.dataset['theme'] = theme
      root.style.colorScheme = theme === 'dark' ? 'dark' : 'light'
      root.classList.remove(...themes)
      if (name) root.classList.add(name)
    },
    { theme: id, name: className, themes: all },
  )
}

/** The story folder that a story belongs to as a component: `UI/Button/Primary` is `UI/Button`. */
export function componentPath(story: string): string {
  const parts = story.split('/')
  return parts.length >= 3 ? parts.slice(0, -1).join('/') : story
}

const firstSentence = (text: string) => /^.*?[.!?](?=\s|$)/.exec(text)?.[0] ?? text

/**
 * Exports a Jig static build as a design system in Claude's format: it opens each story's
 * canvas alone in Chromium, and takes its HTML, the page's CSS and its custom properties.
 */
export async function exportDesignSystem({
  dist,
  out = 'design-system',
  title,
  viewport = { width: 1024, height: 768 },
  onStory,
}: DesignSystemOptions): Promise<DesignSystemReport> {
  const root = resolve(dist)
  const { chromium } = await import('playwright')
  const { server, url } = await serve(root)
  const browser = await chromium.launch()
  try {
    const page = await browser.newPage({ viewport })
    await page.goto(url)
    await page.locator('[data-jig-shell]').waitFor()
    const names = await page
      .locator('[data-jig-story-link]')
      .evaluateAll(links => links.map(link => link.getAttribute('data-jig-story-link') ?? ''))
    const themeOptions = await page
      .locator('[data-jig-tool="theme"] option')
      .evaluateAll(options =>
        options.map(option => (option as HTMLOptionElement).value).filter(Boolean),
      )
    const name = title ?? ((await page.title()) || 'Design system')

    const stories: ComponentStory[] = []
    const failed: string[] = []
    const folderProse = new Map<string, string>()
    const sections = new Map<string, DocsSection>()
    for (const story of names) {
      await open(page, url, story)
      if ((await page.locator('html').getAttribute('data-jig-phase')) === 'failed') {
        failed.push(story)
        onStory?.(story, 'failed')
        continue
      }
      const result = await page.evaluate(readStory)
      if (result.docs) {
        if (story.endsWith('/Docs') && result.docs.prose)
          folderProse.set(story.slice(0, -5), result.docs.prose)
        for (const section of result.docs.sections) sections.set(section.name, section)
        onStory?.(story, 'docs')
        continue
      }
      stories.push({ name: story, html: inline(result.html, url, root), height: result.height })
      onStory?.(story, 'exported')
    }

    // The tokens and the CSS, from the canvas page of the first story.
    if (stories[0]) await open(page, url, stories[0].name)
    const declared = await page.evaluate(readVariables)
    const properties = declared.map(variable => variable.name)
    const themes = themeOptions.length ? themeOptions : ['light', 'dark']
    const [first = 'light', ...others] = themes
    await applyTheme(page, first, null, false, themes)
    const base = await page.evaluate(readValues, properties)
    const perTheme: Record<string, Record<string, string>> = { [first]: base.values }
    const switchable: { id: string; className?: string }[] = [{ id: first }]
    for (const theme of others) {
      const tries: [string | null, boolean][] = [
        [null, false],
        [theme, false],
        [theme, theme === 'dark'],
      ]
      for (const [className, media] of tries) {
        await applyTheme(page, theme, className, media, themes)
        const { values } = await page.evaluate(readValues, properties)
        await applyTheme(page, first, null, false, themes)
        if (properties.some(property => values[property] !== base.values[property])) {
          perTheme[theme] = values
          switchable.push({ id: theme, ...(className ? { className } : {}) })
          break
        }
      }
    }
    const text = await page.evaluate(readText)
    const variables: TokenSource[] = declared.map(variable => ({
      ...variable,
      values: Object.fromEntries(
        Object.entries(perTheme).map(([theme, values]) => [theme, values[variable.name] ?? '']),
      ),
      ...(base.px[variable.name] ? { px: base.px[variable.name] } : {}),
    }))
    const { tokens, notExported } = mapTokens({
      name,
      themes: switchable.map(theme => theme.id),
      variables,
      families: text.families,
      textStyles: text.styles,
    })
    const exportedNames = new Set(
      [tokens.color, tokens.spacing, tokens.radius, tokens.shadow].flatMap(family =>
        family.tokens.map(token => token.name),
      ),
    )
    const strip = properties.filter(
      property =>
        exportedNames.has(tokenName(property)) && tokenName(property) === property.slice(2),
    )
    const page1 = await page.evaluate(readCss, [])
    const bundle = await page.evaluate(readCss, strip)
    for (const href of page1.other)
      notExported.push(`The stylesheet ${href}: it is from another origin.`)

    const components = new Map<string, ComponentModel>()
    const used = new Set<string>(['Cover'])
    for (const story of stories) {
      const path = componentPath(story.name)
      let component = components.get(path)
      if (!component) {
        const parts = path.split('/')
        const group = parts.length >= 2 ? parts.at(-2)! : 'Components'
        let id = componentName(path)
        if (used.has(id)) id = identifier(group) + id
        for (let n = 2; used.has(id); n++) id = `${componentName(path)}${n}`
        used.add(id)
        component = { name: id, group, path, stories: [], controls: [], actions: [] }
        components.set(path, component)
      }
      component.stories.push(story)
    }
    for (const component of components.values()) {
      const prose =
        folderProse.get(component.path) ??
        component.stories.map(story => sections.get(story.name)?.prose).find(Boolean)
      if (prose) component.summary = firstSentence(prose)
      component.controls = component.stories.flatMap(story =>
        (sections.get(story.name)?.controls ?? []).map(
          ([control = '', type = '', defaultValue = '', description = '']): ComponentControl => {
            const options = type.includes(' | ') ? type.split(' | ') : undefined
            return {
              story: story.name,
              name: control,
              type: options ? 'select' : type,
              defaultValue,
              description,
              ...(options ? { options } : {}),
            }
          },
        ),
      )
      component.actions = component.stories.flatMap(story =>
        (sections.get(story.name)?.actions ?? []).map(
          ([action = '', description = '']): ComponentAction => ({
            story: story.name,
            name: action,
            description,
          }),
        ),
      )
    }

    for (const story of failed) notExported.push(`The story "${story}": it failed in the canvas.`)
    const unlisted = stories.filter(story => !sections.get(story.name)?.actionsListed)
    if (unlisted.length === stories.length && stories.length)
      notExported.push(
        'The actions of the stories: the docs pages of this build do not list them. ' +
          'Build the stories again with a newer Jig to export them.',
      )
    else
      for (const story of unlisted)
        notExported.push(`The actions of the story "${story.name}": it has no docs page.`)
    const files = writeDesignSystem(out, {
      title: name,
      tokens,
      notExported,
      css: inline(bundle.css, url, root),
      pageCss: inline(page1.css, url, root),
      fonts: page1.fonts,
      themes: switchable,
      storyCount: stories.length,
      components: [...components.values()],
    })
    return {
      files,
      components: components.size,
      tokens: exportedNames.size,
      exported: stories.map(story => story.name),
      failed,
      notExported,
    }
  } finally {
    await browser.close()
    server.close()
  }
}
