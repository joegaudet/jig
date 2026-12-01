/** The Jig page. `vite` serves it at /jig/; `JIG_BUILD=1 vite build` makes a static site from it. */
export const page = `<!doctype html>
<!-- The Jig page. \`vite\` serves it at /jig/; \`JIG_BUILD=1 vite build\` makes a static site from it. -->
<html lang="en">
  <head>
    <meta charset="utf-8" />
    <title>Jig</title>
    <meta name="viewport" content="width=device-width, initial-scale=1" />

    {{content-for "head"}}

    <link integrity="" rel="stylesheet" href="/@embroider/virtual/vendor.css" />
    <link integrity="" rel="stylesheet" href="/@embroider/virtual/app.css" />

    {{content-for "head-footer"}}
  </head>
  <body>
    {{content-for "body"}}

    <script src="/@embroider/virtual/vendor.js"></script>
    <script type="module" src="/jig/main.ts"></script>

    {{content-for "body-footer"}}
  </body>
</html>
`

/** The entry of the Jig page. It is outside app/, so the app does not load it. */
export const main = (app: string) => `import compatModules from '@embroider/virtual/compat-modules'
import { startJig } from '@jig-ts/ember'
import App from '${app}/app'
import config from '${app}/config/environment'

void startJig({
  App,
  config,
  modules: compatModules,
  stories: import.meta.glob('../app/**/*.story.{gts,md}', { eager: true }),
  docs: import.meta.glob('../app/**/*.docs.md', { eager: true }),
  // Requests that a story must not send: mock them in the story's setup.
  block: [/^\\/api\\//],
})
`

export const welcome = `import { createStoryActions, createStoryProps } from '@jig-ts/ember'
import { on } from '@ember/modifier'

// Your first story. Import one of your components in place of the button, and pass it the
// props and actions. Each story file needs \`story\` (with a name) and \`template\`.
export const story = {
  name: 'Welcome',
  props: createStoryProps({
    label: { type: 'string', label: 'Label', defaultValue: 'Hello, Jig' },
  }),
  actions: createStoryActions({
    onClick: () => 'clicked',
  }),
}

export const template = <template>
  <button type="button" {{on "click" story.actions.onClick}}>{{story.props.label}}</button>
</template>
`
