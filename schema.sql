-- ប្រព័ន្ធគ្រប់គ្រងពិន្ទុ៖ រត់ម្ដងក្នុង Supabase > SQL Editor (រត់ម្ដងទៀតក៏មិនបាត់ទិន្នន័យ)

create table if not exists public.classes (
  id         text primary key,
  owner      uuid not null default auth.uid() references auth.users(id) on delete cascade,
  name       text not null,
  subject    text not null default '',
  year       text not null default '',
  settings   jsonb not null default '{}',
  updated_at timestamptz not null default now()
);

create table if not exists public.students (
  id         text primary key,
  class_id   text not null references public.classes(id) on delete cascade,
  owner      uuid not null default auth.uid() references auth.users(id) on delete cascade,
  ord        integer not null default 0,
  name       text not null,
  sex        text not null default '',
  scores     jsonb not null default '{}',
  updated_at timestamptz not null default now()
);

-- ប្រវត្តិរូបសិស្ស
alter table public.students add column if not exists profile jsonb not null default '{}';

create index if not exists classes_owner_idx  on public.classes(owner);
create index if not exists students_class_idx on public.students(class_id);
create index if not exists students_owner_idx on public.students(owner);

-- គ្រូម្នាក់ៗឃើញ និងកែបានតែទិន្នន័យរបស់ខ្លួន
alter table public.classes  enable row level security;
alter table public.students enable row level security;

do $do$ begin
if to_regclass('public.members') is null then -- បើបានរត់ roles.sql ហើយ រក្សាច្បាប់តាមតួនាទី
drop policy if exists "own classes" on public.classes;
create policy "own classes" on public.classes for all to authenticated
  using (owner = (select auth.uid()))
  with check (owner = (select auth.uid()));

drop policy if exists "own students" on public.students;
create policy "own students" on public.students for all to authenticated
  using (owner = (select auth.uid()))
  with check (owner = (select auth.uid())
    and exists (select 1 from public.classes c where c.id = class_id and c.owner = (select auth.uid())));
end if;
end $do$;

revoke all on public.classes, public.students from anon;
grant select, insert, update, delete on public.classes, public.students to authenticated;

-- កែតែពិន្ទុដែលបានប្ដូរ ដើម្បីកុំឲ្យឧបករណ៍ពីរសរសេរជាន់គ្នា
create or replace function public.set_scores(p_id text, p_scores jsonb)
returns boolean language plpgsql security invoker set search_path = '' as $$
begin
  update public.students set scores = scores || p_scores, updated_at = now() where id = p_id;
  return found;
end $$;
revoke all on function public.set_scores(text, jsonb) from public, anon;
grant execute on function public.set_scores(text, jsonb) to authenticated;
