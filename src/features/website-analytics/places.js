const COUNTRY_ALIASES = {
  'united states of america': 'US',
  'united kingdom of great britain and northern ireland': 'GB',
  'russian federation': 'RU',
  'korea (republic of)': 'KR',
  'republic of korea': 'KR',
  'viet nam': 'VN',
  'iran (islamic republic of)': 'IR',
  'taiwan (province of china)': 'TW',
  'netherlands (kingdom of the)': 'NL',
  'tanzania, united republic of': 'TZ',
  'bolivia (plurinational state of)': 'BO',
  'venezuela (bolivarian republic of)': 'VE',
  czechia: 'CZ',
  turkiye: 'TR',
};

let countryCodes;
export const countryCodeOf = name => {
  if (!countryCodes) {
    countryCodes = new Map();
    try {
      const names = new Intl.DisplayNames(['en'], { type: 'region' });
      const letters = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ';
      for (const first of letters) {
        for (const second of letters) {
          const regionCode = `${first}${second}`;
          const regionName = names.of(regionCode);
          if (regionName && regionName !== regionCode) {
            countryCodes.set(regionName.toLowerCase(), regionCode);
          }
        }
      }
    } catch {
      // Intl.DisplayNames unsupported: flags fall back to the globe icon.
    }
  }
  const key = String(name).toLowerCase();
  return COUNTRY_ALIASES[key] || countryCodes.get(key) || null;
};

const PLACE_PARENTS = { region: ['country'], city: ['country', 'region'] };
const UNKNOWN_PLACE = new Set(['', '(none)', 'Unknown']);

export const placeParents = (dimension, row) =>
  (PLACE_PARENTS[dimension] || [])
    .map(field => row?.[field])
    .filter(name => name != null && !UNKNOWN_PLACE.has(name));

export const breakdownRowKey = row => [row.country, row.region, row.value].join('|');
