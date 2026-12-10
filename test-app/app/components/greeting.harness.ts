import { ComponentHarness, Harness, testId } from '@harnessed-ts/core'

/** The greeting: it reads the session service. */
@Harness({ host: testId('greeting') })
export class GreetingHarness extends ComponentHarness {
  async text(): Promise<string> {
    return this.self.text()
  }
}
