import type { TOC } from '@ember/component/template-only'
import { htmlSafe } from '@ember/template'
import type { StoryModule } from '@jig-ts/core'

/** The HTML comes from the Vite plugin, which escapes the code: it is safe. */
const trusted = (html: string) => htmlSafe(html)

/**
 * The story file, as the author wrote it. The Vite plugin adds it to each story module as
 * highlighted HTML (`__jigSourceHtml`) and as text (`__jigSource`). An older plugin adds the
 * text only, and then the block shows the text with no colour.
 */
const StorySource: TOC<{ Element: HTMLPreElement; Args: { module: StoryModule } }> = <template>
  <pre ...attributes><code>{{#if @module.__jigSourceHtml}}{{trusted @module.__jigSourceHtml}}{{else}}{{@module.__jigSource}}{{/if}}</code></pre>
</template>

export default StorySource
