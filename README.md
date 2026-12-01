# jig

<img src="docs/logo.svg" width="64" height="64" alt="" align="right" />

A component workshop for Ember apps. Write `*.story.gts` files; Jig shows them in a shell with
a sidebar, an isolated canvas, controls and panels. The same stories run as tests.

```gts
import { createStoryProps } from '@jig-ts/ember'
import Button from 'my-app/components/button'

export const story = {
  name: 'UI/Button',
  props: createStoryProps({
    label: { type: 'string', label: 'Label', defaultValue: 'Save' },
    disabled: { type: 'boolean', label: 'Disabled', defaultValue: false },
  }),
}

export const template = <template>
  <Button disabled={{story.props.disabled}}>{{story.props.label}}</Button>
</template>
```

> **Status: 0.x.** The plan is in [JIG_PLAN.md](JIG_PLAN.md).

Site and guide: **https://joegaudet.com/jig/**

Contributing: [CONTRIBUTING.md](CONTRIBUTING.md).

## License

MIT
