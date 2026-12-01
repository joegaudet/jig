import { tid } from './test-id.ts'
import type { TOC } from '@ember/component/template-only'
import { on } from '@ember/modifier'
import { send } from '@switchyard-ts/ember'
import type { ShellController } from './controller.ts'

// Not `time`: a helper with the name of an element would replace the element.
const clock = (ms: number) => new Date(ms).toLocaleTimeString(undefined, { hour12: false })

/** The log of the story's action calls. */
const ActionsPanel: TOC<{ Args: { jig: ShellController } }> = <template>
  {{#if @jig.m.log.length}}
    <div class="jig-log" data-jig-actions {{tid "jig-actions"}}>
      <button type="button" class="jig-button" {{on "click" (send @jig.machine "clearLog")}}>
        {{@jig.t "actions.clear"}}
      </button>
      <ol class="jig-log__list" aria-live="polite">
        {{#each @jig.m.log as |entry|}}
          <li class="jig-log__entry" data-jig-entry="{{entry.name}}: {{entry.message}}">
            <time>{{clock entry.time}}</time>
            <code>{{entry.name}}</code>
            <span>{{entry.message}}</span>
          </li>
        {{/each}}
      </ol>
    </div>
  {{else}}
    <p class="jig-empty">{{@jig.t "actions.none"}}</p>
  {{/if}}
</template>

export default ActionsPanel
