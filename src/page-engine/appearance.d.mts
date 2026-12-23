type Palette = { name: string; accent: string; ink: string; highlight: string };
export const powerPalettes: Record<'lime' | 'blue' | 'violet' | 'coral' | 'graphite', Palette>;
export type PowerPalette = keyof typeof powerPalettes;
export const availableTemplates: { id: 'power'; name: string; palettes: PowerPalette[] }[];
export function isPowerPalette(value: unknown): value is PowerPalette;
