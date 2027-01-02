-- តួនាទីអ្នកប្រើប្រាស់៖ Admin, គ្រូបន្ទុកថ្នាក់, គ្រូតាមមុខវិជ្ជា, សិស្ស
-- រត់បន្ទាប់ពី schema.sql និង schema_extra.sql (រត់ម្ដងទៀតក៏មិនបាត់ទិន្នន័យ)

-- លុបគណនីគ្រូ មិនត្រូវលុបថ្នាក់ សិស្ស ឬពិន្ទុតាមទេ
do $$ declare t text; begin
  foreach t in array array['classes','students','attendance','student_info','timetable','student_notes'] loop
    execute format('alter table public.%I alter column owner drop not null', t);
    execute format('alter table public.%I drop constraint if exists %I', t, t || '_owner_fkey');
    execute format('alter table public.%I add constraint %I foreign key (owner) references auth.users(id) on delete set null', t, t || '_owner_fkey');
  end loop;
end $$;

-- ១. អ្នកប្រើប្រាស់
create table if not exists public.members (
  user_id     uuid primary key references auth.users(id) on delete cascade,
  role        text not null check (role in ('admin','teacher','student')),
  name        text not null,
  login       text not null,
  student_id  text unique references public.students(id) on delete set null,
  active      boolean not null default true,
  must_change boolean not null default false,
  created_at  timestamptz not null default now(),
  check (student_id is null or role = 'student')
);

-- ២. ការចាត់តាំងគ្រូ៖ subject = '' គឺគ្រូបន្ទុកថ្នាក់ ក្រៅពីនោះជាលេខសម្គាល់មុខវិជ្ជា
create table if not exists public.class_staff (
  class_id text not null references public.classes(id) on delete cascade,
  subject  text not null default '',
  user_id  uuid not null references public.members(user_id) on delete cascade,
  primary key (class_id, subject)
);
create index if not exists class_staff_user_idx on public.class_staff(user_id);

-- ៣. លទ្ធផលដែលបានផ្សាយឲ្យសិស្ស
create table if not exists public.student_reports (
  student_id   text not null references public.students(id) on delete cascade,
  class_id     text not null references public.classes(id) on delete cascade,
  period       text not null,
  data         jsonb not null,
  published_at timestamptz not null default now(),
  primary key (student_id, period)
);
create index if not exists student_reports_class_idx on public.student_reports(class_id, period);

-- Admin ដំបូង = គណនីចាស់ជាងគេ
insert into public.members(user_id, role, name, login)
select id, 'admin', split_part(email, '@', 1), email from auth.users
where not exists (select 1 from public.members) order by created_at limit 1;

-- មុខងារពិនិត្យសិទ្ធិ (មិនបង្ហាញតាម API)
create schema if not exists private;
revoke all on schema private from public, anon;
grant usage on schema private to authenticated, service_role;

create or replace function private.is_admin() returns boolean language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.members m where m.user_id = auth.uid() and m.active and m.role = 'admin') $$;

-- ថ្នាក់ដែលមានសិទ្ធិពេញ៖ Admin គ្រប់ថ្នាក់ គ្រូបន្ទុកតែថ្នាក់ខ្លួន
create or replace function private.full_classes() returns setof text language sql stable security definer set search_path = '' as $$
  select c.id from public.classes c where (select private.is_admin())
  union
  select s.class_id from public.class_staff s join public.members m on m.user_id = s.user_id
  where s.user_id = auth.uid() and s.subject = '' and m.active and m.role = 'teacher' $$;

create or replace function private.my_classes() returns setof text language sql stable security definer set search_path = '' as $$
  select private.full_classes()
  union
  select s.class_id from public.class_staff s join public.members m on m.user_id = s.user_id
  where s.user_id = auth.uid() and m.active and m.role = 'teacher' $$;

create or replace function private.my_subjects(p_class text) returns setof text language sql stable security definer set search_path = '' as $$
  select s.subject from public.class_staff s join public.members m on m.user_id = s.user_id
  where s.user_id = auth.uid() and s.class_id = p_class and s.subject <> '' and m.active and m.role = 'teacher' $$;

create or replace function private.my_student() returns text language sql stable security definer set search_path = '' as $$
  select m.student_id from public.members m where m.user_id = auth.uid() and m.active and m.role = 'student' $$;

-- សិស្សក្នុងថ្នាក់ដែលមានសិទ្ធិពេញ
create or replace function private.full_student(p_id text) returns boolean language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.students s where s.id = p_id and s.class_id in (select private.full_classes())) $$;

revoke all on all functions in schema private from public, anon;
grant execute on all functions in schema private to authenticated, service_role;

