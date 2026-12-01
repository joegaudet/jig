import { existsSync, mkdtempSync, readFileSync, readdirSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'
import {
  componentName,
  isColor,
  kitchenSink,
  mapTokens,
  tokenName,
  writeDesignSystem,
  type DesignSystemModel,
  type TokenInput,
} from '../src/index'

const input = (
  variables: TokenInput['variables'],
  extra: Partial<TokenInput> = {},
): TokenInput => ({
  name: 'Acme',
  themes: ['light', 'dark'],
  variables,
  families: {},
  textStyles: [],
  ...extra,
})

describe('isColor', () => {
  it('takes hex and colour functions with plain numbers', () => {
    for (const value of [
      '#fff',
      '#ffff',
      '#0369a1',
      '#0369a1cc',
      'rgb(0 0 0)',
      'rgba(0, 0, 0, 0.5)',
    ]) {
      expect(isColor(value), value).toBe(true)
    }
    for (const value of [
      'hsl(200 50% 40%)',
      'oklch(0.145 0 0)',
      'oklch(1 0 0 / 10%)',
      'color(srgb 1 0 0)',
    ]) {
      expect(isColor(value), value).toBe(true)
    }
  })

  it('refuses named colours, var(), color-mix() and calc()', () => {
    for (const value of [
      'red',
      'transparent',
      'currentColor',
      'var(--x)',
      'color-mix(in oklab, red, blue)',
    ]) {
      expect(isColor(value), value).toBe(false)
    }
    expect(isColor('rgb(calc(1 + 1) 0 0)')).toBe(false)
    expect(isColor('#ggg')).toBe(false)
  })
})

describe('tokenName', () => {
  it('removes the leading dashes and replaces characters that are not permitted', () => {
    expect(tokenName('--primary')).toBe('primary')
    expect(tokenName('--space/4 big')).toBe('space-4-big')
    expect(tokenName('--_private')).toBe('private')
    expect(tokenName(`--${'a'.repeat(80)}`)).toHaveLength(64)
  })
})

describe('componentName', () => {
  it('makes a PascalCase identifier from the last segment', () => {
    expect(componentName('Joinery/Date picker')).toBe('DatePicker')
    expect(componentName('UI/button-group')).toBe('ButtonGroup')
    expect(componentName('Forms/3 columns')).toBe('C3Columns')
  })
})

describe('mapTokens', () => {
  it('puts colours in a list, with a value for each theme that is different', () => {
    const { tokens } = mapTokens(
      input([
        {
          name: '--background',
          declared: 'oklch(1 0 0)',
          values: { light: 'oklch(1 0 0)', dark: 'oklch(0.145 0 0)' },
        },
        {
          name: '--brand',
          declared: '#0369A1',
          values: { light: '#0369A1', dark: '#0369A1' },
          usage: 'The brand.',
        },
      ]),
    )
    expect(tokens.color.themes).toEqual([
      { id: 'light', name: 'Light' },
      { id: 'dark', name: 'Dark' },
    ])
    expect(tokens.color.tokens).toEqual([
      {
        name: 'background',
        value: { light: 'oklch(1 0 0)', dark: 'oklch(0.145 0 0)' },
        usage: expect.any(String),
      },
      { name: 'brand', value: '#0369a1', usage: 'The brand.' },
    ])
    for (const family of ['spacing', 'radius', 'shadow'] as const) {
      expect(Array.isArray(tokens[family].tokens)).toBe(true)
    }
  })

  it('makes an alias of a colour that is var() of another colour', () => {
    const { tokens } = mapTokens(
      input([
        {
          name: '--primary',
          declared: 'oklch(0.2 0 0)',
          values: { light: 'oklch(0.2 0 0)', dark: 'oklch(0.9 0 0)' },
        },
        {
          name: '--ring',
          declared: 'var(--primary)',
          values: { light: 'oklch(0.2 0 0)', dark: 'oklch(0.9 0 0)' },
        },
      ]),
    )
    expect(tokens.color.tokens.find(token => token.name === 'ring')?.value).toBe('{primary}')
  })

  it('drops values that are not valid, and lists them', () => {
    const { tokens, notExported } = mapTokens(
      input([
        {
          name: '--clear',
          declared: 'transparent',
          values: { light: 'transparent', dark: 'transparent' },
        },
        {
          name: '--mix',
          declared: 'color-mix(in oklab, red, blue)',
          values: { light: 'color-mix(in oklab, red, blue)' },
        },
        { name: '--edge', declared: '#000', values: { light: '#000', dark: 'red' } },
      ]),
    )
    expect(tokens.color.tokens).toEqual([
      { name: 'edge', value: '#000', usage: expect.any(String) },
    ])
    expect(notExported.join('\n')).toContain('--clear')
    expect(notExported.join('\n')).toContain('--mix')
    expect(notExported.join('\n')).toContain('--edge')
  })

  it('puts lengths in families by name, with the literal value of a calc()', () => {
    const { tokens, notExported } = mapTokens(
      input([
        { name: '--radius', declared: '0.625rem', values: { light: '0.625rem' } },
        {
          name: '--radius-sm',
          declared: 'calc(var(--radius) - 4px)',
          values: { light: 'calc(0.625rem - 4px)' },
          px: '6px',
        },
        { name: '--space-4', declared: '1rem', values: { light: '1rem' } },
        {
          name: '--shadow-sm',
          declared: '0 1px 2px #0000001a',
          values: { light: '0 1px 2px #0000001a' },
        },
        { name: '--z-top', declared: '50', values: { light: '50' } },
      ]),
    )
    expect(tokens.radius.tokens.map(token => [token.name, token.value])).toEqual([
      ['radius', '0.625rem'],
      ['radius-sm', '6px'],
    ])
    expect(tokens.spacing.tokens.map(token => token.value)).toEqual(['1rem'])
    expect(tokens.shadow.tokens.map(token => token.value)).toEqual(['0 1px 2px #0000001a'])
    expect(notExported.join('\n')).toContain('--z-top')
  })

  it('gives each token a name that no other family uses', () => {
    const { tokens } = mapTokens(
      input([
        { name: '--a b', declared: '#000', values: { light: '#000' } },
        { name: '--a/b', declared: '#111', values: { light: '#111' } },
      ]),
    )
    expect(tokens.color.tokens.map(token => token.name)).toEqual(['a-b', 'a-b-2'])
  })

  it('names the font families, and groups the text styles by family', () => {
    const { tokens, notExported } = mapTokens(
      input(
        [
          {
            name: '--font-display',
            declared: 'Inter, sans-serif',
            values: { light: 'Inter, sans-serif' },
          },
        ],
        {
          families: { sans: 'system-ui, sans-serif', mono: 'ui-monospace, Menlo', bad: 'x; y' },
          textStyles: [
            {
              name: 'body',
              family: 'sans',
              fontSize: '16px',
              lineHeight: '24px',
              fontWeight: '400',
            },
            {
              name: 'h1',
              family: 'sans',
              fontSize: '32px',
              lineHeight: 'normal',
              fontWeight: '700',
            },
            {
              name: 'code',
              family: 'mono',
              fontSize: '14px',
              lineHeight: '1.5',
              fontWeight: '400',
            },
          ],
        },
      ),
    )
    expect(tokens.type.families).toEqual({
      sans: 'system-ui, sans-serif',
      mono: 'ui-monospace, Menlo',
      display: 'Inter, sans-serif',
    })
    expect(tokens.type.groups).toEqual([
      {
        name: 'Text',
        family: 'sans',
        styles: [
          { name: 'body', fontSize: '16px', lineHeight: '24px', fontWeight: 400 },
          { name: 'h1', fontSize: '32px', fontWeight: 700 },
        ],
      },
      {
        name: 'Mono',
        family: 'mono',
        styles: [{ name: 'code', fontSize: '14px', lineHeight: '1.5', fontWeight: 400 }],
      },
    ])
    expect(notExported.join('\n')).toContain('bad')
  })

  it('leaves out a theme that changes nothing', () => {
    const { tokens } = mapTokens(
      input([{ name: '--background', declared: '#fff', values: { light: '#fff', dark: '#fff' } }]),
    )
    expect(tokens.color.themes).toEqual([{ id: 'light', name: 'Light' }])
    expect(tokens.color.tokens[0]?.value).toBe('#fff')
  })
})

const model = (): DesignSystemModel => {
  const { tokens, notExported } = mapTokens(
    input([
      { name: '--background', declared: '#fff', values: { light: '#fff', dark: '#000' } },
      { name: '--primary', declared: '#0369a1', values: { light: '#0369a1', dark: '#38bdf8' } },
      { name: '--radius', declared: '8px', values: { light: '8px' } },
    ]),
  )
  return {
    title: 'Acme UI',
    tokens,
    notExported: [...notExported, 'Story "UI/Broken" failed.'],
    css: '.btn { color: var(--primary); }',
    pageCss: ':root { --primary: #0369a1; } .btn { color: var(--primary); }',
    fonts: [],
    themes: [{ id: 'light' }, { id: 'dark', className: 'dark' }],
    storyCount: 3,
    components: [
      {
        name: 'Button',
        group: 'UI',
        path: 'UI/Button',
        summary: 'A button starts an action.',
        stories: [
          { name: 'UI/Button/Primary', html: '<button class="btn">Save</button>', height: 40 },
          {
            name: 'UI/Button/Disabled',
            html: '<button class="btn" disabled>Save</button>',
            height: 40,
          },
        ],
        controls: [
          {
            story: 'UI/Button/Primary',
            name: 'label',
            type: 'string',
            defaultValue: '"Save"',
            description: '',
          },
        ],
      },
      {
        name: 'Counter',
        group: 'UI',
        path: 'UI/Counter',
        stories: [{ name: 'UI/Counter', html: '<div class="counter">1 &lt; 2</div>', height: 80 }],
        controls: [],
      },
    ],
  }
}

describe('writeDesignSystem', () => {
  const out = mkdtempSync(join(tmpdir(), 'jig-ds-'))
  const files = writeDesignSystem(out, model(), new Date('2026-12-01T00:00:00Z'))
  const read = (path: string) => readFileSync(join(out, path), 'utf8')

  it('writes the files of the format, and no file that Claude makes', () => {
    expect(files).toEqual(
      expect.arrayContaining([
        'project/README.md',
        'project/tokens.json',
        'project/components/bundle.css',
        'project/components/Button/README.md',
        'project/components/Button/preview.html',
        'project/components/Counter/preview.html',
        'project/components/Cover/preview.html',
        'kitchen-sink.html',
      ]),
    )
    expect(files.at(-1)).toBe('project/design-system.json')
    const all = readdirSync(join(out, 'project'), { recursive: true }).map(String)
    for (const name of ['manifest.json', 'tokens.css', 'api', 'package.json', 'CLAUDE.md']) {
      expect(all).not.toContain(name)
    }
    expect(existsSync(join(out, 'project/components/Cover/README.md'))).toBe(false)
  })

  it('writes the index in its shape', () => {
    const index = JSON.parse(read('project/design-system.json'))
    expect(index).toMatchObject({
      v: 3,
      layout: 'files',
      createdOnFiles: { v: 1, at: '2026-12-01T00:00:00.000Z' },
      title: 'Acme UI',
      namespace: 'AcmeUI',
      libraries: [],
      sections: {},
      groups: [],
      assetGroups: {},
      blobs: {},
      docs: { readme: 'project/README.md', sections: [] },
      lastChange: { by: 'Claude', via: 'Jig', note: 'exported from 3 stories' },
    })
  })

  it('puts the marker on line 1 of each preview', () => {
    const [button] = read('project/components/Button/preview.html').split('\n')
    expect(button).toBe('<!-- @dsCard group="UI" height=176 subtitle="Primary, Disabled" -->')
    const [cover] = read('project/components/Cover/preview.html').split('\n')
    expect(cover).toBe('<!-- @dsCard height=288 -->')
    expect(read('project/components/Cover/preview.html')).toContain('var(--primary)')
  })

  it('writes a README for each component, with its summary first and its controls', () => {
    const readme = read('project/components/Button/README.md')
    expect(readme.split('\n').find(line => line && !line.startsWith('#'))).toBe(
      'A button starts an action.',
    )
    expect(readme).toContain('| `label` | `string` | `"Save"` |')
    expect(readme).toContain(
      'Static rendition of the Jig stories: UI/Button/Primary, UI/Button/Disabled',
    )
    expect(read('project/components/Counter/README.md')).toContain('Counter: 1 story.')
  })

  it('writes the brand book with the components and what was not exported', () => {
    const readme = read('project/README.md')
    expect(readme).toMatch(/^# Acme UI/)
    expect(readme).toContain('`primary`')
    expect(readme).toContain('**Button**')
    expect(readme).toContain('## Not exported')
    expect(readme).toContain('UI/Broken')
  })

  it('writes the tokens as JSON in the list shape', () => {
    const tokens = JSON.parse(read('project/tokens.json'))
    expect(tokens.name).toBe('Acme UI')
    expect(tokens.color.tokens[0]).toMatchObject({ name: 'background' })
  })
})

describe('kitchenSink', () => {
  const html = kitchenSink(model())

  it('is one page with the CSS inline, a table of contents and every story', () => {
    expect(html).toMatch(/^<!doctype html>/)
    expect(html).toContain(':root { --primary: #0369a1; }')
    expect(html).toContain('href="#ui-button"')
    expect(html).toContain('<button class="btn" disabled>Save</button>')
    expect(html).toContain('1 &lt; 2')
    expect(html).toContain('data-jig-ks-theme')
    expect(html).not.toMatch(/<link[^>]+stylesheet/)
  })
})
