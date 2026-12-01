/** A canvas size in the toolbar. */
export interface Viewport {
  id: string
  name: string
  width: number
  height: number
}

/** A canvas background in the toolbar. `value` is a CSS color. */
export interface Background {
  id: string
  name: string
  value: string
}

export const defaultViewports: Viewport[] = [
  { id: 'phone', name: 'Phone', width: 390, height: 844 },
  { id: 'tablet', name: 'Tablet', width: 820, height: 1180 },
  { id: 'desktop', name: 'Desktop', width: 1440, height: 900 },
]

export const defaultBackgrounds: Background[] = [
  { id: 'light', name: 'Light', value: '#ffffff' },
  { id: 'gray', name: 'Gray', value: '#eef1f5' },
  { id: 'dark', name: 'Dark', value: '#0f172a' },
]

/** The themes of the app in the canvas. The canvas sets `data-theme` on `<html>`. */
export const defaultThemes = ['light', 'dark']
