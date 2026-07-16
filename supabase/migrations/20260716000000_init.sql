-- Chapter 12: Database Schema & Migration
-- All tables live in public schema, with RLS enabled and policies configured.

-- 12.1 user_profiles
create table public.user_profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  name text,
  subscription_tier text not null default 'pro_free_launch',
  gmail_connected boolean not null default false,
  gsheets_connected boolean not null default false,
  created_at timestamptz not null default now()
);

-- 12.2 resume_profiles
create table public.resume_profiles (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  raw_text text,
  skills text[] default '{}',
  job_titles jsonb default '[]',
  total_experience_years numeric,
  education jsonb default '[]',
  certifications text[] default '{}',
  location text,
  resume_file_url text,
  ats_score_latest int,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index resume_profiles_user_id_idx on public.resume_profiles (user_id);

-- 12.3 job_listings
create table public.job_listings (
  id uuid primary key default gen_random_uuid(),
  source text not null,
  source_job_id text not null,
  title text not null,
  company text not null,
  location text,
  remote_type text,               -- 'onsite' | 'remote' | 'hybrid'
  salary_min numeric,
  salary_max numeric,
  salary_disclosed boolean not null default false,
  experience_min_years numeric,
  experience_max_years numeric,
  job_type text,                  -- 'full_time' | 'internship' | 'contract' | 'part_time'
  posted_date date,
  apply_url text not null,
  description_text text,
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  unique (source, source_job_id)
);
create index job_listings_posted_date_idx on public.job_listings (posted_date);
create index job_listings_is_active_idx on public.job_listings (is_active);

-- 12.4 applications
create table public.applications (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  job_id uuid references public.job_listings(id) on delete set null,
  date_applied timestamptz not null default now(),
  status text not null default 'applied',   -- applied | interview | rejected | offer
  portal_name text,
  login_id_used text,
  password_encrypted text,                  -- AES-256-GCM ciphertext, never plaintext
  application_link text,
  source text,
  applied_tier text,                        -- 'A' | 'B'
  notes text,
  created_at timestamptz not null default now()
);
create index applications_user_id_idx on public.applications (user_id);

-- 12.5 outreach_emails
create table public.outreach_emails (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  company text not null,
  hr_email text not null,
  role text,
  job_id uuid references public.job_listings(id) on delete set null,
  date_sent timestamptz,
  status_sent boolean not null default false,
  opened boolean default false,
  replied boolean default false,
  reply_sentiment text,     -- 'positive' | 'negative' | 'neutral'
  follow_up_due_date date,
  thread_id text,
  created_at timestamptz not null default now()
);
create index outreach_emails_user_id_idx on public.outreach_emails (user_id);

-- 12.6 resume_versions
create table public.resume_versions (
  id uuid primary key default gen_random_uuid(),
  resume_profile_id uuid not null references public.resume_profiles(id) on delete cascade,
  version_label text,
  content text not null,
  ats_score int,
  target_score int,
  iterations_used int default 0,
  created_at timestamptz not null default now()
);
create index resume_versions_resume_profile_id_idx on public.resume_versions (resume_profile_id);

-- 12.7 usage_counters
create table public.usage_counters (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  month date not null,             -- first-of-month marker
  resumes_parsed int default 0,
  jobs_refreshed int default 0,
  applies_tracked int default 0,
  emails_sent int default 0,
  resume_rewrites int default 0,
  unique (user_id, month)
);
create index usage_counters_user_id_idx on public.usage_counters (user_id);


-- 12.8 Enable Row Level Security (RLS)
alter table public.user_profiles enable row level security;
alter table public.resume_profiles enable row level security;
alter table public.job_listings enable row level security;
alter table public.applications enable row level security;
alter table public.outreach_emails enable row level security;
alter table public.resume_versions enable row level security;
alter table public.usage_counters enable row level security;


-- 12.9 Create RLS Policies

-- Profile policies
create policy "Users can manage their own profile"
  on public.user_profiles
  for all
  using (auth.uid() = id)
  with check (auth.uid() = id);

-- Resume profile policies
create policy "Users can manage their own resume profiles"
  on public.resume_profiles
  for all
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

-- Job listings policies (shared/public read, write restricted)
create policy "Anyone can view job listings"
  on public.job_listings
  for select
  using (true);

-- Applications policies
create policy "Users can manage their own applications"
  on public.applications
  for all
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

-- Outreach emails policies
create policy "Users can manage their own outreach emails"
  on public.outreach_emails
  for all
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

-- Resume versions policies
create policy "Users can manage resume versions of their profiles"
  on public.resume_versions
  for all
  using (
    exists (
      select 1 from public.resume_profiles rp
      where rp.id = resume_versions.resume_profile_id
      and rp.user_id = auth.uid()
    )
  )
  with check (
    exists (
      select 1 from public.resume_profiles rp
      where rp.id = resume_versions.resume_profile_id
      and rp.user_id = auth.uid()
    )
  );

-- Usage counters policies
create policy "Users can view and manage their own usage counters"
  on public.usage_counters
  for all
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);


-- 12.10 Automatic User Profile Creation via Trigger
create or replace function public.handle_new_user()
returns trigger as $$
begin
  insert into public.user_profiles (id, name, subscription_tier, gmail_connected, gsheets_connected)
  values (
    new.id,
    coalesce(new.raw_user_meta_data->>'name', new.raw_user_meta_data->>'full_name', ''),
    'pro_free_launch',
    false,
    false
  );
  return new;
end;
$$ language plpgsql security definer;

create or replace trigger on_auth_user_created
  after insert on auth.users
  for each row execute procedure public.handle_new_user();
