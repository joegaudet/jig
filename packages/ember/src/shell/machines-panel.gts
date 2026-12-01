import type { TOC } from '@ember/component/template-only'
import { on } from '@ember/modifier'
import { htmlSafe } from '@ember/template'
import { modifier } from 'ember-modifier'
import type { ShellController } from './controller.ts'

/** Marks the active states of the chart, as `<SwitchyardDebug>` does. */
const markActive = modifier((element: Element, [configuration]: [string[]]) => {
  for (const state of element.querySelectorAll('g[data-state]')) {
    const id = state.getAttribute('data-state') ?? ''
    state.classList.toggle(
      'sy-active',
      configuration.some(active => active === id || active.startsWith(`${id}.`)),
    )
  }
})

// The SVG comes from @switchyard-ts/graph in the canvas, which escapes every name in it.
const svg = (markup: string) => htmlSafe(markup)
const send = (jig: ShellController, machine: string, event: string) => () =>
  jig.machine.sendToMachine(machine, event)
const joined = (states: string[]) => states.join(', ')

/** The live statechart of each machine that the story names, and its events. */
const MachinesPanel: TOC<{ Args: { jig: ShellController } }> = <template>
  {{#if @jig.m.machines.length}}
    <div class="jig-machines">
      {{#each @jig.m.machines key="name" as |view|}}
        <section class="jig-machine" data-jig-machine={{view.name}}>
          <h3>{{view.name}}</h3>
          <p>{{@jig.t "machines.active"}} <code>{{joined view.configuration}}</code></p>
          <div class="jig-machine__chart" {{markActive view.configuration}}>{{svg view.svg}}</div>
          <div class="jig-machine__events" role="group" aria-label={{@jig.t "machines.events"}}>
            {{#each view.events as |event|}}
              <button
                type="button"
                class="jig-button"
                data-jig-event={{event}}
                {{on "click" (send @jig view.name event)}}
              >{{event}}</button>
            {{else}}
              <span class="jig-empty">{{@jig.t "machines.noEvents"}}</span>
            {{/each}}
          </div>
        </section>
      {{/each}}
    </div>
  {{else}}
    <p class="jig-empty">{{@jig.t "machines.none"}}</p>
  {{/if}}
</template>

export default MachinesPanel
