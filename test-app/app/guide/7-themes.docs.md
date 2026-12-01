---
title: Guide/Themes and translation
order: 7
---

## The shell

The shell uses `--jig-*` custom properties. Set them on `:root` to give it your brand:
`--jig-accent`, `--jig-accent-fg`, `--jig-bg`, `--jig-fg`, `--jig-border` and others. The
**Jig** menu in the toolbar selects the light, dark or system theme of the shell.

These tokens set the details of the shell. The sidebar tokens and `--jig-motion` have one
value for the two themes. The other tokens have a light and a dark value. `--jig-radius` sets
every corner: a pill is `--jig-radius` times 999, so `--jig-radius: 0` makes all corners square.

| Token                       | What it sets                                               |
| --------------------------- | ---------------------------------------------------------- |
| `--jig-accent-soft`         | A light tint of the accent: the count on the selected tab. |
| `--jig-border-strong`       | The border of a control. It is darker than the hairlines.  |
| `--jig-hover`               | The fill of an item under the pointer.                     |
| `--jig-stage-dot`           | The dots of the grid behind the canvas.                    |
| `--jig-shadow`              | The shadow of the sized canvas and of the welcome icon.    |
| `--jig-motion`              | The time of a hover change. It is `0s` for reduced motion. |
| `--jig-sidebar-hover`       | The fill of a sidebar item under the pointer.              |
| `--jig-sidebar-selected-bg` | The fill of the selected story in the sidebar.             |
| `--jig-sidebar-selected-fg` | The text of the selected story in the sidebar.             |
| `--jig-sidebar-guide`       | The lines that show the levels of the tree.                |

Press `/` to move the focus to the filter field of the sidebar.

## The canvas

The toolbar sets the theme of your app (`data-theme` on `<html>`), the canvas background,
a grid and the canvas size. `themes`, `backgrounds` and `viewports` in `startJig` change the
lists. The shell styles never reach the canvas: it is your app, with your styles only.

## Translation

`messages` in `startJig` replaces any string of the shell, by key:

```ts
startJig({ …, messages: { 'sidebar.filter': 'Filtrer les histoires' } })
```

The keys are in `defaultMessages` from `@jig-ts/ember`.
