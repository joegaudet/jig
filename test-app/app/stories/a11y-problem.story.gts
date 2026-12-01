export const story = {
  name: 'Examples/Accessibility problem',
  parameters: { snapshot: { skip: true } },
}

// An icon button with no name, and an image with no alt text: the A11y panel lists both.
export const template = <template>
  <button type="button" data-testid="nameless"><svg width="16" height="16" aria-hidden="true"><circle cx="8" cy="8" r="6" /></svg></button>
  <img src="data:image/gif;base64,R0lGODlhAQABAAAAACw=" width="1" height="1" />
</template>
