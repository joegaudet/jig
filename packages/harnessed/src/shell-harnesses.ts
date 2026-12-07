import {
  ByRole,
  ByTestId,
  ComponentHarness,
  Harness,
  label,
  role,
  testId,
  text,
} from '@harnessed-ts/core'
import type { Query, ScopedHarness, ScopedHarnessConstructor } from '@harnessed-ts/core'
import { storySlug } from '@jig-ts/core'

/**
 * The Controls panel: one field for each control of the story. A field is found by its
 * label, which is the `label` of the control.
 */
@Harness({ host: testId('jig-controls') })
export class ControlsHarness extends ComponentHarness {
  @ByRole('button', { name: /reset/i }) private accessor resetButton!: Query

  /** Sets a text, number, date or boolean control. A boolean checks or unchecks its box. */
  async set(control: string, value: string | number | boolean): Promise<void> {
    const field = this.elementBy(label(control))
    if (typeof value === 'boolean') await (value ? field.check() : field.uncheck())
    else await field.fill(String(value))
  }

  /** Selects an option of a select control. */
  async choose(control: string, option: string): Promise<void> {
    await this.elementBy(label(control)).selectOption(option)
  }

  /** The value that a control shows. A boolean control answers 'true' or 'false'. */
  async shownValue(control: string): Promise<string> {
    const field = this.elementBy(label(control))
    if ((await field.attribute('type')) === 'checkbox') return String(await field.isChecked())
    return field.inputValue()
  }

  /** Puts every control back to its default. */
  async reset(): Promise<void> {
    await this.resetButton.click()
  }
}

/** The Actions panel: the log of the story's action calls. */
@Harness({ host: testId('jig-actions') })
export class ActionsLogHarness extends ComponentHarness {
  @ByRole('button', { name: /clear/i }) private accessor clearButton!: Query
  @ByRole('listitem') private accessor lines!: Query

  /** The log lines, oldest first, as `name: message`. */
  async entries(): Promise<string[]> {
    if (await this.isAbsent()) return []
    return this.lines.map(async line => (await line.attribute('data-jig-entry')) ?? '')
  }

  async clear(): Promise<void> {
    await this.clearButton.click()
  }
}

/** The Interactions panel: the steps of the story's play function. */
@Harness({ host: testId('jig-interactions') })
export class InteractionsHarness extends ComponentHarness {
  @ByRole('button', { name: /again/i }) private accessor replayButton!: Query
  @ByRole('listitem') private accessor items!: Query

  /** Each step with its status: `passed: CounterHarness.add()`. */
  async steps(): Promise<string[]> {
    if (await this.isAbsent()) return []
    return this.items.map(async item => (await item.attribute('data-jig-step-line')) ?? '')
  }

  /** Runs the play function again. */
  async replay(): Promise<void> {
    await this.replayButton.click()
  }
}

/** The texts of the highlighted tokens of one kind in some code: `keyword`, `string-expression`, … */
async function tokensIn(spans: Query, kind: string): Promise<string[]> {
  const tokens = await spans.map(async span =>
    (await span.attribute('class'))?.split(' ').includes(`jig-code-${kind}`) ? span.text() : null,
  )
  return tokens.filter((token): token is string => token !== null)
}

/** The Accessibility panel: the problems that axe found in the story. */
@Harness({ host: testId('jig-a11y') })
export class A11yPanelHarness extends ComponentHarness {
  @ByRole('link') private accessor helpLinks!: Query

  /** The rule of each problem, as its help link names it: `button-name`. */
  async rules(): Promise<string[]> {
    return this.helpLinks.texts()
  }

  /** The help page of each problem. */
  async helpUrls(): Promise<string[]> {
    return this.helpLinks.map(async link => (await link.attribute('href')) ?? '')
  }

  /** Marks the element of a target in the canvas: the button of the target, by its selector. */
  async markTarget(selector: string): Promise<void> {
    await this.elementBy(role('button', { name: selector })).click()
  }

  /** All the text of the panel: the impact and the help of each problem. */
  async text(): Promise<string> {
    return this.self.text()
  }
}

/** The Machines panel: for each machine, its name, its active state, its chart and its events. */
@Harness({ host: role('tabpanel') })
export class MachinesPanelHarness extends ComponentHarness {
  @ByRole('heading', { level: 3 }) private accessor names!: Query
  @ByRole('button') private accessor eventButtons!: Query

