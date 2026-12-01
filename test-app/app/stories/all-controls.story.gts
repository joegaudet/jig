import { createStoryProps } from '@jig-ts/ember'

export const story = {
  name: 'Examples/All controls',
  props: createStoryProps({
    text: { type: 'string', label: 'Text', defaultValue: 'Hello' },
    notes: { type: 'string', label: 'Notes', defaultValue: 'Two\nlines', multiline: true },
    count: { type: 'number', label: 'Count', defaultValue: 3, min: 0, max: 99 },
    on: { type: 'boolean', label: 'On', defaultValue: true },
    tone: { type: 'select', label: 'Tone', defaultValue: 'calm', options: ['calm', 'loud'] },
    due: { type: 'date', label: 'Due', defaultValue: '2026-12-01', description: 'An ISO date.' },
  }),
}

export const template = <template>
  <dl>
    <dt>Text</dt><dd data-testid="text">{{story.props.text}}</dd>
    <dt>Notes</dt><dd><pre>{{story.props.notes}}</pre></dd>
    <dt>Count</dt><dd data-testid="count">{{story.props.count}}</dd>
    <dt>On</dt><dd data-testid="on">{{if story.props.on "yes" "no"}}</dd>
    <dt>Tone</dt><dd>{{story.props.tone}}</dd>
    <dt>Due</dt><dd>{{story.props.due}}</dd>
  </dl>
</template>
