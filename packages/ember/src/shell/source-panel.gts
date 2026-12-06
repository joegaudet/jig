import type { TOC } from '@ember/component/template-only'
import StorySource from '../story-source.gts'
import type { ShellController } from './controller.ts'

/** The module of the selected story, when the Vite plugin gave it its source. */
const withSource = (jig: ShellController, name: string | null) => {
  const module = name === null ? undefined : jig.registry.get(name)?.module
  return module?.__jigSource ? module : undefined
}

/** The story file, as the author wrote it, with its highlight. */
const SourcePanel: TOC<{ Args: { jig: ShellController } }> = <template>
  {{#let (withSource @jig @jig.m.selected) as |module|}}
    {{#if module}}
      <StorySource @module={{module}} class="jig-source" data-jig-source />
    {{else}}
      <p class="jig-empty">{{@jig.t "source.none"}}</p>
    {{/if}}
  {{/let}}
</template>

export default SourcePanel
