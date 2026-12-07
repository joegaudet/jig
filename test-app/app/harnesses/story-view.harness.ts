import { ComponentHarness, Harness, role } from '@harnessed-ts/core'

/** Why the story in the canvas failed: the alert of `StoryView`. */
@Harness({ host: role('alert') })
export class StoryErrorHarness extends ComponentHarness {
  async text(): Promise<string> {
    return this.self.text()
  }
}

/** The paragraphs of a test template, with the mark of `highlight`. */
@Harness({ host: role('paragraph') })
export class ParagraphHarness extends ComponentHarness {
  async isMarked(): Promise<boolean> {
    return (await this.self.attribute('data-jig-highlight')) !== null
  }
}
