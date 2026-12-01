---
title: Guide/Accessibility
order: 6
---

Jig checks your stories with axe-core, and its own shell works with a keyboard and a screen
reader.

## The shell

| Part     | What Jig renders                                                                                   |
| -------- | -------------------------------------------------------------------------------------------------- |
| Sidebar  | A `<nav>` with links. The selected story has `aria-current="page"`. Up and down select stories.    |
| Folders  | Native `<details>` elements.                                                                       |
| Panels   | The ARIA tabs pattern: `role="tablist"`, left and right move between tabs, each panel is labelled. |
| Resize   | The handle is a `role="separator"`. Up and down change its size.                                   |
| Status   | The phase of the story is a `role="status"`. A failed story is a `role="alert"`.                   |
| Canvas   | The iframe has a title.                                                                            |
| Contrast | Text on the accent colour passes 4.5:1, in light and dark themes.                                  |

Every string of the shell goes through `messages`, so a translation also changes the
accessible names.

## The Accessibility panel

axe-core checks the story when it is ready, after its play function, and after each change
of a control or a toolbar value. Point at a problem, and Jig marks the element in the canvas.
Page-level rules (landmarks, a level-one heading) are off: a story is a part of a page.
`parameters: { a11y: { disable: true } }` turns the check off for one story.

## What a check cannot find

axe finds some problems only. It cannot tell if a label is clear, if the focus order makes
sense, or if a screen reader says the right thing at the right time. Test with a keyboard and
with a screen reader too. A play function can test the focus order through a harness.

## The showcase

With reduced motion, `<jig-showcase>` plays its story one time, with no moving cursor, and
stops. Its captions are `aria-hidden`: the story itself is the content.
