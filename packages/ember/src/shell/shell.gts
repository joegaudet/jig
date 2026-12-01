import Component from '@glimmer/component'
import { tracked } from '@glimmer/tracking'
import { on } from '@ember/modifier'
import { htmlSafe, type SafeString } from '@ember/template'
import { modifier } from 'ember-modifier'
import type { ShellController } from './controller.ts'
import Tabs from './tabs.gts'
import Tree from './tree.gts'

interface Signature {
  Args: { jig: ShellController }
}

const MIN_PANELS = 120
const concat = (...parts: unknown[]) => parts.join('')

/** The whole shell: the sidebar, the toolbar, the canvas iframe and the panels. */
export default class ShellView extends Component<Signature> {
  @tracked panelsHeight = this.args.jig.recall('panels-height', 280)
  @tracked dragging = false

  frame = modifier((element: HTMLIFrameElement) => {
    this.args.jig.attachFrame(element)
    return () => this.args.jig.attachFrame(null)
  })

  filter = (event: Event) => {
    this.args.jig.machine.setFilter((event.target as HTMLInputElement).value)
  }

  /** 'light' or 'dark' when the user selected one; else the system decides. */
  get shellTheme(): string | undefined {
    return this.args.jig.m.globals['shellTheme'] as string | undefined
  }

  // The style values are numbers that the shell computes: safe to bind.
  get gridStyle(): SafeString {
    return htmlSafe(this.args.jig.isCollapsed ? '' : `--jig-panels-height: ${this.panelsHeight}px`)
  }

  get frameStyle(): SafeString {
    const { viewportSize } = this
    return htmlSafe(
      viewportSize ? `width: ${Number(viewportSize.width)}px; height: ${Number(viewportSize.height)}px;` : '',
    )
  }

  /** The size of the selected viewport, when a toolbar plugin supplies one. */
  get viewportSize(): { width: number; height: number } | undefined {
    const size = this.args.jig.m.globals['viewportSize'] as { width: number; height: number } | undefined
    return size?.width ? size : undefined
  }

  // ---- The handle between the canvas and the panels -----------------------------------------

  startDrag = (event: PointerEvent) => {
    const handle = event.currentTarget as HTMLElement
    handle.setPointerCapture(event.pointerId)
    this.dragging = true
  }

  drag = (event: PointerEvent) => {
    if (!this.dragging) return
    this.resize(window.innerHeight - event.clientY)
  }

  endDrag = () => {
    this.dragging = false
    this.args.jig.remember('panels-height', this.panelsHeight)
  }

  /** The handle is a separator that the keyboard can move. */
  handleKeys = (event: KeyboardEvent) => {
    const step = event.key === 'ArrowUp' ? 24 : event.key === 'ArrowDown' ? -24 : 0
    if (!step) return
    event.preventDefault()
    this.resize(this.panelsHeight + step)
    this.args.jig.remember('panels-height', this.panelsHeight)
  }

  resize(height: number) {
    this.panelsHeight = Math.round(Math.min(Math.max(height, MIN_PANELS), window.innerHeight - 160))
  }

  <template>
    <div
      class="jig-shell {{if this.dragging 'jig-shell--dragging'}}"
      data-jig-shell
      data-jig-phase={{@jig.phase}}
      data-jig-theme={{this.shellTheme}}
      style={{this.gridStyle}}
    >
      <nav class="jig-sidebar" aria-label={{@jig.t "sidebar.label"}} data-jig-sidebar>
        <h1 class="jig-sidebar__title">{{@jig.title}}</h1>
        <input
          type="search"
          class="jig-input"
          placeholder={{@jig.t "sidebar.filter"}}
          aria-label={{@jig.t "sidebar.filter"}}
          value={{@jig.m.filter}}
          {{on "input" this.filter}}
        />
        {{#if @jig.tree.length}}
          <Tree @nodes={{@jig.tree}} @selected={{@jig.m.selected}} @hrefFor={{@jig.hrefFor}} />
        {{else if @jig.m.filter}}
          <p class="jig-empty">{{@jig.t "sidebar.empty" filter=@jig.m.filter}}</p>
        {{else}}
          <p class="jig-empty">{{@jig.t "sidebar.none"}}</p>
        {{/if}}
      </nav>

      <main class="jig-main">
        <header class="jig-toolbar">
          <h2 class="jig-toolbar__name">{{@jig.m.selected}}</h2>
          <div class="jig-toolbar__tools" role="toolbar" aria-label={{@jig.t "toolbar.label"}}>
            {{#each @jig.tools key="id" as |tool|}}
              <tool.component @jig={{@jig}} />
            {{/each}}
          </div>
          <span class="jig-phase" data-jig-phase-badge role="status">{{@jig.t (concat "phase." @jig.phase)}}</span>
        </header>

        <div class="jig-stage {{if this.viewportSize 'jig-stage--sized'}}">
          <iframe
            class="jig-frame"
            title={{@jig.t "canvas.title"}}
            src={{@jig.canvasUrl}}
            style={{this.frameStyle}}
            {{this.frame}}
          ></iframe>
          {{#unless @jig.m.selected}}
            <div class="jig-welcome">
              <h2>{{@jig.t "canvas.welcome.title"}}</h2>
              <p>{{@jig.t "canvas.welcome.text"}}</p>
            </div>
          {{/unless}}
          {{#if @jig.m.linkError}}
            <p class="jig-alert" role="alert">{{@jig.m.linkError}}</p>
          {{else if @jig.m.error}}
            <p class="jig-alert" role="alert" data-jig-story-error>
              <strong>{{@jig.t "canvas.error"}}:</strong>
              {{@jig.m.error}}
            </p>
          {{/if}}
          {{#if @jig.m.blocked.length}}
            <details class="jig-alert jig-alert--warn">
              <summary>{{@jig.t "canvas.blocked"}} ({{@jig.m.blocked.length}})</summary>
              <ul>
                {{#each @jig.m.blocked as |request|}}
                  <li><code>{{request.method}} {{request.url}}</code></li>
                {{/each}}
              </ul>
            </details>
          {{/if}}
        </div>

        {{#unless @jig.isCollapsed}}
          <div
            class="jig-handle"
            role="separator"
            aria-orientation="horizontal"
            aria-label={{@jig.t "panels.resize"}}
            aria-valuenow={{this.panelsHeight}}
            aria-valuemin="120"
            tabindex="0"
            {{on "pointerdown" this.startDrag}}
            {{on "pointermove" this.drag}}
            {{on "pointerup" this.endDrag}}
            {{on "keydown" this.handleKeys}}
          ></div>
        {{/unless}}

        <Tabs @jig={{@jig}} />
      </main>
    </div>
  </template>
}
