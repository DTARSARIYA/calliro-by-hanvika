-- 007_media_type.sql
-- Additive media_type column on cms_media_assets (defaults existing rows to 'image').

ALTER TABLE cms_media_assets ADD COLUMN media_type TEXT NOT NULL DEFAULT 'image';
