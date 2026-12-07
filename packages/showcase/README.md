# @jig-ts/showcase

A [Jig](https://ember-workbench.dev/jig/) story that plays itself, in any web page: a landing page,
a blog post, a design review. The story's play function runs in a loop, at a pace that a
person can follow, with a caption for each step and a cursor. With reduced motion, it plays
once.

```html
<script type="module" src="https://unpkg.com/@jig-ts/showcase"></script>

<jig-showcase
  src="https://example.com/jig/"
  story="UI/Counter/Adds twice"
  title="The counter adds its step"
  style="height: 240px"
></jig-showcase>
```

- `src`: the URL of a Jig static build.
- `story`: the story name. `args`: JSON values for its controls.
- `title`: the name of the frame for assistive technology.
