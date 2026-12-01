import type { TOC } from '@ember/component/template-only'
import type { ShellController } from './controller.ts'

const sourceOf = (jig: ShellController, name: string | null) =>
  name === null ? undefined : jig.registry.get(name)?.module.__jigSource

/** The story file, as the author wrote it. The Vite plugin adds it to each story module. */
const SourcePanel: TOC<{ Args: { jig: ShellController } }> = <template>
  {{#let (sourceOf @jig @jig.m.selected) as |source|}}
    {{#if source}}
      <pre class="jig-source" data-jig-source><code>{{source}}</code></pre>
    {{else}}
      <p class="jig-empty">{{@jig.t "source.none"}}</p>
    {{/if}}
  {{/let}}
</template>

export default SourcePanel