-- ត្រូវមាន Admin សកម្មយ៉ាងតិចម្នាក់ជានិច្ច
create or replace function private.keep_admin() returns trigger language plpgsql security definer set search_path = '' as $$
begin
  if exists (select 1 from public.members) and not exists (select 1 from public.members where role = 'admin' and active) then
    raise exception 'last_admin' using errcode = 'P0001';
  end if;
  return null;
end $$;
revoke all on function private.keep_admin() from public, anon, authenticated;
drop trigger if exists keep_admin on public.members;
create trigger keep_admin after update or delete on public.members for each statement execute function private.keep_admin();

-- ច្បាប់សុវត្ថិភាព
alter table public.members         enable row level security;
alter table public.class_staff     enable row level security;
alter table public.student_reports enable row level security;

drop policy if exists "own classes" on public.classes;
drop policy if exists "read classes" on public.classes;
drop policy if exists "add classes" on public.classes;
drop policy if exists "edit classes" on public.classes;
drop policy if exists "delete classes" on public.classes;
create policy "read classes" on public.classes for select to authenticated using ((select private.is_admin()) or id in (select private.my_classes()));
create policy "add classes" on public.classes for insert to authenticated with check ((select private.is_admin()));
create policy "edit classes" on public.classes for update to authenticated
  using (id in (select private.full_classes())) with check (id in (select private.full_classes()));
create policy "delete classes" on public.classes for delete to authenticated using ((select private.is_admin()));

drop policy if exists "own students" on public.students;
drop policy if exists "class students" on public.students;
create policy "class students" on public.students for all to authenticated
  using (class_id in (select private.full_classes())) with check (class_id in (select private.full_classes()));

