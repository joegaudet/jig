import { tid } from './test-id.ts'
import Component from '@glimmer/component'
import { on } from '@ember/modifier'
import { send } from '@switchyard-ts/ember'
import { Form } from '@ember-formwright/ember'
import type { Control } from '@jig-ts/core'
import type { ShellController } from './controller.ts'

interface Signature {
  Args: { jig: ShellController }
}

/** The Formwright control for each kind of Jig control. */
const CONTROL = {
  string: 'text',
  number: 'number',
  boolean: 'checkbox',
  select: 'select',
  date: 'date',
} as const

const array = <T,>(...items: T[]) => items

interface Field {
  name: string
  control: (typeof CONTROL)[keyof typeof CONTROL] | 'textarea'
  definition: Control
  options: readonly string[] | undefined
}

/** One Formwright field for each control of the story. A change goes to the shell machine. */
export default class ControlsPanel extends Component<Signature> {
  get fields(): Field[] {
    return Object.entries(this.args.jig.m.current?.controls ?? {}).map(([name, definition]) => ({
      name,
      definition,
      control: definition.type === 'string' && definition.multiline ? 'textarea' : CONTROL[definition.type],
      options: definition.type === 'select' ? definition.options : undefined,
    }))
  }

  /**
   * The form's model: each property reads the machine's args and writes through `setArg`, so
   * the machine stays the one place that holds the values.
   */
  get model(): Record<string, unknown> {
    const { jig } = this.args
    const model = {}
    for (const { name } of this.fields) {
      Object.defineProperty(model, name, {
        enumerable: true,
        get: () => jig.m.args[name],
        set: (value: unknown) => jig.machine.setArg(name, value),
      })
    }
    return model
  }

  <template>
    {{#if this.fields.length}}
      <div class="jig-controls" data-jig-controls {{tid "jig-controls"}}>
        <div class="jig-controls__head">
          <span>{{@jig.t "controls.name"}}</span>
          <span>{{@jig.t "controls.control"}}</span>
          <button type="button" class="jig-button" {{on "click" (send @jig.machine "resetArgs")}}>
            {{@jig.t "controls.reset"}}
          </button>
        </div>
        {{! The story name keys the form: a new story gets a new form. }}
        {{#each (array @jig.m.selected) key="@identity"}}
          <Form @model={{this.model}} @name="jig-controls" @resetOnDestroy={{false}} as |f|>
            {{#each this.fields key="name" as |field|}}
              <f.Field
                @for={{field.name}}
                @control={{field.control}}
                @label={{field.definition.label}}
                @hint={{field.definition.description}}
                @options={{field.options}}
              />
            {{/each}}
          </Form>
        {{/each}}
      </div>
    {{else}}
      <p class="jig-empty">{{@jig.t "controls.none"}}</p>
    {{/if}}
  </template>
}