  /** The names of the machines. */
  async machines(): Promise<string[]> {
    return this.names.texts()
  }

  /** The events that the machines handle now. */
  async events(): Promise<string[]> {
    return this.eventButtons.texts()
  }

  /** Sends an event to its machine, as the button of the event does. */
  async send(event: string): Promise<void> {
    await this.elementBy(role('button', { name: event })).click()
  }

  /** All the text of the panel: the name and the active state of each machine. */
  async text(): Promise<string> {
    return this.self.text()
  }
}

/** The Source panel: the story file, highlighted. */
@Harness({ host: role('tabpanel') })
export class SourcePanelHarness extends ComponentHarness {
  @ByRole('code') private accessor code!: Query
  @ByRole('generic') private accessor spans!: Query

  /** The text of the story file. */
  async source(): Promise<string> {
    return (await this.code.map(code => code.text())).join('\n')
  }

  /** The highlighted tokens of one kind: `keyword`, `string-expression`, … */
  async tokens(kind: string): Promise<string[]> {
    return tokensIn(this.spans, kind)
  }
}

/** A table of a docs page: its caption, and the cells of each row of its body. */
@Harness({ host: role('table') })
export class DocsTableHarness extends ComponentHarness {
  @ByRole('caption') private accessor captionText!: Query

  async caption(): Promise<string> {
    return this.captionText.text()
  }

  /** The rows of the body, each as its cells. The head row has no cells. */
  async rows(): Promise<string[][]> {
    const rows = await this.childHarness(DocsRowHarness).map(row => row.cells())
    return rows.filter(row => row.length > 0)
  }
}

@Harness({ host: role('row') })
class DocsRowHarness extends ComponentHarness {
  @ByRole('cell') private accessor cellList!: Query

  async cells(): Promise<string[]> {
    return this.cellList.texts()
  }
}

/**
 * A docs page: its title, the prose, and for each story a preview, a link, the tables of its
 * controls and actions, and its source.
 */
@Harness({ host: role('article') })
export class DocsPageHarness extends ComponentHarness {
  @ByRole('heading', { level: 1 }) private accessor heading!: Query
  @ByRole('heading', { level: 2 }) private accessor storyHeadings!: Query
  @ByRole('link', { name: 'Open the story' }) private accessor openLinks!: Query
  @ByRole('strong') private accessor strongText!: Query
  @ByRole('code') private accessor codeBlocks!: Query
  @ByRole('generic') private accessor spans!: Query

  async title(): Promise<string> {
    return this.heading.text()
  }

  /** The stories of the page, in order, by their last name segment. */
  async stories(): Promise<string[]> {
    const headings = await this.storyHeadings.texts()
    return headings.map(heading => heading.replace(/Open the story$/, '').trim())
  }

  /** The link of each story to its own page: `href` and `target`. */
  async storyLinks(): Promise<{ href: string | null; target: string | null }[]> {
    return this.openLinks.map(async link => ({
      href: await link.attribute('href'),
      target: await link.attribute('target'),
    }))
  }

  /** The bold words of the prose. */
  async strongWords(): Promise<string[]> {
    return this.strongText.texts()
  }

  /** The text of all the code of the page: the fences of the prose, and each story source. */
  async code(): Promise<string> {
    return (await this.codeBlocks.map(code => code.text())).join('\n')
  }

  /** The language of each code block that names one: `gts`, … */
  async codeLanguages(): Promise<string[]> {
    const classes = await this.codeBlocks.map(async code => (await code.attribute('class')) ?? '')
    return classes.flatMap(names =>
      names
        .split(' ')
        .flatMap(name => (name.startsWith('language-') ? [name.slice('language-'.length)] : [])),
    )
  }

  /** The highlighted tokens of one kind: `keyword`, `comment`, … */
  async tokens(kind: string): Promise<string[]> {
    return tokensIn(this.spans, kind)
  }

  /** All the text of the page. */
  async text(): Promise<string> {
    return (await this.self.text()).replace(/\s+/g, ' ')
  }

  /** Opens the Source of each story: a click on each closed `<summary>`. */
  async openSources(): Promise<void> {
    await this.elementBy(text('Source')).each(summary => summary.click())
  }

