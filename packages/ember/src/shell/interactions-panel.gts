import { tid } from './test-id.ts'
import type { TOC } from '@ember/component/template-only'
import { on } from '@ember/modifier'
import { send } from '@switchyard-ts/ember'
import type { ShellController } from './controller.ts'

const statusKey = (status: string) => `interactions.${status}`

/** The steps of the story's play function, and a button to run it again. */
const InteractionsPanel: TOC<{ Args: { jig: ShellController } }> = <template>
  {{#if @jig.m.steps.length}}
    <div class="jig-steps" data-jig-interactions {{tid "jig-interactions"}}>
      <button type="button" class="jig-button" {{on "click" (send @jig.machine "replay")}}>
        {{@jig.t "interactions.replay"}}
      </button>
      <ol class="jig-steps__list" aria-live="polite">
        {{#each @jig.m.steps key="id" as |step|}}
          <li class="jig-steps__step" data-jig-step={{step.status}} data-jig-step-line="{{step.status}}: {{step.label}}">
            <span class="jig-steps__status">{{@jig.t (statusKey step.status)}}</span>
            <code>{{step.label}}</code>
            {{#if step.error}}<span class="jig-steps__error">{{step.error}}</span>{{/if}}
          </li>
        {{/each}}
      </ol>
    </div>
  {{else}}
    <p class="jig-empty">{{@jig.t "interactions.none"}}</p>
  {{/if}}
</template>

export default InteractionsPanel
