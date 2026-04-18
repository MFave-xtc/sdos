-- ============================================================
-- AIBS Autonomous Service Delivery OS — Database Schema v1.0
-- Supabase / PostgreSQL
-- Genesis Blueprint v4.9 · Sovereign Mandate Edition
-- ============================================================

-- Enable extensions
create extension if not exists "uuid-ossp";
create extension if not exists "pgcrypto";

-- ============================================================
-- 1. ORGANISATIONS
-- ============================================================
create table organisations (
  id          uuid primary key default uuid_generate_v4(),
  name        text not null,
  type        text not null check (type in ('government','soe','ngo','private','church','other')),
  ipa_number  text,
  tin_number  text,
  address     text,
  province    text,
  created_at  timestamptz default now(),
  updated_at  timestamptz default now()
);

-- ============================================================
-- 2. CLIENTS (linked to auth.users)
-- ============================================================
create table clients (
  id              uuid primary key default uuid_generate_v4(),
  user_id         uuid references auth.users(id) on delete cascade,
  organisation_id uuid references organisations(id),
  full_name       text not null,
  email           text not null unique,
  phone           text,
  role            text default 'client' check (role in ('client','approver','admin','owner')),
  is_active       boolean default true,
  created_at      timestamptz default now(),
  updated_at      timestamptz default now()
);

-- ============================================================
-- 3. SERVICE CATEGORIES
-- ============================================================
create table service_categories (
  id          uuid primary key default uuid_generate_v4(),
  name        text not null unique,
  slug        text not null unique,
  description text,
  icon        text,
  sort_order  int default 0
);

-- ============================================================
-- 4. SERVICES (the service catalogue engine)
-- ============================================================
create table services (
  id                  uuid primary key default uuid_generate_v4(),
  service_code        text not null unique,         -- e.g. S-1.02
  name                text not null,
  category_id         uuid references service_categories(id),
  class               text not null check (class in ('A','B','C')),
  description         text not null,
  client_promise      text not null,
  price_min           numeric not null,
  price_max           numeric not null,
  price_currency      text default 'PGK',
  turnaround_days     int not null,
  turnaround_label    text not null,
  urgency_multiplier  numeric default 1.0,
  is_active           boolean default true,
  sort_order          int default 0,
  created_at          timestamptz default now()
);

-- ============================================================
-- 5. SERVICE RULES (the rules engine config)
-- ============================================================
create table service_rules (
  id              uuid primary key default uuid_generate_v4(),
  service_id      uuid references services(id) on delete cascade,
  rule_type       text not null check (rule_type in ('required_input','optional_input','required_upload','optional_upload','output','exclusion','assumption','complexity_factor','pricing_formula','sla_rule','escalation_rule')),
  rule_key        text,
  label           text not null,
  description     text,
  field_type      text check (field_type in ('text','textarea','select','number','date','file','boolean')),
  field_options   jsonb,                            -- for select fields
  is_required     boolean default false,
  sort_order      int default 0
);

-- ============================================================
-- 6. REQUESTS (the intake record)
-- ============================================================
create table requests (
  id                  uuid primary key default uuid_generate_v4(),
  request_code        text not null unique,          -- e.g. REQ-240001
  client_id           uuid references clients(id),
  organisation_id     uuid references organisations(id),
  service_id          uuid references services(id),
  status              text not null default 'draft' check (status in (
    'draft','submitted','validating','awaiting_info',
    'quoted','approved','preparing','ready','complete','exception','cancelled'
  )),
  urgency_flag        boolean default false,
  complexity_score    numeric default 1.0,
  quoted_price        numeric,
  approved_price      numeric,
  quoted_timeline     text,
  scope_summary       text,                          -- AI-generated PoC summary
  scope_version       int default 1,
  submission_target   text,                          -- Genesis Phase Zero
  raw_inputs          jsonb default '{}',            -- all form field values
  missing_items       jsonb default '[]',            -- flagged missing inputs
  submitted_at        timestamptz,
  quoted_at           timestamptz,
  approved_at         timestamptz,
  ready_at            timestamptz,
  completed_at        timestamptz,
  owner_notified_at   timestamptz,
  created_at          timestamptz default now(),
  updated_at          timestamptz default now()
);

