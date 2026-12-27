// Closed, trusted catalog shared by schema, renderer and dashboard controls.
// Color values never come from a document, form or user-provided CSS.
export const powerPalettes = {
  lime: { name: 'Limonka', accent: '#c5f82a', ink: '#171717', highlight: '#c5f82a' },
  blue: { name: 'Niebieski', accent: '#168ce3', ink: '#081522', highlight: '#65bcff' },
  violet: { name: 'Fiolet', accent: '#aa85e9', ink: '#171126', highlight: '#c5a5ff' },
  coral: { name: 'Koral', accent: '#ff7468', ink: '#23100e', highlight: '#ff9389' },
  graphite: { name: 'Grafit', accent: '#374151', ink: '#ffffff', highlight: '#cdd6e2' },
};
export const balancePalettes = {
  sage: { name: 'Szałwia', accent: '#53745a', ink: '#ffffff', highlight: '#3d6046' },
  teal: { name: 'Morski', accent: '#236e70', ink: '#ffffff', highlight: '#236e70' },
  lavender: { name: 'Lawenda', accent: '#7459a6', ink: '#ffffff', highlight: '#654b91' },
  terracotta: { name: 'Terakota', accent: '#a44d35', ink: '#ffffff', highlight: '#a44d35' },
  navy: { name: 'Granat', accent: '#34465d', ink: '#ffffff', highlight: '#34465d' },
};
export const elitePalettes = {
  gold: { name: 'Złoto', accent: '#d4b77a', ink: '#21190e', highlight: '#e5cb94' },
  sky: { name: 'Błękit', accent: '#79b5e0', ink: '#101f32', highlight: '#a2d0f1' },
  burgundy: { name: 'Bordo', accent: '#a44962', ink: '#ffffff', highlight: '#f0a3b8' },
  emerald: { name: 'Szmaragd', accent: '#397d66', ink: '#ffffff', highlight: '#91d7b6' },
  ivory: { name: 'Kość słoniowa', accent: '#eee7d7', ink: '#1d242c', highlight: '#eee7d7' },
};
export const availableTemplates = [
  { id: 'power', name: 'POWER', palettes: Object.keys(powerPalettes), defaultPalette: 'lime' },
  { id: 'balance', name: 'BALANCE', palettes: Object.keys(balancePalettes), defaultPalette: 'sage' },
  { id: 'elite', name: 'ELITE', palettes: Object.keys(elitePalettes), defaultPalette: 'gold' },
];
export function isElitePalette(value) {
  return typeof value === 'string' && Object.hasOwn(elitePalettes, value);
}
export function isBalancePalette(value) {
  return typeof value === 'string' && Object.hasOwn(balancePalettes, value);
}
export function isAppearance(variant, color) {
  return (variant === 'power' && isPowerPalette(color)) || (variant === 'balance' && isBalancePalette(color)) || (variant === 'elite' && isElitePalette(color));
}
export function isPowerPalette(value) {
  return typeof value === 'string' && Object.hasOwn(powerPalettes, value);
}
