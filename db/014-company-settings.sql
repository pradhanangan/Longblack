-- =============================================================================
-- Longblack — Company name and address setting
-- Script: 014-company-settings.sql
--
-- Run order: after 013-reports-settings.sql (app_settings).
--
-- How to run against a local PostgreSQL database:
--   psql -U <user> -d <database> -f db/014-company-settings.sql
--
-- Idempotent: safe to run more than once.
--
-- Adds app_settings.company_name / company_address — printed on generated PDFs
-- (e.g. Purchase Orders) and used in purchase order emails. Replaces the old
-- "Company" section in appsettings.json.
-- =============================================================================

ALTER TABLE app_settings
    ADD COLUMN IF NOT EXISTS company_name text NOT NULL DEFAULT '';

ALTER TABLE app_settings
    ADD COLUMN IF NOT EXISTS company_address text NOT NULL DEFAULT '';
