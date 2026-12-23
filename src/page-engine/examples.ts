import type { PageDocument } from './document';
export const minimalExample: PageDocument = {
  schemaVersion: 1,
  business: { name: 'Studio Ruchu — przykład', summary: 'Demonstracyjna oferta treningu indywidualnego. Dane syntetyczne do odbioru silnika.' },
  services: [{ name: 'Trening indywidualny', description: 'Przykładowy opis usługi ustalanej wspólnie z prowadzącym.' }],
  hero: { asset: 'demo-gym-v1', alt: 'Sala treningowa — zdjęcie demonstracyjne' },
  contact: { email: 'kontakt@example.test' },
  appearance: { variant: 'reference', color: 'energy' },
};
export const fullExample: PageDocument = {
  ...minimalExample,
  about: 'To syntetyczny przykład pełnego dokumentu. Nie przedstawia prawdziwej firmy ani jej osiągnięć.',
  gallery: [{ asset: 'demo-gym-v1', alt: 'Wyposażenie sali — materiał demonstracyjny' }],
  pricing: [{ serviceIndex: 0, amount: 15000, currency: 'PLN', unit: 'spotkanie' }],
  contact: { ...minimalExample.contact, phone: '+48 000 000 000', website: 'https://example.test/', area: 'Obszar demonstracyjny' },
};
