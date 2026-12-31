-- ============================================================================
-- Calliro by Hanvika (India) — Migration 011: Appointment Admin Response Note
-- Additive migration only. Adds admin_note so admins can reply to Video Call
-- and Store Visit requests directly inside the customer dashboard.
-- ============================================================================

ALTER TABLE appointments ADD COLUMN admin_note TEXT;
