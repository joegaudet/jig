---
'@jig-ts/vite': minor
'@jig-ts/ember': minor
'@jig-ts/core': minor
'@jig-ts/cli': patch
'@jig-ts/skills': patch
---

Markdown pages are templates, and stories can be markdown. A `*.docs.md` page can use
components and Handlebars, `<Story @name="..." />` to show a live story, and fences marked
`live` that render their template and show their code. A `*.story.md` file is a story: the
front matter holds the name, controls, actions and parameters, the first `gts` fence is the
template, and the text around it is the story's docs.
