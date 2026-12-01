import Component from '@glimmer/component'
import { on } from '@ember/modifier'
import { A11yState } from '@jig-ts/core'
import type { ShellController } from './controller.ts'
import { tid } from './test-id.ts'

interface Signature {
  Args: { jig: ShellController }
}

/** The accessibility problems in the story, from axe-core. */
export default class A11yPanel extends Component<Signature> {
  get state(): 'off' | 'idle' | 'running' | 'done' | 'failed' {
    const m = this.args.jig.m
    if (!m.a11yEnabled) return 'off'
    if (m.matches(A11yState.Running) || m.matches(A11yState.Scheduled)) return 'running'
    if (m.matches(A11yState.Done)) return 'done'
    if (m.matches(A11yState.Failed)) return 'failed'
    return 'idle'
  }

  is = (state: string) => this.state === state

  mark = (selector: string | null) => () => this.args.jig.machine.highlight(selector)

  <template>
    <div class="jig-a11y" data-jig-a11y {{tid "jig-a11y"}}>
      {{#if (this.is "off")}}
        <p class="jig-empty">{{@jig.t "a11y.off"}}</p>
      {{else if (this.is "idle")}}
        <p class="jig-empty">{{@jig.t "a11y.idle"}}</p>
      {{else if (this.is "running")}}
        <p class="jig-empty" role="status">{{@jig.t "a11y.running"}}</p>
      {{else if (this.is "failed")}}
        <p class="jig-error" role="alert">{{@jig.t "a11y.failed"}} {{@jig.m.a11yError}}</p>
      {{else if @jig.m.violations.length}}
        <ul class="jig-a11y__list">
          {{#each @jig.m.violations key="id" as |violation|}}
            <li class="jig-a11y__item" data-jig-violation={{violation.id}} data-impact={{violation.impact}}>
              <span class="jig-a11y__impact">{{violation.impact}}</span>
              <span>{{violation.help}}</span>
              <a href={{violation.helpUrl}} target="_blank" rel="noopener noreferrer">{{violation.id}}</a>
              <ul class="jig-a11y__targets">
                {{#each violation.targets as |target|}}
                  <li>
                    <button
                      type="button"
                      class="jig-a11y__target"
                      data-jig-target
                      {{on "click" (this.mark target)}}
                      {{on "mouseenter" (this.mark target)}}
                      {{on "focus" (this.mark target)}}
                      {{on "mouseleave" (this.mark null)}}
                      {{on "blur" (this.mark null)}}
                    ><code>{{target}}</code></button>
                  </li>
                {{/each}}
              </ul>
            </li>
          {{/each}}
        </ul>
      {{else}}
        <p class="jig-empty jig-ok">{{@jig.t "a11y.none"}}</p>
      {{/if}}
    </div>
  </template>
}
