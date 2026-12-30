export const palettes = {
  dark: {
    canvas: '#101114',
    surface: '#202328',
    soft: '#16383F',
    border: '#343940',
    outline: '#6686A5',
    title: '#F8FAFC',
    body: '#D8E4F0',
    muted: '#ADC1D6',
    accent: '#39E5EF',
    action: '#1EE5F2',
    onAction: '#061326',
    danger: '#FDA4AF',
  },
  light: {
    canvas: '#F2F6FC',
    surface: '#FFFFFF',
    soft: '#DFEEFF',
    border: '#C8D9EC',
    outline: '#667F98',
    title: '#061326',
    body: '#243B54',
    muted: '#476078',
    accent: '#004DA8',
    action: '#005CC4',
    onAction: '#FFFFFF',
    danger: '#AB183D',
  },
};
export type Palette = typeof palettes.dark;
export const modes = ['device', 'light', 'dark'] as const;
export type Mode = (typeof modes)[number];
export function readMode(value: unknown): Mode {
  return value === 'light' || value === 'dark' ? value : 'device';
}
export function resolveMode(mode: Mode, device: string | null | undefined) {
  return mode === 'device' ? (device === 'dark' ? 'dark' : 'light') : mode;
}
