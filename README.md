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

> **Status: 0.x, not on npm yet.** The plan, and what changed while it was built, is in
> [the plan](https://joegaudet.com/jig/docs/prd/2026-12-01-jig-plan/index.html), in the
> [knowledge base](https://joegaudet.com/jig/docs/index.html).

```bash
npx @jig-ts/cli init   # in an Ember app on Embroider and Vite
npm run jig            # the dev server, at /jig/
```

| Package                                                                                                         | For                                                                |
| --------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------ |
| [`@jig-ts/ember`](packages/ember)                                                                               | The shell, the canvas, story helpers, docs pages                   |
| [`@jig-ts/vite`](packages/vite)                                                                                 | The Jig page on the dev server, the static build, story sources    |
| [`@jig-ts/core`](packages/core)                                                                                 | Controls, the registry, the Shell and Canvas machines (Switchyard) |
| [`@jig-ts/harnessed`](packages/harnessed)                                                                       | Play functions, harness states, shell harnesses, harnessed mocks   |
| [`@jig-ts/test`](packages/test)                                                                                 | One QUnit test for each story                                      |
| [`@jig-ts/snapshot`](packages/snapshot)                                                                         | `jig-snapshot`, `jig-design-system`: screenshots, a design system  |
| [`@jig-ts/showcase`](packages/showcase)                                                                         | `<jig-showcase>`: a story that plays itself, in any page           |
| [`@jig-ts/msw`](packages/msw), [`@jig-ts/mirage`](packages/mirage), [`@jig-ts/warp-drive`](packages/warp-drive) | Data for one story                                                 |
| [`@jig-ts/cli`](packages/cli)                                                                                   | `jig init`                                                         |
| [`@jig-ts/skills`](packages/skills)                                                                             | The story-authoring skill for coding agents                        |

Site and guide: **https://joegaudet.com/jig/**

Contributing: [CONTRIBUTING.md](CONTRIBUTING.md).

## With or without Veneer

[Veneer](https://joegaudet.com/veneer/), a distribution of Ember, is not released yet, and no
Veneer package is on npm. Jig does not need Veneer. It works the same in a stock Ember app, and
it does not depend on Veneer.

Veneer adds array and object literals to templates. A story can use them for the arguments of a
component.

Without Veneer (stock Ember):

```gts
import { array, hash } from '@ember/helper'
import { createStoryProps } from '@jig-ts/ember'
import UserList from 'my-app/components/user-list'

export const story = {
  name: 'UI/User list',
  props: createStoryProps({
    name: { type: 'string', label: 'Name', defaultValue: 'Ada' },
  }),
}

export const template = <template>
  <UserList
    @users={{array (hash name=story.props.name role="admin") (hash name="Grace" role="user")}}
  />
</template>
```

With Veneer:

<!-- prettier-ignore -->
```gts
import { createStoryProps } from '@jig-ts/ember'
import UserList from 'my-app/components/user-list'

export const story = {
  name: 'UI/User list',
  props: createStoryProps({
    name: { type: 'string', label: 'Name', defaultValue: 'Ada' },
  }),
}

export const template = <template>
  <UserList
    @users={{[
      { name: story.props.name, role: "admin" },
      { name: "Grace", role: "user" },
    ]}}
  />
</template>
```

Jig loads each story through the Vite config of the app. Put `veneerLiterals()` from
`@veneer-ts/compiler/vite` after `jig()`, and the plugin changes each `*.story.gts` file:

```js
// vite.config.mjs
import { veneerLiterals } from '@veneer-ts/compiler/vite'

export default defineConfig({
  plugins: [
    jig(),
    veneerLiterals(),
    classicEmberSupport(),
    ember(),
    babel({ babelHelpers: 'runtime', extensions }),
  ],
})
```

A manual check used this order, the static build (`JIG_BUILD=1 vite build`) and a test story.
The story rendered, a control changed a value in the literal, and the Source panel showed the
literal as written. The dev server, `*.story.md` stories and `@jig-ts/test` are not tested with
Veneer. Glint, Prettier and ember-template-lint do not know the literal syntax yet.

## License

MIT