-- ============================================================
-- 7. REQUEST INPUTS (structured field values)
-- ============================================================
create table request_inputs (
  id          uuid primary key default uuid_generate_v4(),
  request_id  uuid references requests(id) on delete cascade,
  rule_id     uuid references service_rules(id),
  field_key   text not null,
  field_value text,
  created_at  timestamptz default now()
);

-- ============================================================
-- 8. UPLOADS (evidence and file tracking)
-- ============================================================
create table uploads (
  id              uuid primary key default uuid_generate_v4(),
  request_id      uuid references requests(id) on delete cascade,
  client_id       uuid references clients(id),
  rule_id         uuid references service_rules(id),
  file_name       text not null,
  file_size       bigint,
  mime_type       text,
  storage_path    text not null,                     -- Supabase Storage path
  storage_bucket  text default 'request-uploads',
  upload_version  int default 1,
  is_valid        boolean,
  validation_note text,
  uploaded_at     timestamptz default now()
);

-- ============================================================
-- 9. QUOTES
-- ============================================================
create table quotes (
  id                  uuid primary key default uuid_generate_v4(),
  request_id          uuid references requests(id) on delete cascade,
  version             int default 1,
  base_price          numeric not null,
  urgency_uplift      numeric default 0,
  complexity_uplift   numeric default 0,
  discount            numeric default 0,
  total_price         numeric not null,
  currency            text default 'PGK',
  timeline_label      text not null,
  valid_until         timestamptz,
  scope_inclusions    jsonb default '[]',
  scope_exclusions    jsonb default '[]',
  assumptions         jsonb default '[]',
  payment_terms       text,
  is_approved         boolean default false,
  approved_by         uuid references clients(id),
  approved_at         timestamptz,
  sent_at             timestamptz,
  created_at          timestamptz default now()
);

-- ============================================================
-- 10. WORKFLOW STATES (the state machine log)
-- ============================================================
create table workflow_states (
  id          uuid primary key default uuid_generate_v4(),
  request_id  uuid references requests(id) on delete cascade,
  layer       text not null check (layer in (
    'intake','decision','workflow','poc','quote','prep','monitor','owner'
  )),
  status      text not null check (status in ('pending','running','done','error','skipped')),
  action      text not null,
  payload     jsonb default '{}',
  error_msg   text,
  retry_count int default 0,
  started_at  timestamptz,
  completed_at timestamptz,
  created_at  timestamptz default now()
);

-- ============================================================
-- 11. TASKS (internal delivery tasks)
-- ============================================================
create table tasks (
  id              uuid primary key default uuid_generate_v4(),
  request_id      uuid references requests(id) on delete cascade,
  title           text not null,
  description     text,
  status          text default 'pending' check (status in ('pending','in_progress','done','blocked','cancelled')),
  due_at          timestamptz,
  completed_at    timestamptz,
  assigned_to     text,                              -- 'system' or agent name
  is_client_action boolean default false,
  sort_order      int default 0,
  created_at      timestamptz default now()
);

-- ============================================================
-- 12. GENERATED DOCUMENTS
-- ============================================================
create table generated_documents (
  id              uuid primary key default uuid_generate_v4(),
  request_id      uuid references requests(id) on delete cascade,
  doc_type        text not null check (doc_type in (
    'quote','intake_summary','project_brief','checklist',
    'draft_deliverable','scope_statement','assumptions_register',
    'evidence_request','case_pack'
  )),
  title           text not null,
  storage_path    text,
  storage_bucket  text default 'generated-docs',
  html_content    text,                              -- rendered HTML template
  version         int default 1,
  generated_at    timestamptz default now()
);

-- ============================================================
-- 13. NOTIFICATIONS (email and alert log)
-- ============================================================
create table notifications (
  id              uuid primary key default uuid_generate_v4(),
  request_id      uuid references requests(id),
  recipient_email text not null,
  recipient_type  text check (recipient_type in ('client','owner','system')),
  notification_type text not null check (notification_type in (
    'quote_sent','missing_info','approval_confirmed','ready_for_production',
    'reminder','escalation','exception_alert','completion'
  )),
  subject         text,
  body_html       text,
  sent_at         timestamptz,
  status          text default 'pending' check (status in ('pending','sent','failed','bounced')),
  error_msg       text,
  created_at      timestamptz default now()
);

