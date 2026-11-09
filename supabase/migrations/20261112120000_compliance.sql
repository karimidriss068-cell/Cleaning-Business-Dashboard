-- Compliance documents: our certificate of insurance, a client's required COI, our W-9, contracts and bid PDFs,
-- kept as files in a private bucket with dates and (for contracts) a draft/sent/signed status. Owner and admin
-- only. The file is the record: no policy numbers, TINs or bank details are stored in columns (notes are short
-- free text and the screen says not to put those there). Subcontractors' own W-9s and COIs stay in
-- subcontractor_documents, which this does not duplicate. Written only through functions, each logged
-- (finance_log entity 'compliance'). Starting a project for a client that requires a COI, with no unexpired
-- client COI on file, is refused unless the owner overrides with a reason.

alter table public.finance_log drop constraint finance_log_entity_check;
alter table public.finance_log add constraint finance_log_entity_check
  check (entity in ('invoice', 'payment', 'refund', 'card', 'payout', 'document', 'settings', 'growth', 'ghl', 'ai', 'board', 'pricing', 'bid', 'project', 'compliance'));

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('compliance-documents', 'compliance-documents', false, 10485760, array['application/pdf', 'image/jpeg', 'image/png'])
on conflict (id) do nothing;

create table public.compliance_documents (
  id uuid primary key default gen_random_uuid(),
  kind text not null check (kind in ('our_coi', 'client_coi', 'our_w9', 'contract', 'bid_pdf')),
  title text not null check (length(btrim(title)) between 1 and 160),
  account_id uuid references public.accounts (id) on delete restrict,
  project_id uuid references public.projects (id) on delete restrict,
  bid_id uuid references public.bids (id) on delete restrict,
  storage_path text not null unique check (length(storage_path) between 3 and 300),
  issued_on date,
  expires_on date,
  -- Only contracts have a status.
  contract_status text check (contract_status in ('draft', 'sent', 'signed')),
  notes text check (notes is null or length(notes) <= 300),
  uploaded_by uuid references public.profiles (user_id) on delete set null,
  created_at timestamptz not null default now(),
  constraint compliance_dates check (expires_on is null or issued_on is null or expires_on >= issued_on),
  constraint compliance_status_only_contracts check ((kind = 'contract') = (contract_status is not null)),
  constraint compliance_client_coi_has_account check (kind <> 'client_coi' or account_id is not null)
);
create index compliance_documents_account_id_idx on public.compliance_documents (account_id);
create index compliance_documents_project_id_idx on public.compliance_documents (project_id);
create index compliance_documents_bid_id_idx on public.compliance_documents (bid_id);
create index compliance_documents_uploaded_by_idx on public.compliance_documents (uploaded_by);
create index compliance_documents_expires_idx on public.compliance_documents (expires_on) where expires_on is not null;

-- Which accounts need a client COI on file before a project can start.
create table public.account_compliance (
  account_id uuid primary key references public.accounts (id) on delete cascade,
  coi_required boolean not null default false,
  updated_at timestamptz not null default now()
);
create trigger account_compliance_set_updated_at before update on public.account_compliance for each row execute function private.set_updated_at();

alter table public.projects add column coi_override_reason text check (coi_override_reason is null or length(btrim(coi_override_reason)) >= 3);

alter table public.compliance_documents enable row level security;
alter table public.account_compliance enable row level security;
create policy "compliance_documents: admin read" on public.compliance_documents for select to authenticated using ((select private.is_admin()));
create policy "account_compliance: admin read" on public.account_compliance for select to authenticated using ((select private.is_admin()));
revoke all on public.compliance_documents, public.account_compliance from anon, authenticated;
grant select on public.compliance_documents, public.account_compliance to authenticated;

create policy "compliance-documents: admin read" on storage.objects for select to authenticated
  using (bucket_id = 'compliance-documents' and (select private.is_admin()));
create policy "compliance-documents: admin insert" on storage.objects for insert to authenticated
  with check (bucket_id = 'compliance-documents' and (select private.is_admin()));
create policy "compliance-documents: admin delete" on storage.objects for delete to authenticated
  using (bucket_id = 'compliance-documents' and (select private.is_admin()));

create function private.record_compliance_document(
  p_kind text, p_title text, p_storage_path text,
  p_account_id uuid default null, p_project_id uuid default null, p_bid_id uuid default null,
  p_issued_on date default null, p_expires_on date default null, p_contract_status text default null, p_notes text default null)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_id uuid;
  v_account uuid := p_account_id;
  v_status text := p_contract_status;
