-- Additive migration: add password_hash to customers for Email + Password authentication
ALTER TABLE customers ADD COLUMN password_hash TEXT;
