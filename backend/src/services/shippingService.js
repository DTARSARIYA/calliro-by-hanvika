import { env } from '../config/env.js';

const INDIAN_PINCODE_REGEX = /^[1-9][0-9]{5}$/;

export function isValidIndianPincode(pincode) {
  return typeof pincode === 'string' && INDIAN_PINCODE_REGEX.test(pincode.trim());
}

/**
 * Checks pincode delivery serviceability using `serviceable_pincodes` table.
 * Does NOT invent ETAs or courier promises when courier integration is unconfigured.
 */
export async function checkPincodeServiceability(db, rawPincode) {
  const pincode = String(rawPincode || '').trim();

  if (!isValidIndianPincode(pincode)) {
    return {
      valid: false,
      pincode,
      serviceable: null,
      liveEtaAvailable: false,
      courierConfigured: env.shipping.isConfigured,
      city: null,
      state: null,
      stateCode: null,
      etaDaysMin: null,
      etaDaysMax: null,
      codAvailable: null,
      message: 'Please enter a valid 6-digit Indian pincode.',
    };
  }

  const row = await db
    .prepare(
      `SELECT pincode, city, state, state_code, is_serviceable, cod_available, eta_days_min, eta_days_max, source
       FROM serviceable_pincodes
       WHERE pincode = ?`
    )
    .get(pincode);

  if (row) {
    const hasEta = row.eta_days_min !== null && row.eta_days_max !== null;
    return {
      valid: true,
      pincode: row.pincode,
      serviceable: row.is_serviceable === 1,
      liveEtaAvailable: hasEta && env.shipping.isConfigured,
      courierConfigured: env.shipping.isConfigured,
      city: row.city,
      state: row.state,
      stateCode: row.state_code,
      etaDaysMin: hasEta ? row.eta_days_min : null,
      etaDaysMax: hasEta ? row.eta_days_max : null,
      codAvailable: row.cod_available === 1,
      source: row.source,
      message:
        row.is_serviceable === 1
          ? hasEta
            ? `Serviceable area (${row.city}, ${row.state}).`
            : `Pincode ${row.pincode} (${row.city}, ${row.state}) is recorded, but live delivery estimates are awaiting courier integration.`
          : `Delivery is currently unavailable for pincode ${row.pincode}.`,
    };
  }

  return {
    valid: true,
    pincode,
    serviceable: null,
    liveEtaAvailable: false,
    courierConfigured: env.shipping.isConfigured,
    city: null,
    state: null,
    stateCode: null,
    etaDaysMin: null,
    etaDaysMax: null,
    codAvailable: null,
    source: env.shipping.isConfigured ? env.shipping.provider : 'unconfigured',
    message: env.shipping.isConfigured
      ? 'No delivery record found for this pincode.'
      : 'Valid Indian pincode format. Live delivery estimates are unavailable until courier integration is configured.',
  };
}
