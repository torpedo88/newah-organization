-- Ihi / Ketaa Pooja (Brata-Bandha) registrations, March 10, 2027.
--
-- A household registers one or two participants and pays one package price
-- (parents included). Extra guests pay at the door, so guest_count is a
-- head count for planning, not money. Same access model as
-- mhapuja_registrations: RLS on, no policies, one SECURITY DEFINER entry point.

create table if not exists bratabandha_registrations (
  id                 bigint generated always as identity primary key,
  registration_code  varchar(32)  not null unique,
  submission_id      uuid         unique,
  full_name          varchar(100) not null,
  phone              varchar(20)  not null,
  email              varchar(254) not null,

  -- [{ "name": "...", "ceremony": "ihi" | "ketaa" }], one or two entries.
  participants       jsonb        not null,
  ihi_count          int          not null,
  ketaa_count        int          not null,
  guest_count        int          not null default 0,

  charged_cents      int          not null,
  stripe_session_id  text         unique,
  payment_status     varchar(20)  not null default 'pending',

  consent_given      boolean      not null,
  consent_text       text         not null,
  consent_version    varchar(40)  not null,
  consent_at         timestamptz  not null,
  created_at         timestamptz  not null default now(),

  constraint bratabandha_name_len  check (length(btrim(full_name)) between 2 and 100),
  constraint bratabandha_email_len check (length(btrim(email)) between 3 and 254),
  constraint bratabandha_phone_fmt check (phone ~ '^\+1[0-9]{10}$'),
  constraint bratabandha_participants_shape
    check (jsonb_typeof(participants) = 'array' and jsonb_array_length(participants) between 1 and 2),
  constraint bratabandha_counts_match
    check (ihi_count >= 0 and ketaa_count >= 0
           and ihi_count + ketaa_count = jsonb_array_length(participants)),
  constraint bratabandha_guest_range check (guest_count between 0 and 20),
  -- The package table: 1 Ihi $800, 2 Ihi $1,400, 1 Ketaa $900, 2 Ketaa $1,600,
  -- 1 Ihi + 1 Ketaa $1,500. A row that disagrees is refused.
  constraint bratabandha_charge_matches check (
    charged_cents = case
      when ihi_count = 1 and ketaa_count = 0 then 80000
      when ihi_count = 2 and ketaa_count = 0 then 140000
      when ihi_count = 0 and ketaa_count = 1 then 90000
      when ihi_count = 0 and ketaa_count = 2 then 160000
      when ihi_count = 1 and ketaa_count = 1 then 150000
    end
  ),
  constraint bratabandha_payment_status_allowed
    check (payment_status in ('pending', 'paid', 'failed', 'refunded'))
);

alter table bratabandha_registrations
  add constraint bratabandha_registrations_email_unique unique (email);

create index if not exists bratabandha_registrations_created_idx
  on bratabandha_registrations (created_at desc);

alter table bratabandha_registrations enable row level security;
revoke all on table bratabandha_registrations from public, anon, authenticated;

create or replace function public.create_bratabandha_registration(payload jsonb)
returns text
language plpgsql
security definer
set search_path = public
as $$
declare
  code   text  := payload->>'registration_code';
  people jsonb := payload->'participants';
  clean  jsonb;
  ihi_c  int;
  ket_c  int;
begin
  if coalesce(payload->>'consent_given', 'false') <> 'true'
     or length(btrim(coalesce(payload->>'consent_text', ''))) < 50
     or length(btrim(coalesce(payload->>'consent_version', ''))) not between 1 and 40 then
    raise exception 'consent is required' using errcode = 'check_violation';
  end if;

  if length(btrim(coalesce(payload->>'full_name', ''))) not between 2 and 100
     or length(btrim(coalesce(payload->>'email', ''))) not between 3 and 254
     or coalesce(payload->>'phone', '') !~ '^\+1[0-9]{10}$' then
    raise exception 'invalid registrant details' using errcode = 'check_violation';
  end if;

  if people is null or jsonb_typeof(people) <> 'array'
     or jsonb_array_length(people) not between 1 and 2
     or exists (
       select 1 from jsonb_array_elements(people) p
       where jsonb_typeof(p) <> 'object'
          or jsonb_typeof(p->'name') is distinct from 'string'
          or jsonb_typeof(p->'ceremony') is distinct from 'string'
          or length(btrim(p->>'name')) not between 2 and 100
          or coalesce(p->>'ceremony', '') not in ('ihi', 'ketaa')
     ) then
    raise exception 'invalid participants' using errcode = 'check_violation';
  end if;

  -- Stored JSON is rebuilt from the checked fields, never the caller's own
  -- object, so the admin page only ever reads {name: string, ceremony}.
  -- Counts are derived here too, never taken from the payload.
  select jsonb_agg(jsonb_build_object('name', btrim(p->>'name'), 'ceremony', p->>'ceremony')),
         count(*) filter (where p->>'ceremony' = 'ihi'),
         count(*) filter (where p->>'ceremony' = 'ketaa')
    into clean, ihi_c, ket_c
    from jsonb_array_elements(people) p;

  if coalesce(payload->>'payment_status', 'pending') <> 'pending' then
    raise exception 'payment status not permitted here' using errcode = 'check_violation';
  end if;

  insert into bratabandha_registrations (
    registration_code, submission_id, full_name, phone, email,
    participants, ihi_count, ketaa_count, guest_count,
    charged_cents, stripe_session_id, payment_status,
    consent_given, consent_text, consent_version, consent_at
  ) values (
    code,
    nullif(payload->>'submission_id', '')::uuid,
    btrim(payload->>'full_name'),
    payload->>'phone',
    lower(btrim(payload->>'email')),
    clean,
    ihi_c,
    ket_c,
    coalesce(nullif(payload->>'guest_count', '')::int, 0),
    nullif(payload->>'charged_cents', '')::int,
    nullif(payload->>'stripe_session_id', ''),
    'pending',
    true,
    payload->>'consent_text',
    payload->>'consent_version',
    coalesce(nullif(payload->>'consent_at', '')::timestamptz, now())
  );

  return code;
end;
$$;

revoke all on function public.create_bratabandha_registration(jsonb) from public;
grant execute on function public.create_bratabandha_registration(jsonb) to anon, authenticated, service_role;

insert into public.events (title, slug, description, event_date, location, capacity, published)
values (
  'Ihi & Ketaa Pooja (Brata-Bandha)',
  'bratabandha',
  'Samuhik Brata-Bandha (Ketaa Pooja) and Ihi. 10 AM to 4 PM. Ihi $800 / 2 for $1,400; '
    || 'Ketaa $900 / 2 for $1,600; 1 Ihi + 1 Ketaa $1,500; parents included. '
    || 'Extra guests $40 at the door, under 10 free.',
  '2027-03-10 10:00:00-08',
  'Nepali Community Center, 369 Chesley Ave, Richmond, CA 94801',
  null,
  true
)
on conflict (slug) do nothing;

notify pgrst, 'reload schema';