-- ============================================================
-- 14. CALENDAR EVENTS
-- ============================================================
create table calendar_events (
  id                  uuid primary key default uuid_generate_v4(),
  request_id          uuid references requests(id),
  google_event_id     text,
  title               text not null,
  description         text,
  event_type          text check (event_type in ('deadline','milestone','review','kickoff','delivery')),
  starts_at           timestamptz not null,
  ends_at             timestamptz,
  attendee_emails     jsonb default '[]',
  is_synced           boolean default false,
  sync_error          text,
  created_at          timestamptz default now()
);

-- ============================================================
-- 15. AUDIT LOG (full traceability — immutable)
-- ============================================================
create table audit_logs (
  id              bigint generated always as identity primary key,
  request_id      uuid,
  client_id       uuid,
  actor_type      text check (actor_type in ('client','owner','system','ai')),
  actor_id        text,
  event_type      text not null,
  event_detail    jsonb default '{}',
  old_value       jsonb,
  new_value       jsonb,
  ip_address      inet,
  user_agent      text,
  created_at      timestamptz default now()
);

-- ============================================================
-- 16. EXCEPTION CASES
-- ============================================================
create table exception_cases (
  id              uuid primary key default uuid_generate_v4(),
  request_id      uuid references requests(id),
  exception_type  text not null check (exception_type in (
    'missing_files','impossible_deadline','invalid_upload','duplicate_request',
    'payment_failed','quote_expired','api_failure','scope_ambiguity',
    'service_mismatch','escalation_required'
  )),
  severity        text check (severity in ('low','medium','high','critical')),
  description     text not null,
  resolution      text,
  resolved_at     timestamptz,
  resolved_by     text,
  is_open         boolean default true,
  created_at      timestamptz default now()
);

-- ============================================================
-- INDEXES for performance
-- ============================================================
create index idx_requests_status on requests(status);
create index idx_requests_client on requests(client_id);
create index idx_requests_service on requests(service_id);
create index idx_requests_created on requests(created_at desc);
create index idx_workflow_states_request on workflow_states(request_id);
create index idx_workflow_states_layer on workflow_states(layer, status);
create index idx_uploads_request on uploads(request_id);
create index idx_notifications_status on notifications(status);
create index idx_audit_logs_request on audit_logs(request_id);
create index idx_audit_logs_created on audit_logs(created_at desc);
create index idx_tasks_request on tasks(request_id);
create index idx_exception_cases_open on exception_cases(is_open) where is_open = true;

-- ============================================================
-- ROW LEVEL SECURITY
-- ============================================================
alter table organisations enable row level security;
alter table clients enable row level security;
alter table requests enable row level security;
alter table request_inputs enable row level security;
alter table uploads enable row level security;
alter table quotes enable row level security;
alter table workflow_states enable row level security;
alter table tasks enable row level security;
alter table generated_documents enable row level security;
alter table notifications enable row level security;
alter table audit_logs enable row level security;
alter table exception_cases enable row level security;

-- Clients can only see their own data
create policy "clients_own_data" on requests
  for all using (
    client_id = (select id from clients where user_id = auth.uid())
    or
    exists (select 1 from clients where user_id = auth.uid() and role in ('admin','owner'))
  );

create policy "clients_own_uploads" on uploads
  for all using (
    client_id = (select id from clients where user_id = auth.uid())
    or
    exists (select 1 from clients where user_id = auth.uid() and role in ('admin','owner'))
  );

create policy "clients_own_quotes" on quotes
  for select using (
    exists (
      select 1 from requests r
      join clients c on c.id = r.client_id
      where r.id = quotes.request_id and c.user_id = auth.uid()
    )
    or
    exists (select 1 from clients where user_id = auth.uid() and role in ('admin','owner'))
  );

-- Services are public read
create policy "services_public_read" on services for select using (true);
create policy "service_rules_public_read" on service_rules for select using (true);
create policy "service_categories_public_read" on service_categories for select using (true);

-- Audit logs: owner only
create policy "audit_logs_owner_only" on audit_logs
  for select using (
    exists (select 1 from clients where user_id = auth.uid() and role = 'owner')
  );

-- ============================================================
-- TRIGGERS: updated_at automation
-- ============================================================
create or replace function handle_updated_at()
returns trigger as $$
begin
  new.updated_at = now();
  return new;
