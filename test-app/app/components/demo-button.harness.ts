import { ComponentHarness, Harness, role } from '@harnessed-ts/core'

/**
 * The demo button, with the markup of Joinery's button. It has no test id of its own: a story
 * that shows one button finds it by its role.
 */
@Harness({ host: role('button') })
export class DemoButtonHarness extends ComponentHarness {
  async label(): Promise<string> {
    return this.self.text()
  }

  async isEnabled(): Promise<boolean> {
    return this.self.isEnabled()
  }

  /** The CSS classes, in order. */
  async classNames(): Promise<string[]> {
    return ((await this.self.attribute('class')) ?? '').split(/\s+/).filter(Boolean)
  }

  /** Joinery's `data-slot`, `data-variant` and `data-size` attributes. */
  async joinery(): Promise<{ slot: string | null; variant: string | null; size: string | null }> {
    return {
      slot: await this.self.attribute('data-slot'),
      variant: await this.self.attribute('data-variant'),
      size: await this.self.attribute('data-size'),
    }
  }

  async click(): Promise<void> {
    await this.self.click()
  }
}
