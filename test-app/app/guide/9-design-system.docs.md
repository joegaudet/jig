---
title: Guide/Export a design system
order: 9
---

`jig-design-system` exports the stories and the CSS tokens of a Jig static build as a design
system for Claude. The same run writes a kitchen sink: one HTML page with every story.

## Run the command

The command is in `@jig-ts/snapshot`, with `jig-snapshot`. It needs `playwright` and its
Chromium.

```bash
JIG_BUILD=1 vite build                    # the static build, in dist-jig/
npx jig-design-system dist-jig            # writes design-system/
npx jig-design-system dist-jig --out ds --title "Acme UI"
```

The command opens the canvas of each story alone in Chromium, and takes the HTML of the story
when it is ready. A story that fails is not exported, and the README lists it. Docs pages and
guide pages give text only.

## The files

The command writes `project/`, in the format of Claude's Design System artifacts:

| File                                     | What it holds                                                                        |
| ---------------------------------------- | ------------------------------------------------------------------------------------ |
| `project/README.md`                      | The brand book: the name, how to use the tokens, the components, and "Not exported". |
| `project/tokens.json`                    | The colours (one value for each theme), spacing, radius, shadows and type.           |
| `project/components/bundle.css`          | The CSS of the app, without the token values and Jig's own rules.                    |
| `project/components/<Name>/preview.html` | The stories of one story folder, as static HTML.                                     |
| `project/components/<Name>/README.md`    | Its summary (the first sentence of its docs), its stories and its controls.          |
| `project/components/Cover/preview.html`  | The cover: the identity colours and the name.                                        |
| `project/design-system.json`             | The index. The command writes it last.                                               |

Each story folder is one component: `Joinery/Button/Primary` and `Joinery/Button/Ghost` are
in `Button`. A story directly in a top folder, such as `UI/Counter`, is a component of its own.
The group of a component is the folder above it.

The tokens come from the custom properties on `:root`. A colour that is `var(--other)` is an
alias of the other colour. The themes come from the `themes` of `startJig`: the command sets
each theme on the canvas as the toolbar does, then tries the `.dark` class and the dark colour
scheme. A theme that changes no value is not exported. A value that the format does not take,
such as `color-mix()`, is in "Not exported".

## Give it to Claude

The `project/` folder is the design system. Ask Claude Code to publish it as a Design System
artifact, for example: "Publish design-system/project as a Design System artifact". Claude
reads the README first, and uses the tokens by name. The previews are static renditions:
Claude sees the HTML and the classes, not the Ember components.

## The kitchen sink

`kitchen-sink.html` is next to `project/`. It is one file with the CSS in it, so it opens from
the file system with no server. It shows every exported story, grouped by folder, with a table
of contents. If the app has more than one theme, a switch changes the theme.
