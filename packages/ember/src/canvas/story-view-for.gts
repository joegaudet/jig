import type { TOC } from '@ember/component/template-only'
import type { StoryRunner } from './runner.ts'
import StoryView from './story-view.gts'

/**
 * A component that shows the runner's story and takes no args. A test in a `.ts` file
 * renders it: `await render(storyViewFor(runner))`.
 */
export function storyViewFor(runner: StoryRunner): TOC<{ Args: Record<string, never> }> {
  return <template><StoryView @runner={{runner}} /></template>
}
