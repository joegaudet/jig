import { ByRole, ByTestId, ComponentHarness, Harness, testId } from '@harnessed-ts/core'
import type { Query } from '@harnessed-ts/core'

/** The list of names that a story loads from its backend mock. */
@Harness({ host: testId('name-list') })
export class NameListHarness extends ComponentHarness {
  @ByTestId('list-status') private accessor statusText!: Query
  @ByRole('listitem') private accessor items!: Query

  /** 'loading', 'loaded', or 'failed: <reason>'. */
  async status(): Promise<string> {
    return this.statusText.text()
  }

  async names(): Promise<string[]> {
    return this.items.texts()
  }
}
