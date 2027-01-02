-- តារាងបន្ថែម (ត្រូវរត់ schema.sql មុន)

-- ១. ព័ត៌មានគ្រូ
create table if not exists public.teachers (
  owner      uuid primary key default auth.uid() references auth.users(id) on delete cascade,
  full_name  text not null,
  school     text not null default '',
  subject    text not null default '',
  phone      text not null default '',
  updated_at timestamptz not null default now()
);

-- ២. ព័ត៌មានសិស្ស និងអាណាព្យាបាល
create table if not exists public.student_info (
  student_id     text primary key references public.students(id) on delete cascade,
  owner          uuid not null default auth.uid() references auth.users(id) on delete cascade,
  birth_date     date,
  guardian_name  text not null default '',
  guardian_phone text not null default '',
  address        text not null default '',
  updated_at     timestamptz not null default now()
);

-- ៣. វត្តមាន៖ សិស្សម្នាក់ មួយថ្ងៃ មួយជួរ
create table if not exists public.attendance (
  id         bigint generated always as identity primary key,
  student_id text not null references public.students(id) on delete cascade,
  owner      uuid not null default auth.uid() references auth.users(id) on delete cascade,
  day        date not null default current_date,
  status     text not null check (status in ('មាន','ច្បាប់','អត់ច្បាប់','យឺត')),
  note       text not null default '',
  unique (student_id, day)
);

-- ៤. កាលវិភាគបង្រៀន
create table if not exists public.timetable (
  id         bigint generated always as identity primary key,
  class_id   text not null references public.classes(id) on delete cascade,
  owner      uuid not null default auth.uid() references auth.users(id) on delete cascade,
  weekday    smallint not null check (weekday between 1 and 7),
  starts_at  time not null,
  ends_at    time not null,
  room       text not null default '',
  check (ends_at > starts_at)
);

-- ៥. កំណត់ត្រាសិស្ស (ការសរសើរ វិន័យ ការសិក្សា)
create table if not exists public.student_notes (
  id         bigint generated always as identity primary key,
  student_id text not null references public.students(id) on delete cascade,
  owner      uuid not null default auth.uid() references auth.users(id) on delete cascade,
  day        date not null default current_date,
  kind       text not null default 'ការសិក្សា' check (kind in ('ការសរសើរ','វិន័យ','ការសិក្សា')),
  note       text not null
);

comment on column public.timetable.weekday is '1 = ចន្ទ ... 7 = អាទិត្យ';

create index if not exists student_info_owner_idx    on public.student_info(owner);
create index if not exists attendance_owner_idx      on public.attendance(owner);
create index if not exists timetable_owner_idx       on public.timetable(owner);
create index if not exists timetable_class_idx       on public.timetable(class_id);
create index if not exists student_notes_owner_idx   on public.student_notes(owner);
create index if not exists student_notes_student_idx on public.student_notes(student_id);

-- គ្រូម្នាក់ៗឃើញ និងកែបានតែទិន្នន័យរបស់ខ្លួន
alter table public.teachers      enable row level security;
alter table public.student_info  enable row level security;
alter table public.attendance    enable row level security;
alter table public.timetable     enable row level security;
alter table public.student_notes enable row level security;

do $do$ begin
if to_regclass('public.members') is null then -- បើបានរត់ roles.sql ហើយ រក្សាច្បាប់តាមតួនាទី
drop policy if exists "own teacher" on public.teachers;
create policy "own teacher" on public.teachers for all to authenticated
  using (owner = (select auth.uid())) with check (owner = (select auth.uid()));

drop policy if exists "own student_info" on public.student_info;
create policy "own student_info" on public.student_info for all to authenticated
  using (owner = (select auth.uid()))
  with check (owner = (select auth.uid()) and exists (select 1 from public.students s where s.id = student_id and s.owner = (select auth.uid())));

drop policy if exists "own attendance" on public.attendance;
create policy "own attendance" on public.attendance for all to authenticated
  using (owner = (select auth.uid()))
  with check (owner = (select auth.uid()) and exists (select 1 from public.students s where s.id = student_id and s.owner = (select auth.uid())));

drop policy if exists "own timetable" on public.timetable;
create policy "own timetable" on public.timetable for all to authenticated
  using (owner = (select auth.uid()))
  with check (owner = (select auth.uid()) and exists (select 1 from public.classes c where c.id = class_id and c.owner = (select auth.uid())));

drop policy if exists "own student_notes" on public.student_notes;
create policy "own student_notes" on public.student_notes for all to authenticated
  using (owner = (select auth.uid()))
  with check (owner = (select auth.uid()) and exists (select 1 from public.students s where s.id = student_id and s.owner = (select auth.uid())));
end if;
end $do$;

-- ៦. ទិដ្ឋភាពពិន្ទុ៖ មួយពិន្ទុ មួយជួរ ងាយអាន (ទាញពីពិន្ទុក្នុងគេហទំព័រដោយស្វ័យប្រវត្តិ)
create or replace view public.score_list with (security_invoker = true) as
select c.id as class_id, c.name as class_name, c.subject, c.year, s.id as student_id, s.ord, s.name as student_name, s.sex,
       p.semester, p.period, (s.scores ->> p.key)::numeric as score
from public.students s
join public.classes c on c.id = s.class_id
cross join lateral (
  select 1 as semester, m ->> 'id' as key, m ->> 'n' as period from jsonb_array_elements(c.settings -> 's1') m
  union all select 1, 'x1', 'ប្រឡងឆមាសទី១'
  union all select 2, m ->> 'id', m ->> 'n' from jsonb_array_elements(c.settings -> 's2') m
  union all select 2, 'x2', 'ប្រឡងឆមាសទី២'
) p
where jsonb_typeof(s.scores -> p.key) = 'number';

revoke all on public.teachers, public.student_info, public.attendance, public.timetable, public.student_notes, public.score_list from anon;
revoke all on public.score_list from authenticated;
grant select, insert, update, delete on public.teachers, public.student_info, public.attendance, public.timetable, public.student_notes to authenticated;
grant select on public.score_list to authenticated;
