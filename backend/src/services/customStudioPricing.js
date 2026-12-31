/**
 * Authoritative server-side pricing for Custom Studio configurations.
 * Never trusts client-provided prices or line totals.
 */

const BASE_PRICES_PAISE = {
  bracelet: 859800, // Charm Bolo Chain Gold Bracelet - 14KT Yellow Gold / 7 Inch (₹8,598)
  necklace: 1299900, // Default Custom Necklace Chain - 14KT Gold (₹12,999)
  ring: 1499900, // Default Custom Ring Setting - 14KT Gold (₹14,999)
};

const PURITY_MULTIPLIER = {
  '9KT': 0.85,
  '14KT': 1.0,
  '14K': 1.0,
  '18KT': 1.28,
  '18K': 1.28,
  '22KT': 1.55,
  '22K': 1.55,
};

// Default per-charm price when charm catalog IDs are validated server-side
const DEFAULT_CHARM_UNIT_PAISE = 249900; // ₹2,499 per charm

const MAX_CHARMS = {
  bracelet: 4,
  necklace: 5,
  ring: 0,
};

export function inferStudioType(title = '') {
  const lower = String(title || '').toLowerCase();
  if (lower.includes('necklace') || lower.includes('pendant')) return 'necklace';
  if (lower.includes('ring')) return 'ring';
  return 'bracelet';
}

export function normalizePurityKey(purity = '14KT') {
  return String(purity || '14KT').trim().toUpperCase();
}

export function computeCustomStudioPricePaise({
  studioType = 'bracelet',
  metalPurity = '14KT',
  charms = [],
}) {
  const type = BASE_PRICES_PAISE[studioType] ? studioType : 'bracelet';
  const maxCharms = MAX_CHARMS[type] ?? 4;
  const safeCharms = Array.isArray(charms) ? charms : [];

  const totalCharmCount = safeCharms.reduce((sum, c) => {
    const qty = Math.max(0, Math.min(maxCharms, Number(c?.quantity ?? 1) || 0));
    return sum + qty;
  }, 0);

  if (totalCharmCount > maxCharms) {
    throw new Error(`Maximum ${maxCharms} charms allowed for custom ${type}.`);
  }

  const purityKey = normalizePurityKey(metalPurity);
  const multiplier = PURITY_MULTIPLIER[purityKey] ?? 1.0;

  const basePaise = Math.round(BASE_PRICES_PAISE[type] * multiplier);
  const charmsPaise = totalCharmCount * DEFAULT_CHARM_UNIT_PAISE;

  return {
    studioType: type,
    charmCount: totalCharmCount,
    unitPricePaise: basePaise + charmsPaise,
    basePaise,
    charmsPaise,
  };
}