  /**
   * How many stories the page marks with `data-jig-docs-actions-listed`: the page lists the
   * actions of each story, so a story without the Actions table has no actions.
   */
  async storiesWithActionsListed(): Promise<number> {
    const marks = await this.spans.map(element => element.attribute('data-jig-docs-actions-listed'))
    return marks.filter(mark => mark !== null).length
  }

  /** The tables of the page, in order: the controls and the actions of each story. */
  async tables(): Promise<{ caption: string; rows: string[][] }[]> {
    const tables = await this.childHarness(DocsTableHarness).all()
    return Promise.all(
      tables.map(async table => ({ caption: await table.caption(), rows: await table.rows() })),
    )
  }
}

/**
 * The Jig shell. A test selects a story, sets its controls and reads its panels through
 * this, and reaches the story itself with `canvas(HarnessClass)`.
 */
@Harness({ host: testId('jig-shell') })
export class JigHarness extends ComponentHarness {
  @ByRole('searchbox') private accessor filterBox!: Query
  @ByRole('heading', { level: 2 }) private accessor storyName!: Query
  @ByTestId('jig-phase') private accessor phaseBadge!: Query
  @ByTestId('jig-story-error') private accessor error!: Query

  /** Shows only the stories whose path has every word of `text`. */
  async filterStories(text: string): Promise<void> {
    await (text ? this.filterBox.fill(text) : this.filterBox.clear())
  }

  /** The stories that the sidebar lists now, by their last name segment. */
  async listedStories(): Promise<string[]> {
    return this.elementBy(role('link')).texts()
  }

  /** Selects a story by its full name: `UI/Overlays/Tooltip`. */
  async selectStory(name: string): Promise<void> {
    await this.elementBy(testId(`jig-story-${storySlug(name)}`)).click()
  }

  /** The full name of the selected story, or '' when there is none. */
  async selectedStory(): Promise<string> {
    return (await this.storyName.text()).trim()
  }

  /** Where the story is: 'Ready', 'Played', 'Failed', … */
  async phase(): Promise<string> {
    return (await this.phaseBadge.text()).trim()
  }

  /** Why the story failed, or null. */
  async storyError(): Promise<string | null> {
    if (await this.error.isAbsent()) return null
    return (await this.error.text()).trim()
  }

  /** Opens a panel by the name on its tab, and gives its harness if it has one. */
  async openPanel(name: string): Promise<void> {
    await this.tab(name).click()
  }

  /** The title at the top of the sidebar. */
  async title(): Promise<string> {
    return this.elementBy(role('heading', { level: 1 })).text()
  }

  /** The text of the sidebar: the tree, or why it lists no story. */
  async sidebarText(): Promise<string> {
    return this.elementBy(role('navigation')).text()
  }

  /** How many folders the tree has. Each folder is a `<details>`, so a group. */
  async folderCount(): Promise<number> {
    return this.elementBy(role('group')).count()
  }

  /** True when the sidebar marks the link of a story as the current page. */
  async isCurrent(name: string): Promise<boolean> {
    const link = this.elementBy(testId(`jig-story-${storySlug(name)}`))
    return (await link.attribute('aria-current')) === 'page'
  }

  /** True while no story is selected: the canvas then has a second heading, the welcome. */
  async showsWelcome(): Promise<boolean> {
    return (await this.storyName.count()) > 1
  }

  /** The text in the field that filters the stories. */
  async filterText(): Promise<string> {
    return this.filterBox.inputValue()
  }

  /** The placeholder of the filter field. */
  async filterPlaceholder(): Promise<string | null> {
    return this.filterBox.attribute('placeholder')
  }

  /** The key that moves the focus to the filter field, from its `aria-keyshortcuts`. */
  async filterShortcut(): Promise<string | null> {
    return this.filterBox.attribute('aria-keyshortcuts')
  }

  /** Presses a key in the filter field. */
  async pressInFilter(key: string): Promise<void> {
    await this.filterBox.press(key)
  }

  /** Presses a key on the page, outside every field: `ArrowDown`, `/`, … */
  async pressKey(key: string): Promise<void> {
    await this.self.press(key)
  }

  /** The tab of a panel, by the name on it. */
  tab(name: string): Query {
    return this.elementBy(role('tab', { name: new RegExp(`^${name}`, 'i') }))
  }