begin
  perform private.require_admin();
  if p_kind is null or p_kind not in ('our_coi', 'client_coi', 'our_w9', 'contract', 'bid_pdf') then
    raise exception 'choose what kind of document this is' using errcode = 'KC005';
  end if;
  if p_title is null or length(btrim(p_title)) not between 1 and 160 then
    raise exception 'give the document a short title' using errcode = 'KC005';
  end if;
  if p_storage_path is null or p_storage_path not like p_kind || '/%' or length(p_storage_path) > 300 then
    raise exception 'the file must be stored under its kind' using errcode = 'KC005';
  end if;
  if not exists (select 1 from storage.objects o where o.bucket_id = 'compliance-documents' and o.name = p_storage_path) then
    raise exception 'the uploaded file wasn''t found' using errcode = 'KC005';
  end if;
  if p_expires_on is not null and p_issued_on is not null and p_expires_on < p_issued_on then
    raise exception 'the expiry date is before the issue date' using errcode = 'KC005';
  end if;
  if p_notes is not null and length(p_notes) > 300 then
    raise exception 'notes can be up to 300 characters' using errcode = 'KC005';
  end if;
  if p_project_id is not null then
    select account_id into v_account from public.projects where id = p_project_id;
    if not found then raise exception 'project not found' using errcode = 'KC005'; end if;
  end if;
  if p_kind = 'client_coi' and v_account is null then
    raise exception 'a client certificate of insurance belongs to a client account' using errcode = 'KC005';
  end if;
  if p_kind = 'contract' then
    v_status := coalesce(v_status, 'draft');
    if v_status not in ('draft', 'sent', 'signed') then raise exception 'contract status must be draft, sent or signed' using errcode = 'KC005'; end if;
  elsif v_status is not null then
    raise exception 'only contracts have a status' using errcode = 'KC005';
  end if;
  insert into public.compliance_documents (kind, title, account_id, project_id, bid_id, storage_path, issued_on, expires_on, contract_status, notes, uploaded_by)
  values (p_kind, btrim(p_title), v_account, p_project_id, p_bid_id, p_storage_path, p_issued_on, p_expires_on, v_status, nullif(btrim(coalesce(p_notes, '')), ''), (select auth.uid()))
  returning id into v_id;
  perform private.log_finance('compliance', v_id, 'recorded', jsonb_build_object('kind', p_kind, 'expires_on', p_expires_on));
  return v_id;
end;
$$;

-- Returns the storage path so the caller can delete the file too.
create function private.remove_compliance_document(p_id uuid)
returns text
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_path text;
  v_kind text;
begin
  perform private.require_admin();
  delete from public.compliance_documents where id = p_id returning storage_path, kind into v_path, v_kind;
  if not found then
    raise exception 'document not found' using errcode = 'KC005';
  end if;
  perform private.log_finance('compliance', p_id, 'removed', jsonb_build_object('kind', v_kind));
  return v_path;
end;
$$;

create function private.set_contract_status(p_id uuid, p_status text)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  perform private.require_admin();
  if p_status is null or p_status not in ('draft', 'sent', 'signed') then
    raise exception 'contract status must be draft, sent or signed' using errcode = 'KC005';
  end if;
  update public.compliance_documents set contract_status = p_status where id = p_id and kind = 'contract';
  if not found then
    raise exception 'contract not found' using errcode = 'KC005';
  end if;
  perform private.log_finance('compliance', p_id, 'contract_' || p_status, '{}'::jsonb);
end;
$$;

create function private.set_account_coi_required(p_account_id uuid, p_required boolean)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  perform private.require_admin();
  if p_required is null or not exists (select 1 from public.accounts where id = p_account_id) then
    raise exception 'account not found' using errcode = 'KC005';
  end if;
  insert into public.account_compliance (account_id, coi_required) values (p_account_id, p_required)
  on conflict (account_id) do update set coi_required = excluded.coi_required;
  perform private.log_finance('compliance', p_account_id, case when p_required then 'coi_required' else 'coi_not_required' end, '{}'::jsonb);
end;
$$;

-- Does this project's client have a client COI that hasn't expired? (A COI on the account or on this project counts.)
create function private.project_has_valid_coi(p_project_id uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1 from public.projects p join public.compliance_documents d on d.kind = 'client_coi' and (d.account_id = p.account_id or d.project_id = p.id)
    where p.id = p_project_id and (d.expires_on is null or d.expires_on >= (now() at time zone 'America/New_York')::date)
  )
$$;

-- Starting a project whose client requires a COI: refused without a valid one, unless the owner gives a reason.
drop function public.set_project_status(uuid, text, timestamptz);
drop function private.set_project_status(uuid, text, timestamptz);
create function private.set_project_status(p_project_id uuid, p_status text, p_expected_updated_at timestamptz, p_coi_override_reason text default null)
returns timestamptz
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_p public.projects%rowtype;
  v_updated timestamptz;
  v_reason text := nullif(btrim(coalesce(p_coi_override_reason, '')), '');
  v_override boolean := false;
