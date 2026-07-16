-- Add PII columns to resume_profiles
-- These columns will hold AES-256-GCM encrypted values at rest.
alter table public.resume_profiles
  add column if not exists full_name text,
  add column if not exists email text,
  add column if not exists phone text,
  add column if not exists summary_text text;
