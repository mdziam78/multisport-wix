// Closed, trusted catalog shared by schema, renderer and dashboard controls.
// Color values never come from a document, form or user-provided CSS.
export const powerPalettes = {
  lime: { name: 'Limonka', accent: '#c5f82a', ink: '#171717', highlight: '#c5f82a' },
  blue: { name: 'Niebieski', accent: '#168ce3', ink: '#081522', highlight: '#65bcff' },
  violet: { name: 'Fiolet', accent: '#aa85e9', ink: '#171126', highlight: '#c5a5ff' },
  coral: { name: 'Koral', accent: '#ff7468', ink: '#23100e', highlight: '#ff9389' },
  graphite: { name: 'Grafit', accent: '#374151', ink: '#ffffff', highlight: '#cdd6e2' },
};
export const availableTemplates = [{ id: 'power', name: 'POWER', palettes: Object.keys(powerPalettes) }];
export function isPowerPalette(value) {
  return typeof value === 'string' && Object.hasOwn(powerPalettes, value);
}
