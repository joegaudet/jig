import { ByRole, ComponentHarness, Harness, testId } from '@harnessed-ts/core'
import type { Query } from '@harnessed-ts/core'
import type { HarnessStates } from '@jig-ts/harnessed'

/** A disclosure: it opens and closes, and Jig can put it in each state. */
@Harness({ host: testId('disclosure') })
export class DisclosureHarness extends ComponentHarness {
  @ByRole('button') private accessor toggle!: Query
  @ByRole('region') private accessor region!: Query

  /** The states that the Controls panel offers for a story with this harness. */
  static states: HarnessStates<DisclosureHarness> = {
    open: disclosure => disclosure.open(),
    closed: disclosure => disclosure.close(),
  }

  /** The title on the button. */
  async title(): Promise<string> {
    return this.toggle.text()
  }

  /** The text of the content, or null while the disclosure is closed. */
  async content(): Promise<string | null> {
    return (await this.region.isAbsent()) ? null : this.region.text()
  }

  async isOpen(): Promise<boolean> {
    return (await this.toggle.attribute('aria-expanded')) === 'true'
  }

  async open(): Promise<void> {
    if (!(await this.isOpen())) await this.toggle.click()
  }

  async close(): Promise<void> {
    if (await this.isOpen()) await this.toggle.click()
  }
}
