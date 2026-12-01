---
title: Markdown
---

This page is a template. Components and Handlebars work in the text, and `<Story>` puts a
live story in the page:

```gts imports
import DemoButton from 'test-app/components/demo-button'
```

<Story @name="Markdown/Badge" />

## A live block

A fence marked `live` renders its template, then shows its code. Other code, such as
`{{story.props.label}}` here, is only text.

```gts live
<DemoButton @size="sm">Live button</DemoButton>
```