  /** The ARIA state of a tab: selected or not, and in the tab order or not. */
  async tabState(name: string): Promise<{ selected: boolean; tabbable: boolean }> {
    const tab = this.tab(name)
    return {
      selected: (await tab.attribute('aria-selected')) === 'true',
      tabbable: (await tab.attribute('tabindex')) === '0',
    }
  }

  /** Presses a key on the tab of a panel: the arrow keys move to the next tab. */
  async pressOnTab(name: string, key: string): Promise<void> {
    await this.tab(name).press(key)
  }

  /** The text of the open panel. */
  async panelText(): Promise<string> {
    return (await this.panel.text()).replace(/\s+/g, ' ')
  }

  /** The id of the tab that labels the open panel, from its `aria-labelledby`. */
  async panelLabelledBy(): Promise<string | null> {
    return this.panel.attribute('aria-labelledby')
  }

  /** True while the panels show, from the `aria-expanded` of their toggle. */
  async panelsShown(): Promise<boolean> {
    return (await this.panelsToggle.attribute('aria-expanded')) === 'true'
  }

  /** Hides or shows the panels. */
  async togglePanels(): Promise<void> {
    await this.panelsToggle.click()
  }

  /** The count on the tab of a panel, or '' when the tab has none. */
  async badge(name: string): Promise<string> {
    return (await this.tab(name).text()).replace(new RegExp(`^${name}`, 'i'), '').trim()
  }

  /** The open panel. It is absent when the panels are hidden. */
  get panel(): Query {
    return this.elementBy(role('tabpanel'))
  }

  /** The button that hides and shows the panels. */
  private get panelsToggle(): Query {
    return this.elementBy(role('button', { name: /the panels$/i }))
  }

  /** The handle that resizes the panels. It is absent when the panels are hidden. */
  get resizeHandle(): Query {
    return this.elementBy(role('separator'))
  }

  /** Chooses an option of a select of the toolbar, by its label: `Canvas size`, `App theme`, … */
  async useTool(name: string, option: string): Promise<void> {
    await this.elementBy(label(name)).selectOption(option)
  }

  /** The value of a select of the toolbar. */
  async toolValue(name: string): Promise<string> {
    return this.elementBy(label(name)).inputValue()
  }

  /** Turns a button of the toolbar on or off, by its name: `Grid`. */
  async toggleTool(name: string): Promise<void> {
    await this.elementBy(role('button', { name })).click()
  }

  /** True while a button of the toolbar is on, from its `aria-pressed`. */
  async isToolOn(name: string): Promise<boolean> {
    return (await this.elementBy(role('button', { name })).attribute('aria-pressed')) === 'true'
  }

  /** The size of the canvas, as `390x844`, or '' when it fills the stage. */
  async canvasSize(): Promise<string> {
    const style = (await this.elementBy(testId('jig-canvas')).attribute('style')) ?? ''
    const width = /width:\s*(\d+)px/.exec(style)?.[1]
    const height = /height:\s*(\d+)px/.exec(style)?.[1]
    return width ? `${width}x${height ?? ''}` : ''
  }

  /** The theme of the shell: 'light', 'dark', or null for the theme of the system. */
  async shellTheme(): Promise<string | null> {
    return this.self.attribute('data-jig-theme')
  }

  /** The text of the main area, with white space collapsed: the toolbar, the stage and the panels. */
  async mainText(): Promise<string> {
    return (await this.elementBy(role('main')).text()).replace(/\s+/g, ' ')
  }

  get controls(): ControlsHarness {
    return this.childHarness(ControlsHarness)
  }

  get actions(): ActionsLogHarness {
    return this.childHarness(ActionsLogHarness)
  }

  get interactions(): InteractionsHarness {
    return this.childHarness(InteractionsHarness)
  }

  get a11y(): A11yPanelHarness {
    return this.childHarness(A11yPanelHarness)
  }

  get machines(): MachinesPanelHarness {
    return this.childHarness(MachinesPanelHarness)
  }

  get source(): SourcePanelHarness {
    return this.childHarness(SourcePanelHarness)
  }

  /** A harness for the story in the canvas iframe. */
  canvas<T extends ScopedHarness>(HarnessClass: ScopedHarnessConstructor<T>): T {
    return this.childHarness(HarnessClass, { frame: testId('jig-canvas') })
  }
}
