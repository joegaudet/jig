#!/usr/bin/env node
import { init } from './index.js'

const [command] = process.argv.slice(2)
if (command !== 'init') {
  console.log(`Usage: jig init

Adds Jig to the Ember app in this folder (Embroider and Vite): the Jig page and its entry in
jig/, a first story, the Vite plugin, two scripts and the dependencies. Safe to run again.

Screenshots: npx jig-snapshot dist-jig (from @jig-ts/snapshot).
Agent skill: npx jig-skills (from @jig-ts/skills).`)
  process.exit(command === undefined || command === '--help' || command === '-h' ? 0 : 2)
}

try {
  const report = init(process.cwd())
  for (const file of report.written) console.log(`✓ ${file}`)
  if (report.written.length === 0) console.log('Jig is there already: nothing to change.')
  for (const step of report.manual) console.log(`! ${step}`)
  const run = `${report.install.split(' ')[0]} run jig`
  console.log(`\nNext:\n  ${report.install}\n  ${run}      # opens /jig/ on the dev server`)
} catch (error) {
  console.error(`✗ ${error instanceof Error ? error.message : String(error)}`)
  process.exit(1)
}
