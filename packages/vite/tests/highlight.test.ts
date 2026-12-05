import { describe, expect, it } from 'vitest'
import { highlighter, plain } from '../src/highlight'

/** The text of highlighted HTML: the spans go, and the entities become characters again. */
const text = (html: string) =>
  html
    .replace(/<\/?span[^>]*>/g, '')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&amp;/g, '&')

const story = [
  "import DemoButton from 'test-app/components/demo-button'",
  '',
  '// A button.',
  "export const story = { name: 'UI/Button' }",
  '',
  'export const template = <template>',
  '  <DemoButton @size={{story.props.size}}>Save &amp; close</DemoButton>',
  '</template>',
  '',
].join('\n')

describe('code highlight', () => {
  it('puts each token in a span with the class of its kind, and keeps the text', async () => {
    const highlight = await highlighter(['gts'])
    const html = highlight(story, 'gts')
    expect(html).toContain('<span class="jig-code-keyword">import</span>')
    expect(html).toContain('<span class="jig-code-comment">// A button.</span>')
    expect(html).toMatch(/<span class="jig-code-string-expression">'UI\/Button'<\/span>/)
    expect(html).toMatch(/<span class="jig-code-[a-z-]+">DemoButton<\/span>/)
    expect(text(html)).toBe(story)
  })

  it('escapes the code, so that the HTML shows it as text', async () => {
    const html = (await highlighter(['gts']))(story, 'gts')
    expect(html).not.toMatch(/<(?!\/?span)/)
    expect(html).toContain('&lt;')
    expect(html).toContain('&amp;amp;')
  })

  it('knows the languages by their short names', async () => {
    const samples: Record<string, string> = {
      ts: 'const a: number = 1',
      js: 'const a = 1',
      gjs: 'const a = <template>{{b}}</template>',
      hbs: '{{#if a}}"b"{{/if}}',
      sh: 'pnpm add -D @jig-ts/vite # a comment',
      yml: 'a: 1',
      md: '# A title',
      json: '{ "a": 1 }',
      css: 'a { color: red }',
      diff: '+ a\n- b',
    }
    const highlight = await highlighter(Object.keys(samples))
    for (const [lang, code] of Object.entries(samples)) {
      expect(highlight(code, lang), lang).toContain('<span class="jig-code-')
    }
  })

  it('shows a language that it does not know, and no language, as plain text', async () => {
    const highlight = await highlighter(['no-such-language', ''])
    expect(highlight('<b> & </b>', 'no-such-language')).toBe('&lt;b&gt; &amp; &lt;/b&gt;')
    expect(highlight('<b>', '')).toBe('&lt;b&gt;')
    expect(highlight('x', 'ruby')).toBe('x')
    expect(plain('<b> & </b>')).toBe('&lt;b&gt; &amp; &lt;/b&gt;')
  })

  it('marks the bold, italic and link text of markdown', async () => {
    const html = (await highlighter(['md']))('# Title\n\n**bold** and _it_ and [a](b)\n', 'md')
    expect(html).toMatch(/class="[^"]*jig-code-bold[^"]*"/)
    expect(html).toMatch(/class="[^"]*jig-code-italic[^"]*"/)
    expect(html).toContain('jig-code-link')
  })
})
