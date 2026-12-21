begin;
create table if not exists public.carnival_personal_pages (
    profile text not null check (profile in ('juan','nayleen','testing')),
    part text not null check (part in ('garden','cycle','draft-juan','draft-nayleen','draft-testing')),
    revision integer not null check (revision > 0),
    value jsonb not null check (octet_length(value::text) <= 180000),
    primary key (profile, part)
);
alter table public.carnival_personal_pages enable row level security;
revoke all on public.carnival_personal_pages from public, anon, authenticated;
grant select, insert, update on public.carnival_personal_pages to service_role;
commit;
