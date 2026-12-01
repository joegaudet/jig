import { renderComponent } from '@ember/renderer'
import type { Registry } from '@jig-ts/core'
import type { JigOptions } from '../start.ts'
import type { JigPlugin } from '../plugin.ts'
import A11yPanel from './a11y-panel.gts'
import ActionsPanel from './actions-panel.gts'
import SourcePanel from './source-panel.gts'
import ControlsPanel from './controls-panel.gts'
import MachinesPanel from './machines-panel.gts'
import InteractionsPanel from './interactions-panel.gts'
import { ShellController } from './controller.ts'
import ShellView from './shell.gts'
import { toolbarPlugin } from './toolbar.gts'

/** The panels that every Jig has. */
export const corePlugin: JigPlugin = {
  name: 'core',
  panels: [
    { id: 'controls', title: 'controls.title', component: ControlsPanel },
    {
      id: 'actions',
      title: 'actions.title',
      component: ActionsPanel,
      badge: jig => jig.m.log.length || undefined,
    },
    {
      id: 'interactions',
      title: 'interactions.title',
      component: InteractionsPanel,
      badge: jig => jig.m.steps.length || undefined,
    },
    {
      id: 'a11y',
      title: 'a11y.title',
      component: A11yPanel,
      badge: jig => jig.m.violations.filter(v => !v.known).length || undefined,
    },
    {
      id: 'machines',
      title: 'machines.title',
      component: MachinesPanel,
      badge: jig => jig.m.machines.length || undefined,
    },
    { id: 'source', title: 'source.title', component: SourcePanel },
  ],
}

/** The plugins that every Jig has. A later phase adds to this list by the options. */
export function builtInPlugins(_options: Partial<JigOptions> = {}): JigPlugin[] {
  return [corePlugin, toolbarPlugin]
}

/** Renders the shell into the page. It has no Ember app: it is one component tree. */
export async function startShell(options: JigOptions, registry: Registry): Promise<ShellController> {
  // Only the shell loads these styles: the canvas page stays as the app styles it.
  await Promise.all([import('../jig.css'), import('@ember-formwright/ember/theme.css')])
  const jig = new ShellController(registry, options, builtInPlugins(options))
  document.title = jig.title
  const root = document.createElement('div')
  root.className = 'jig-root'
  document.body.append(root)
  renderComponent(ShellView, { into: root, args: { jig } })
  return jig
}
