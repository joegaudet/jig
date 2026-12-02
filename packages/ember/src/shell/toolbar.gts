import type { TOC } from '@ember/component/template-only'
import { on } from '@ember/modifier'
import type { JigPlugin } from '../plugin.ts'
import type { ShellController } from './controller.ts'
import Icon from './icons.gts'

type Tool = TOC<{ Args: { jig: ShellController } }>

const eq = (a: unknown, b: unknown) => (a ?? '') === b

/** Sends the value of a `<select>` as a global. */
const set = (jig: ShellController, key: string) => (event: Event) =>
  jig.machine.setGlobal(key, (event.target as HTMLSelectElement).value)

const toggle = (jig: ShellController, key: string) => () =>
  jig.machine.setGlobal(key, !jig.machine.globals[key])

const ViewportTool: Tool = <template>
  <span class="jig-tool" data-jig-tool="viewport">
    <Icon @name="monitor" class="jig-tool__icon" />
    <select class="jig-select" aria-label={{@jig.t "tool.viewport"}} {{on "change" (set @jig "viewport")}}>
      <option value="" selected={{eq @jig.m.globals.viewport ""}}>{{@jig.t "tool.viewport.full"}}</option>
      {{#each @jig.viewports key="id" as |viewport|}}
        <option value={{viewport.id}} selected={{eq @jig.m.globals.viewport viewport.id}}>
          {{viewport.name}}
          ({{viewport.width}}×{{viewport.height}})
        </option>
      {{/each}}
    </select>
    <Icon @name="chevron-down" class="jig-tool__caret" />
  </span>
</template>

const ThemeTool: Tool = <template>
  <span class="jig-tool" data-jig-tool="theme">
    <Icon @name="palette" class="jig-tool__icon" />
    <select class="jig-select" aria-label={{@jig.t "tool.theme"}} {{on "change" (set @jig "theme")}}>
      <option value="" selected={{eq @jig.m.globals.theme ""}}>{{@jig.t "tool.theme.default"}}</option>
      {{#each @jig.themes as |theme|}}
        <option value={{theme}} selected={{eq @jig.m.globals.theme theme}}>{{theme}}</option>
      {{/each}}
    </select>
    <Icon @name="chevron-down" class="jig-tool__caret" />
  </span>
</template>

const BackgroundTool: Tool = <template>
  <span class="jig-tool" data-jig-tool="background">
    <Icon @name="background" class="jig-tool__icon" />
    <select
      class="jig-select"
      aria-label={{@jig.t "tool.background"}}
      {{on "change" (set @jig "background")}}
    >
      <option value="" selected={{eq @jig.m.globals.background ""}}>{{@jig.t "tool.background.default"}}</option>
      {{#each @jig.backgrounds key="id" as |background|}}
        <option value={{background.id}} selected={{eq @jig.m.globals.background background.id}}>
          {{background.name}}
        </option>
      {{/each}}
    </select>
    <Icon @name="chevron-down" class="jig-tool__caret" />
  </span>
</template>

const GridTool: Tool = <template>
  <span class="jig-tool" data-jig-tool="grid">
    <button
      type="button"
      class="jig-button jig-button--icon"
      title={{@jig.t "tool.grid"}}
      aria-pressed={{if @jig.m.globals.grid "true" "false"}}
      {{on "click" (toggle @jig "grid")}}
    ><Icon @name="grid" /><span class="jig-sr-only">{{@jig.t "tool.grid"}}</span></button>
  </span>
</template>

const ShellThemeTool: Tool = <template>
  <span class="jig-tool" data-jig-tool="shell-theme">
    <Icon @name="contrast" class="jig-tool__icon" />
    <select
      class="jig-select"
      aria-label={{@jig.t "tool.shellTheme"}}
      {{on "change" (set @jig "shellTheme")}}
    >
      <option value="" selected={{eq @jig.shellTheme ""}}>{{@jig.t "tool.shellTheme.system"}}</option>
      <option value="light" selected={{eq @jig.shellTheme "light"}}>{{@jig.t "tool.shellTheme.light"}}</option>
      <option value="dark" selected={{eq @jig.shellTheme "dark"}}>{{@jig.t "tool.shellTheme.dark"}}</option>
    </select>
    <Icon @name="chevron-down" class="jig-tool__caret" />
  </span>
</template>

/** The tools above the canvas: its size, theme and background, and the theme of the shell. */
export const toolbarPlugin: JigPlugin = {
  name: 'toolbar',
  tools: [
    { id: 'viewport', component: ViewportTool },
    { id: 'theme', component: ThemeTool },
    { id: 'background', component: BackgroundTool },
    { id: 'grid', component: GridTool },
    { id: 'shell-theme', component: ShellThemeTool },
  ],
  messages: {
    'tool.viewport': 'Canvas size',
    'tool.viewport.full': 'Full size',
    'tool.theme': 'App theme',
    'tool.theme.default': 'Theme: app default',
    'tool.background': 'Canvas background',
    'tool.background.default': 'Background: app default',
    'tool.grid': 'Grid',
    'tool.shellTheme': 'Jig theme',
    'tool.shellTheme.system': 'Jig: system theme',
    'tool.shellTheme.light': 'Jig: light',
    'tool.shellTheme.dark': 'Jig: dark',
  },
}
