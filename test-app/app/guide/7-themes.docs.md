---
title: Guide/Themes and translation
order: 7
---

## The shell

The shell uses `--jig-*` custom properties. Set them on `:root` to give it your brand:
`--jig-accent`, `--jig-accent-fg`, `--jig-bg`, `--jig-fg`, `--jig-border` and others. The
**Jig** menu in the toolbar selects the light, dark or system theme of the shell.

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