begin
  perform private.require_admin();
  select * into v_p from public.projects where id = p_project_id for update;
  if not found then
    raise exception 'project not found' using errcode = 'KC005';
  end if;
  if v_p.updated_at is distinct from p_expected_updated_at then
    raise exception 'this project was changed by someone else; reload and try again' using errcode = 'KC001';
  end if;
  if not ((v_p.status = 'scheduled' and p_status in ('in_progress', 'cancelled'))
       or (v_p.status = 'in_progress' and p_status in ('completed', 'cancelled'))
       or (v_p.status = 'completed' and p_status = 'in_progress')) then
    raise exception 'a % project can''t be set to %', v_p.status, p_status using errcode = 'KC004';
  end if;
  if v_p.status = 'scheduled' and p_status = 'in_progress'
     and exists (select 1 from public.account_compliance c where c.account_id = v_p.account_id and c.coi_required)
     and not private.project_has_valid_coi(p_project_id) then
    if v_reason is null then
      raise exception 'COI_REQUIRED: this client requires a certificate of insurance and none that is still valid is on file' using errcode = 'KC004';
    end if;
    if length(v_reason) < 3 then
      raise exception 'give a reason for starting without the certificate' using errcode = 'KC005';
    end if;
    perform private.require_owner();
    v_override := true;
  end if;
  update public.projects
  set status = p_status, completed_at = case when p_status = 'completed' then now() else null end,
      coi_override_reason = case when v_override then v_reason else coi_override_reason end
  where id = p_project_id
  returning updated_at into v_updated;
  perform private.log_finance('project', p_project_id, 'status_' || p_status,
    jsonb_build_object('from', v_p.status) || case when v_override then jsonb_build_object('coi_override_reason', v_reason) else '{}'::jsonb end);
  return v_updated;
end;
$$;

-- Public invoker wrappers
create function public.set_project_status(p_project_id uuid, p_status text, p_expected_updated_at timestamptz, p_coi_override_reason text default null)
returns timestamptz language sql volatile security invoker set search_path = ''
as $$ select private.set_project_status(p_project_id, p_status, p_expected_updated_at, p_coi_override_reason) $$;
create function public.record_compliance_document(
  p_kind text, p_title text, p_storage_path text,
  p_account_id uuid default null, p_project_id uuid default null, p_bid_id uuid default null,
  p_issued_on date default null, p_expires_on date default null, p_contract_status text default null, p_notes text default null)
returns uuid language sql volatile security invoker set search_path = ''
as $$ select private.record_compliance_document(p_kind, p_title, p_storage_path, p_account_id, p_project_id, p_bid_id, p_issued_on, p_expires_on, p_contract_status, p_notes) $$;
create function public.remove_compliance_document(p_id uuid)
returns text language sql volatile security invoker set search_path = ''
as $$ select private.remove_compliance_document(p_id) $$;
create function public.set_contract_status(p_id uuid, p_status text)
returns void language sql volatile security invoker set search_path = ''
as $$ select private.set_contract_status(p_id, p_status) $$;
create function public.set_account_coi_required(p_account_id uuid, p_required boolean)
returns void language sql volatile security invoker set search_path = ''
as $$ select private.set_account_coi_required(p_account_id, p_required) $$;

revoke execute on function
  private.set_project_status(uuid, text, timestamptz, text), private.record_compliance_document(text, text, text, uuid, uuid, uuid, date, date, text, text),
  private.remove_compliance_document(uuid), private.set_contract_status(uuid, text), private.set_account_coi_required(uuid, boolean), private.project_has_valid_coi(uuid),
  public.set_project_status(uuid, text, timestamptz, text), public.record_compliance_document(text, text, text, uuid, uuid, uuid, date, date, text, text),
  public.remove_compliance_document(uuid), public.set_contract_status(uuid, text), public.set_account_coi_required(uuid, boolean)
  from public, anon;
grant execute on function
  private.set_project_status(uuid, text, timestamptz, text), private.record_compliance_document(text, text, text, uuid, uuid, uuid, date, date, text, text),
  private.remove_compliance_document(uuid), private.set_contract_status(uuid, text), private.set_account_coi_required(uuid, boolean), private.project_has_valid_coi(uuid),
  public.set_project_status(uuid, text, timestamptz, text), public.record_compliance_document(text, text, text, uuid, uuid, uuid, date, date, text, text),
  public.remove_compliance_document(uuid), public.set_contract_status(uuid, text), public.set_account_coi_required(uuid, boolean)
  to authenticated;
