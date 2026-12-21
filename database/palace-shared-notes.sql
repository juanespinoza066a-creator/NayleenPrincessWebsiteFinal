begin;

create table if not exists public.carnival_shared_notes (
    sender text not null,
    recipient text not null,
    id uuid not null,
    created_at timestamptz not null default now(),
    message text not null check (char_length(message) <= 3000),
    drawing jsonb not null default '[]'::jsonb check (
        jsonb_typeof(drawing) = 'array' and octet_length(drawing::text) <= 160000
    ),
    check ((sender = 'juan' and recipient in ('nayleen', 'testing')) or
           (recipient = 'juan' and sender in ('nayleen', 'testing'))),
    primary key (sender, recipient, id)
);
create index if not exists carnival_shared_notes_newest
    on public.carnival_shared_notes (sender, recipient, created_at desc, id desc);
alter table public.carnival_shared_notes enable row level security;
revoke all on public.carnival_shared_notes from public, anon, authenticated;
grant select, insert on public.carnival_shared_notes to service_role;

commit;
