-- Fix outreach_emails table columns and foreign key relations
-- to align with the application API routes.

alter table public.outreach_emails
  -- Make existing non-nullable columns nullable
  alter column company drop not null,
  alter column hr_email drop not null,
  
  -- Add columns expected by the API and UI
  add column if not exists application_id uuid references public.applications(id) on delete cascade,
  add column if not exists recipient_email text,
  add column if not exists subject text,
  add column if not exists body_text text,
  add column if not exists status text default 'sent';

-- Create index for performance
create index if not exists outreach_emails_application_id_idx on public.outreach_emails (application_id);

-- Create atomic usage counter increment function (FR-9.2)
create or replace function public.increment_user_usage(
  p_user_id uuid,
  p_month date,
  p_column text
)
returns void as $$
begin
  insert into public.usage_counters (user_id, month, resumes_parsed, jobs_refreshed, applies_tracked, emails_sent, resume_rewrites)
  values (
    p_user_id,
    p_month,
    case when p_column = 'resumes_parsed' then 1 else 0 end,
    case when p_column = 'jobs_refreshed' then 1 else 0 end,
    case when p_column = 'applies_tracked' then 1 else 0 end,
    case when p_column = 'emails_sent' then 1 else 0 end,
    case when p_column = 'resume_rewrites' then 1 else 0 end
  )
  on conflict (user_id, month) do update
  set
    resumes_parsed = public.usage_counters.resumes_parsed + case when p_column = 'resumes_parsed' then 1 else 0 end,
    jobs_refreshed = public.usage_counters.jobs_refreshed + case when p_column = 'jobs_refreshed' then 1 else 0 end,
    applies_tracked = public.usage_counters.applies_tracked + case when p_column = 'applies_tracked' then 1 else 0 end,
    emails_sent = public.usage_counters.emails_sent + case when p_column = 'emails_sent' then 1 else 0 end,
    resume_rewrites = public.usage_counters.resume_rewrites + case when p_column = 'resume_rewrites' then 1 else 0 end;
end;
$$ language plpgsql security definer;
