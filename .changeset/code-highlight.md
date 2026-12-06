---
'@jig-ts/core': minor
'@jig-ts/ember': minor
'@jig-ts/vite': minor
---

Code has colours. The Source panel, the source of each story on a docs page, and each fence of a
markdown page show highlighted code in the light and the dark theme. The Vite plugin highlights
the code with Shiki in Node when it builds a module, so the browser gets HTML and no
highlighter. A story module gets `__jigSourceHtml` next to `__jigSource`. The plugin gives each
token the class of its kind, and the new `--jig-code-*` tokens of the shell set the colours.
Each colour has a contrast of 4.5:1 or more. With an older Vite plugin, the Source panel shows
the text with no colour, as before.
