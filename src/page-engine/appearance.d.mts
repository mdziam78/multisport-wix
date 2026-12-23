type Palette = { name: string; accent: string; ink: string; highlight: string };
export const powerPalettes: Record<'lime' | 'blue' | 'violet' | 'coral' | 'graphite', Palette>;
export type PowerPalette = keyof typeof powerPalettes;
export const balancePalettes: Record<'sage' | 'teal' | 'lavender' | 'terracotta' | 'navy', Palette>;
export type BalancePalette = keyof typeof balancePalettes;
export const availableTemplates: { id: 'power' | 'balance'; name: string; palettes: string[]; defaultPalette: string }[];
export function isBalancePalette(value: unknown): value is BalancePalette;
export function isAppearance(variant: unknown, color: unknown): boolean;
export function isPowerPalette(value: unknown): value is PowerPalette;