end;
$$ language plpgsql;

create trigger requests_updated_at before update on requests
  for each row execute function handle_updated_at();
create trigger clients_updated_at before update on clients
  for each row execute function handle_updated_at();
create trigger organisations_updated_at before update on organisations
  for each row execute function handle_updated_at();

-- ============================================================
-- TRIGGERS: auto-audit on request status change
-- ============================================================
create or replace function audit_request_status_change()
returns trigger as $$
begin
  if old.status is distinct from new.status then
    insert into audit_logs (request_id, actor_type, event_type, old_value, new_value)
    values (new.id, 'system', 'status_change',
      jsonb_build_object('status', old.status),
      jsonb_build_object('status', new.status));
  end if;
  return new;
end;
$$ language plpgsql;

create trigger request_status_audit after update on requests
  for each row execute function audit_request_status_change();

-- ============================================================
-- FUNCTION: generate request code
-- ============================================================
create or replace function generate_request_code()
returns text as $$
declare
  year_str text := to_char(now(), 'YY');
  seq_num  int;
  code     text;
begin
  select count(*) + 1 into seq_num from requests
  where created_at >= date_trunc('year', now());
  code := 'REQ-' || year_str || lpad(seq_num::text, 4, '0');
  return code;
end;
$$ language plpgsql;

-- ============================================================
-- FUNCTION: check request readiness for owner notification
-- ============================================================
create or replace function is_request_ready(p_request_id uuid)
returns boolean as $$
declare
  v_request requests%rowtype;
  v_missing_count int;
  v_open_exceptions int;
  v_prep_done boolean;
begin
  select * into v_request from requests where id = p_request_id;
  if not found then return false; end if;
  -- Must be approved
  if not (v_request.approved_at is not null) then return false; end if;
  -- No missing items
  select jsonb_array_length(v_request.missing_items) into v_missing_count;
  if v_missing_count > 0 then return false; end if;
  -- No open exceptions
  select count(*) into v_open_exceptions from exception_cases
  where request_id = p_request_id and is_open = true;
  if v_open_exceptions > 0 then return false; end if;
  -- Prep layer completed
  select exists(
    select 1 from workflow_states
    where request_id = p_request_id and layer = 'prep' and status = 'done'
  ) into v_prep_done;
  if not v_prep_done then return false; end if;
  return true;
end;
$$ language plpgsql;

-- ============================================================
-- SEED: Service Categories
-- ============================================================
insert into service_categories (name, slug, description, icon, sort_order) values
  ('AI Automation & Workflow',           'ai-automation',    'AI-powered automation across business functions',              '🤖', 1),
  ('Business Intelligence & Dashboards', 'bi-dashboards',    'Real-time data visualisation and reporting',                  '📊', 2),
  ('HR & People Systems',                'hr-people',        'End-to-end digital HR infrastructure for PNG employers',      '👥', 3),
  ('Learning & Development',             'lms',              'Custom LMS and AI course builders',                           '📚', 4),
  ('Document, Compliance & Legal Tech',  'doc-compliance',   'Regulatory compliance, IP protection, smart forms',           '📄', 5),
  ('Finance, Accounting & Payments',     'finance',          'PNG-contextualised financial digital tools',                  '💰', 6),
  ('Marketing & Communications',         'marketing',        'AI-powered content generation and scheduling',                '📣', 7),
  ('ICT Infrastructure & Digital Transformation', 'ict-infra', 'Cloud migration, cybersecurity, digital transformation',  '🏗️', 8),
  ('Governance & Public Sector',         'governance',       'Digital governance tools for PNG government',                 '🏛️', 9),
  ('Education & Skills Pathways',        'education',        'Digital tools for schools, universities, TVET',              '🎓', 10),
  ('Health Sector Digital Tools',        'health',           'Digital health systems for PNG clinics and CHWs',            '🏥', 11),
  ('Industry-Specific Digital Systems',  'industry',         'Sector-tailored digital platforms',                          '🌾', 12),
  ('PNG Community & Social Services',    'community',        'Uniquely PNG digital solutions',                             '🌏', 13),
  ('Emerging Technology',                'emerging-tech',    'Blockchain, IoT, drone mapping, offline PWAs',               '🔬', 14);
