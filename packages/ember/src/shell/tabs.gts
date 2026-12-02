import Component from '@glimmer/component'
import { on } from '@ember/modifier'
import { send } from '@switchyard-ts/ember'
import type { ShellController } from './controller.ts'
import type { Panel } from '../plugin.ts'
import Icon from './icons.gts'

interface TabsSignature {
  Args: { jig: ShellController }
}

const eq = (a: unknown, b: unknown) => a === b
const tabId = (id: string) => `jig-tab-${id}`
const panelId = (id: string) => `jig-panel-${id}`
const badge = (panel: Panel, jig: ShellController) => panel.badge?.(jig)

/** The panels below the canvas: a tab list, and the open panel. */
export default class Tabs extends Component<TabsSignature> {
  get active() {
    return this.args.jig.activePanel
  }

  /** Left and right move between tabs, as the ARIA tabs pattern asks. */
  keys = (event: KeyboardEvent) => {
    const step = event.key === 'ArrowRight' ? 1 : event.key === 'ArrowLeft' ? -1 : 0
    if (!step) return
    const { panels } = this.args.jig
    const at = panels.findIndex(panel => panel.id === this.active?.id)
    const next = panels[(at + step + panels.length) % panels.length]!
    this.args.jig.machine.showPanel(next.id)
    document.getElementById(tabId(next.id))?.focus()
  }

  <template>
    <div class="jig-tabs">
      <div class="jig-tabs__list" role="tablist" aria-label={{@jig.t "panels.label"}} {{on "keydown" this.keys}}>
        {{#each @jig.panels key="id" as |panel|}}
          <button
            type="button"
            role="tab"
            id={{tabId panel.id}}
            class="jig-tabs__tab"
            aria-selected={{if (eq panel.id this.active.id) "true" "false"}}
            aria-controls={{panelId panel.id}}
            tabindex={{if (eq panel.id this.active.id) "0" "-1"}}
            {{on "click" (send @jig.machine "showPanel" panel.id)}}
          >
            {{@jig.t panel.title}}
            {{#let (badge panel @jig) as |count|}}
              {{#if count}}<span class="jig-badge">{{count}}</span>{{/if}}
            {{/let}}
          </button>
        {{/each}}
        {{#let (if @jig.isCollapsed (@jig.t "panels.expand") (@jig.t "panels.collapse")) as |label|}}
          <button
            type="button"
            class="jig-tabs__toggle"
            title={{label}}
            aria-expanded={{if @jig.isCollapsed "false" "true"}}
            {{on "click" (send @jig.machine "togglePanels")}}
          ><Icon @name={{if @jig.isCollapsed "panel-open" "panel-close"}} /><span class="jig-sr-only">{{label}}</span></button>
        {{/let}}
      </div>
      {{#unless @jig.isCollapsed}}
        {{#if this.active}}
          <div
            class="jig-tabs__panel"
            role="tabpanel"
            id={{panelId this.active.id}}
            aria-labelledby={{tabId this.active.id}}
            tabindex="0"
          >
            <this.active.component @jig={{@jig}} />
          </div>
        {{/if}}
      {{/unless}}
    </div>
  </template>
}
