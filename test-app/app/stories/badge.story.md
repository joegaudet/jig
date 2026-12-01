---
name: Markdown/Badge
controls:
  label: { type: string, label: Label, defaultValue: New }
  tone: { type: select, label: Tone, defaultValue: info, options: [info, warn] }
  count: { type: number, label: Count, defaultValue: 3, min: 0, max: 99 }
actions: [onDismiss]
---

A **badge** marks an item with a short word and a count. This story is a `*.story.md` file:
the front matter holds the controls, the `gts` fence is the template, and this text is its
docs.

```gts
import { on } from '@ember/modifier'

<template>
  <span class="badge" data-testid="badge" data-tone={{story.props.tone}}>
    {{story.props.label}} ({{story.props.count}})
    <button type="button" aria-label="Dismiss" {{on "click" story.actions.onDismiss}}>×</button>
  </span>
</template>
```

The Dismiss button sends the `onDismiss` action.
