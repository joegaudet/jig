import { ByRole, ComponentHarness, Harness, testId } from '@harnessed-ts/core'
import type { Query } from '@harnessed-ts/core'

/** The badge of the `Markdown/Badge` story: a word, a count, and a Dismiss button. */
@Harness({ host: testId('badge') })
export class BadgeHarness extends ComponentHarness {
  @ByRole('button', { name: 'Dismiss' }) private accessor dismissButton!: Query

  async text(): Promise<string> {
    return (await this.self.text()).replace(/\s+/g, ' ')
  }

  async tone(): Promise<string | null> {
    return this.self.attribute('data-tone')
  }

  async dismiss(): Promise<void> {
    await this.dismissButton.click()
  }
}