do $$ declare t text; begin
  foreach t in array array['attendance','student_info','student_notes'] loop
    execute format('drop policy if exists %I on public.%I', 'own ' || t, t);
    execute format('drop policy if exists %I on public.%I', 'class ' || t, t);
    execute format('create policy %I on public.%I for all to authenticated
      using (student_id in (select s.id from public.students s where s.class_id in (select private.full_classes())))
      with check (student_id in (select s.id from public.students s where s.class_id in (select private.full_classes())))', 'class ' || t, t);
  end loop;
end $$;

drop policy if exists "own timetable" on public.timetable;
drop policy if exists "class timetable" on public.timetable;
create policy "class timetable" on public.timetable for all to authenticated
  using (class_id in (select private.full_classes())) with check (class_id in (select private.full_classes()));

drop policy if exists "read members" on public.members;
create policy "read members" on public.members for select to authenticated
  using (user_id = (select auth.uid()) or (select private.is_admin()) or private.full_student(student_id));
drop policy if exists "edit members" on public.members;
create policy "edit members" on public.members for update to authenticated
  using ((select private.is_admin())) with check ((select private.is_admin()));

drop policy if exists "read staff" on public.class_staff;
create policy "read staff" on public.class_staff for select to authenticated
  using (user_id = (select auth.uid()) or class_id in (select private.full_classes()));
drop policy if exists "add staff" on public.class_staff;
create policy "add staff" on public.class_staff for insert to authenticated with check ((select private.is_admin()));
drop policy if exists "edit staff" on public.class_staff;
create policy "edit staff" on public.class_staff for update to authenticated using ((select private.is_admin())) with check ((select private.is_admin()));
drop policy if exists "delete staff" on public.class_staff;
create policy "delete staff" on public.class_staff for delete to authenticated using ((select private.is_admin()));

drop policy if exists "read reports" on public.student_reports;
create policy "read reports" on public.student_reports for select to authenticated
  using (student_id = (select private.my_student()) or class_id in (select private.full_classes()));
drop policy if exists "add reports" on public.student_reports;
create policy "add reports" on public.student_reports for insert to authenticated
  with check (class_id in (select private.full_classes()) and private.full_student(student_id));
drop policy if exists "edit reports" on public.student_reports;
create policy "edit reports" on public.student_reports for update to authenticated
  using (class_id in (select private.full_classes())) with check (class_id in (select private.full_classes()) and private.full_student(student_id));
drop policy if exists "delete reports" on public.student_reports;
create policy "delete reports" on public.student_reports for delete to authenticated using (class_id in (select private.full_classes()));

-- Admin កែបានតែឈ្មោះ និងការបិទ/បើក។ តួនាទី និងសិស្សនៃគណនី កំណត់ពេលបង្កើតតែម្ដង
revoke all on public.members, public.class_staff, public.student_reports from anon, authenticated;
grant select on public.members to authenticated;
grant update (name, active) on public.members to authenticated;
grant select, insert, update, delete on public.class_staff, public.student_reports to authenticated;
grant select, insert, update, delete on public.members, public.class_staff to service_role;
grant select on public.classes, public.students to service_role;

-- ខ្ញុំជានរណា និងមានសិទ្ធិអ្វី
create or replace function public.whoami() returns jsonb language sql stable security definer set search_path = '' as $$
  select jsonb_build_object('id', m.user_id, 'role', m.role, 'name', m.name, 'login', m.login, 'must_change', m.must_change,
    'staff', (select coalesce(jsonb_agg(jsonb_build_object('c', s.class_id, 's', s.subject)), '[]') from public.class_staff s where s.user_id = m.user_id and m.role = 'teacher'),
    'student', (select jsonb_build_object('name', s.name, 'sex', s.sex, 'class', c.name, 'year', c.year, 'school', c.settings -> 'info' ->> 'school', 'teacher', c.settings -> 'info' ->> 'teacher')
      from public.students s join public.classes c on c.id = s.class_id where s.id = m.student_id and m.role = 'student'))
  from public.members m where m.user_id = auth.uid() and m.active $$;

create or replace function public.password_changed() returns void language sql security definer set search_path = '' as $$
  update public.members set must_change = false where user_id = auth.uid() $$;

-- គ្រូតាមមុខវិជ្ជា៖ ឃើញតែឈ្មោះ ភេទ និងពិន្ទុមុខវិជ្ជារបស់ខ្លួន (មិនឃើញប្រវត្តិរូប ឬពិន្ទុមុខវិជ្ជាផ្សេង)
create or replace function public.subject_students(p_class text)
returns table (id text, ord integer, name text, sex text, scores jsonb) language sql stable security definer set search_path = '' as $$
  select s.id, s.ord, s.name, s.sex,
    (select coalesce(jsonb_object_agg(e.key, e.value), '{}') from jsonb_each(s.scores) e
     where strpos(e.key, '.') > 0 and split_part(e.key, '.', 2) in (select private.my_subjects(p_class)))
  from public.students s where s.class_id = p_class and exists (select 1 from private.my_subjects(p_class)) $$;

-- គ្រូតាមមុខវិជ្ជា៖ កែបានតែមុខវិជ្ជារបស់ខ្លួន ក្នុងខែដែលមាន និងមិនលើសពិន្ទុអតិបរមា
create or replace function public.set_subject_scores(p_id text, p_scores jsonb) returns boolean language plpgsql security definer set search_path = '' as $$
declare v_class text; v_set jsonb; k text; v jsonb; v_max numeric;
begin
  select s.class_id, c.settings into v_class, v_set from public.students s join public.classes c on c.id = s.class_id where s.id = p_id;
  if v_class is null or jsonb_typeof(p_scores) is distinct from 'object' then return false; end if;
  for k, v in select * from jsonb_each(p_scores) loop
    if k !~ '^[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+$' or not exists (select 1 from private.my_subjects(v_class) j where j = split_part(k, '.', 2)) then
      raise exception 'not your subject' using errcode = '42501'; end if;
    if split_part(k, '.', 1) not in ('x1', 'x2') and not exists (
      select 1 from jsonb_array_elements(coalesce(v_set -> 's1', '[]') || coalesce(v_set -> 's2', '[]')) m where m ->> 'id' = split_part(k, '.', 1)) then
      raise exception 'no such month' using errcode = '22023'; end if;
    if jsonb_typeof(v) = 'number' then
      select (m ->> 'max')::numeric into v_max from jsonb_array_elements(coalesce(v_set -> 'subj', '[]')) m where m ->> 'id' = split_part(k, '.', 2) limit 1;
      if v::text::numeric < 0 or v::text::numeric > coalesce(v_max, 125) then raise exception 'bad score' using errcode = '22023'; end if;
    elsif jsonb_typeof(v) <> 'null' then raise exception 'bad score' using errcode = '22023'; end if;
  end loop;
  update public.students set scores = scores || p_scores, updated_at = now() where id = p_id;
  return found;
end $$;

revoke all on function public.whoami(), public.password_changed(), public.subject_students(text), public.set_subject_scores(text, jsonb) from public, anon;
grant execute on function public.whoami(), public.password_changed(), public.subject_students(text), public.set_subject_scores(text, jsonb) to authenticated;

-- តារាង teachers៖ តែគ្រូ និង Admin
drop policy if exists "own teacher" on public.teachers;
create policy "own teacher" on public.teachers for all to authenticated
  using (owner = (select auth.uid()) and exists (select 1 from public.members m where m.user_id = owner and m.active and m.role <> 'student'))
  with check (owner = (select auth.uid()) and exists (select 1 from public.members m where m.user_id = owner and m.active and m.role <> 'student'));

-- តំណកំណត់ពាក្យសម្ងាត់៖ តែ Edge Function accounts ប៉ុណ្ណោះដែលអាន ឬសរសេរបាន
create table if not exists public.account_invites (
  user_id    uuid primary key references public.members(user_id) on delete cascade,
  token_hash text not null unique,
  expires_at timestamptz not null
);
alter table public.account_invites enable row level security;
revoke all on public.account_invites from anon, authenticated;
grant select, insert, update, delete on public.account_invites to service_role;
