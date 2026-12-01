#!/usr/bin/env node
// jig-design-system <dist> [--out design-system] [--title Name]
import { parseArgs } from 'node:util'
import { exportDesignSystem } from '../dist/index.js'

const { values, positionals } = parseArgs({
  allowPositionals: true,
  options: {
    out: { type: 'string', default: 'design-system' },
    title: { type: 'string' },
    help: { type: 'boolean', short: 'h', default: false },
  },
})

if (values.help || positionals.length !== 1) {
  console.log(`Usage: jig-design-system <dist> [options]

Exports the stories and the CSS tokens of a Jig static build as a design system for Claude
(<out>/project/), and writes one page with every story (<out>/kitchen-sink.html).

  <dist>            the folder of the build, for example dist-jig
  --out <folder>    where to write (default: design-system)
  --title <name>    the name of the design system (default: the title of the Jig page)`)
  process.exit(values.help ? 0 : 2)
}

const mark = { exported: '✓', docs: '-', failed: '✗' }
const report = await exportDesignSystem({
  dist: positionals[0],
  out: values.out,
  ...(values.title ? { title: values.title } : {}),
  onStory(story, status) {
    console.log(`${mark[status]} ${status.padEnd(8)} ${story}`)
  },
})

console.log(
  `\n${report.exported.length} stories in ${report.components} components, ${report.tokens} tokens, ` +
    `${report.failed.length} failed. ${report.notExported.length} items not exported (see README.md).`,
)
console.log(`Wrote ${values.out}/project/ and ${values.out}/kitchen-sink.html`)
