---
'@jig-ts/ember': minor
'@jig-ts/core': patch
---

The shell looks like the Jig landing page: Inter, a dark sidebar with the Jig mark, folder
names in the style of the page's eyebrows, and 8px corners. New `--jig-sidebar-*` tokens set
the sidebar colours. Jig gives the page the Jig mark as its favicon when the page has no icon
(`addFavicon`). The phase badge is green again only when the story is ready. A control's value
type now comes from its `type`, so an action can write a new value back.
