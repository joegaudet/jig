import {
  ByRole,
  ByTestId,
  ComponentHarness,
  Harness,
  label,
  role,
  testId,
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
    await this.elementBy(role('tab', { name: new RegExp(`^${name}`, 'i') })).click()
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

  /** A harness for the story in the canvas iframe. */
  canvas<T extends ScopedHarness>(HarnessClass: ScopedHarnessConstructor<T>): T {
    return this.childHarness(HarnessClass, { frame: testId('jig-canvas') })
  }
}
