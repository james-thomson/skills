/**
 * One place for every colour, font and size the explainers use.
 *
 * Colours have fixed meanings across all videos, so viewers learn them once:
 *   structure (grey) · data (blue) · focus (orange) · added (green) · removed (red)
 */
export const colors = {
  background: '#14161b',
  panel: '#1e2129',
  panelRaised: '#262a34',
  border: '#3a3f4b',
  text: '#e6e8ec',
  muted: '#8b93a3',

  data: '#5aa9ff',
  focus: '#ff9f43',
  added: '#4cd07d',
  removed: '#ff5c6c',
} as const;

export const fonts = {
  code: 'JetBrains Mono, Fira Code, Consolas, monospace',
  ui: 'Inter, Segoe UI, Roboto, sans-serif',
} as const;

export const sizes = {
  code: 28,
  body: 30,
  title: 34,
  caption: 38,
  small: 22,
  radius: 14,
  stroke: 3,
};

/** Standard durations, so pacing feels consistent between videos. */
export const timing = {
  quick: 0.3,
  normal: 0.6,
  slow: 1.0,
  /** Pause after something important lands. */
  beat: 1.0,
};
