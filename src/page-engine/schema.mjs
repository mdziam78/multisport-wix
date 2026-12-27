// Canonical business schema. Both PostgreSQL and standalone JS are generated
// from this module; no runtime compilation/eval on Cloudflare Workers.
import { powerPalettes, balancePalettes, elitePalettes } from './appearance.mjs';
export const mediaManifest = {
  version: 1,
  assets: { 'demo-gym-v1': { src: '/page-engine-media/gym.jpg', width: 1200, height: 800 } },
};
const text = (max, min = 1) => ({ type: 'string', minLength: min, maxLength: max,
  ...(min ? { pattern: '[^\\u0009-\\u000d\\u0020\\u0085\\u00a0\\u1680\\u2000-\\u200a\\u2028\\u2029\\u202f\\u205f\\u3000\\ufeff]' } : {}), not: { pattern: '[\\u0000-\\u0008\\u000b\\u000c\\u000e-\\u001f\\u007f]' } });
const object = (properties, required = Object.keys(properties)) => ({ type: 'object', additionalProperties: false, properties, required });
const mediaAsset = { type: 'string', pattern: '^(demo-gym-v1|media:[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12})$' };
const image = object({ asset: mediaAsset, alt: text(200) });
const referenceAppearance = object({ variant: { const: 'reference' }, color: { const: 'energy' } });
const powerAppearance = object({ variant: { const: 'power' }, color: { enum: Object.keys(powerPalettes) } });
const balanceAppearance = object({ variant: { const: 'balance' }, color: { enum: Object.keys(balancePalettes) } });
const eliteAppearance = object({ variant: { const: 'elite' }, color: { enum: Object.keys(elitePalettes) } });
export const publishedSchema = {
  $schema: 'http://json-schema.org/draft-07/schema#',
  ...object({
    schemaVersion: { const: 1 },
    business: object({ name: text(100), summary: text(500) }),
    about: text(3000, 0),
    services: { type: 'array', minItems: 1, maxItems: 6, items: object({ name: text(100), description: text(1000) }) },
    hero: image,
    logo: object({ asset: mediaAsset, alt: text(200, 0) }),
    gallery: { type: 'array', maxItems: 6, items: image },
    contact: { ...object({
      email: { ...text(254), pattern: '^[A-Za-z0-9.!#$%&\x27*+/=?^_`{|}~-]+@[A-Za-z0-9](?:[A-Za-z0-9-]*[A-Za-z0-9])?(?:\\.[A-Za-z0-9](?:[A-Za-z0-9-]*[A-Za-z0-9])?)+$' },
      phone: { ...text(32), pattern: '^\\+?[0-9][0-9 ()-]{4,30}[0-9]$' },
      // Conservative RFC3986 ASCII subset. No userinfo, escapes in authority,
      // backslash, whitespace or controls; URL never fetched by the server.
      website: { ...text(2048), pattern: '^https://[A-Za-z0-9](?:[A-Za-z0-9-]*[A-Za-z0-9])?(?:\\.[A-Za-z0-9](?:[A-Za-z0-9-]*[A-Za-z0-9])?)+(?:/[A-Za-z0-9._~!$&\x27()*+,;=:@%/?#-]*)?$' },
      area: text(300, 0),
    }, []), anyOf: [{ required: ['email'] }, { required: ['phone'] }, { required: ['website'] }] },
    pricing: { type: 'array', maxItems: 6, items: object({ serviceIndex: { type: 'integer', minimum: 0, maximum: 5 }, amount: { type: 'integer', minimum: 0, maximum: 100000000 }, currency: { const: 'PLN' }, unit: text(50, 0) }, ['serviceIndex', 'amount', 'currency']) },
    appearance: { anyOf: [referenceAppearance, powerAppearance, balanceAppearance, eliteAppearance] },
  }, ['schemaVersion', 'business', 'services', 'hero', 'contact', 'appearance']),
};
function partial(schema) {
  if (Array.isArray(schema)) return schema.map(partial);
  if (!schema || typeof schema !== 'object') return schema;
  return Object.fromEntries(Object.entries(schema).filter(([k]) => !['required', 'minItems', 'anyOf'].includes(k)).map(([k,v])=>[k,partial(v)]));
}
export const draftSchema = partial(publishedSchema);
// Partial documents keep valid variant/palette pairs. Empty appearance remains
// a valid incomplete draft; unlike published documents it need not have both fields.
draftSchema.properties.appearance = { anyOf: [partial(referenceAppearance), partial(powerAppearance), partial(balanceAppearance), partial(eliteAppearance)] };
