import type { Machine } from '@switchyard-ts/core'
import type { MachineView, RegisteredStory } from '@jig-ts/core'
import type { JigPlugin } from '../plugin.ts'
import type { StoryRunner } from './runner.ts'

type AnyMachine = Machine<unknown>
type MachineClass = { toConfig(): unknown }

/** Events that a person cannot send: the machine takes them by itself. */
const INTERNAL = /^(always|after |done: |error: )/

const charts = new WeakMap<object, Promise<{ svg: string; events: string[] }>>()

/** The chart and the event names of a machine class. The graph package loads on first use. */
function chartOf(machine: AnyMachine) {
  const Class = machine.constructor as unknown as MachineClass
  let chart = charts.get(Class)
  if (!chart) {
    chart = import('@switchyard-ts/graph').then(async ({ toGraph, toSvg }) => {
      const graph = toGraph(Class as never)
      const events = [...new Set(graph.transitions.map(t => t.event))].filter(
        e => !INTERNAL.test(e),
      )
      return { svg: await toSvg(graph), events }
    })
    charts.set(Class, chart)
  }
  return chart
}

async function viewOf(name: string, machine: AnyMachine): Promise<MachineView> {
  const { svg, events } = await chartOf(machine)
  return {
    name,
    configuration: machine.snapshot().configuration,
    events: events.filter(event => machine.can[event]),
    svg,
  }
}

interface Attached {
  run: number
  machines: Record<string, AnyMachine>
  off: (() => void)[]
}

/**
 * The canvas side of the Machines panel. A story names its machines in `machines`; after each
 * render the plugin reports their state, and reports again after each transition.
 */
export function machinesPlugin(): JigPlugin {
  const attached = new WeakMap<StoryRunner, Attached>()

  const report = async (runner: StoryRunner, state: Attached) => {
    const machines = await Promise.all(
      Object.entries(state.machines).map(([name, machine]) => viewOf(name, machine)),
    )
    if (attached.get(runner) === state) runner.report({ type: 'machines', machines })
  }

  return {
    name: 'machines',
    args(_args, story: RegisteredStory, runner) {
      if (attached.get(runner)?.run === runner.run) return
      for (const off of attached.get(runner)?.off ?? []) off()
      const machines = (story.module.story.machines?.(runner.context) ?? {}) as Record<
        string,
        AnyMachine
      >
      const state: Attached = { run: runner.run, machines, off: [] }
      attached.set(runner, state)
      for (const machine of Object.values(machines)) {
        state.off.push(machine.subscribe(() => void report(runner, state)))
      }
      void report(runner, state)
    },
    canvas(runner) {
      return message => {
        if (message.type !== 'machine:send') return
        attached.get(runner)?.machines[message.machine]?.send(message.event)
      }
    },
  }
}
