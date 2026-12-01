import { tracked } from '@glimmer/tracking'
import type { ArgsOf, ControlDefinitions } from '@jig-ts/core'

class Cell {
  @tracked value: unknown
  constructor(value: unknown) {
    this.value = value
  }
}

/** The args of a story, with the controls that edit them. */
export type StoryPropsOf<T extends ControlDefinitions> = ArgsOf<T> & { readonly __controls: T }

/**
 * The args of a story: one reactive value for each control. The template reads
 * `story.props.label`; the Controls panel writes it.
 *
 *     props: createStoryProps({
 *       label: { type: 'string', label: 'Label', defaultValue: 'Save' },
 *     })
 */
export function createStoryProps<const T extends ControlDefinitions>(controls: T): StoryPropsOf<T> {
  const props = {}
  for (const [name, control] of Object.entries(controls)) {
    const cell = new Cell(control.defaultValue)
    Object.defineProperty(props, name, {
      enumerable: true,
      get: () => cell.value,
      set: (value: unknown) => {
        cell.value = value
      },
    })
  }
  Object.defineProperty(props, '__controls', { value: controls })
  return props as StoryPropsOf<T>
}
