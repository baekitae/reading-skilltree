-- 독서 스킬트리: 독서 모임 (한 책을 함께 읽고 감상 나누기)
-- 모임 안의 글은 그 모임 회원만 볼 수 있어요. 참여는 초대 코드로만 해요.

create table if not exists public.rst_groups (
  id uuid primary key default gen_random_uuid(),
  name text not null check (char_length(name) between 1 and 60),
  code text not null unique,
  owner uuid not null references auth.users(id) on delete cascade,
  book_title text not null check (char_length(book_title) between 1 and 120),
  book_author text default '',
  cover text default '',
  summary jsonb,
  summarized_at timestamptz,
  created_at timestamptz not null default now()
);

create table if not exists public.rst_group_members (
  group_id uuid not null references public.rst_groups(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  nickname text not null check (char_length(nickname) between 1 and 20),
  role text not null default 'member' check (role in ('host', 'member')),
  joined_at timestamptz not null default now(),
  primary key (group_id, user_id)
);
create index if not exists rst_group_members_user on public.rst_group_members (user_id);

create table if not exists public.rst_group_posts (
  id uuid primary key default gen_random_uuid(),
  group_id uuid not null references public.rst_groups(id) on delete cascade,
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  kind text not null default 'insight' check (kind in ('quote', 'insight', 'question')),
  text text not null check (char_length(text) between 1 and 2000),
  page text default '',
  created_at timestamptz not null default now()
);
create index if not exists rst_group_posts_group on public.rst_group_posts (group_id, created_at);

create table if not exists public.rst_group_likes (
  post_id uuid not null references public.rst_group_posts(id) on delete cascade,
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  primary key (post_id, user_id)
);

-- 회원인지 확인 (정책 안에서 재귀 없이 쓰려고 security definer)
create or replace function public.rst_is_member(gid uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.rst_group_members m where m.group_id = gid and m.user_id = auth.uid());
$$;
create or replace function public.rst_is_host(gid uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.rst_group_members m where m.group_id = gid and m.user_id = auth.uid() and m.role = 'host');
$$;
revoke all on function public.rst_is_member(uuid) from public, anon;
revoke all on function public.rst_is_host(uuid) from public, anon;
grant execute on function public.rst_is_member(uuid) to authenticated;
grant execute on function public.rst_is_host(uuid) to authenticated;

alter table public.rst_groups enable row level security;
alter table public.rst_group_members enable row level security;
alter table public.rst_group_posts enable row level security;
alter table public.rst_group_likes enable row level security;

drop policy if exists "rst groups member read" on public.rst_groups;
drop policy if exists "rst groups host update" on public.rst_groups;
drop policy if exists "rst groups host delete" on public.rst_groups;
create policy "rst groups member read" on public.rst_groups for select to authenticated using (public.rst_is_member(id));
create policy "rst groups host update" on public.rst_groups for update to authenticated using (public.rst_is_host(id)) with check (public.rst_is_host(id));
create policy "rst groups host delete" on public.rst_groups for delete to authenticated using (owner = (select auth.uid()));

drop policy if exists "rst members read" on public.rst_group_members;
drop policy if exists "rst members update self" on public.rst_group_members;
drop policy if exists "rst members leave or host remove" on public.rst_group_members;
create policy "rst members read" on public.rst_group_members for select to authenticated using (public.rst_is_member(group_id));
create policy "rst members leave or host remove" on public.rst_group_members for delete to authenticated using (user_id = (select auth.uid()) or public.rst_is_host(group_id));

drop policy if exists "rst posts member read" on public.rst_group_posts;
drop policy if exists "rst posts member write" on public.rst_group_posts;
drop policy if exists "rst posts own update" on public.rst_group_posts;
drop policy if exists "rst posts own or host delete" on public.rst_group_posts;
create policy "rst posts member read" on public.rst_group_posts for select to authenticated using (public.rst_is_member(group_id));
create policy "rst posts member write" on public.rst_group_posts for insert to authenticated with check (user_id = (select auth.uid()) and public.rst_is_member(group_id));
create policy "rst posts own update" on public.rst_group_posts for update to authenticated using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()) and public.rst_is_member(group_id));
create policy "rst posts own or host delete" on public.rst_group_posts for delete to authenticated using (user_id = (select auth.uid()) or public.rst_is_host(group_id));

drop policy if exists "rst likes member read" on public.rst_group_likes;
drop policy if exists "rst likes own write" on public.rst_group_likes;
drop policy if exists "rst likes own delete" on public.rst_group_likes;
create policy "rst likes member read" on public.rst_group_likes for select to authenticated using (exists (select 1 from public.rst_group_posts p where p.id = post_id and public.rst_is_member(p.group_id)));
create policy "rst likes own write" on public.rst_group_likes for insert to authenticated with check (user_id = (select auth.uid()) and exists (select 1 from public.rst_group_posts p where p.id = post_id and public.rst_is_member(p.group_id)));
create policy "rst likes own delete" on public.rst_group_likes for delete to authenticated using (user_id = (select auth.uid()));

-- 모임 만들기: 초대 코드를 만들고 만든 사람을 모임장으로 넣음
create or replace function public.rst_create_group(p_name text, p_book_title text, p_book_author text, p_cover text, p_nickname text)
returns public.rst_groups language plpgsql security definer set search_path = '' as $$
declare uid uuid := auth.uid(); g public.rst_groups; c text; tries int := 0;
begin
  if uid is null then raise exception 'not authenticated'; end if;
  if (select count(*) from public.rst_groups where owner = uid) >= 30 then raise exception '모임은 30개까지 만들 수 있어요'; end if;
  loop
    c := upper(substr(translate(encode(extensions.gen_random_bytes(6), 'base64'), '+/=0O1Il', 'ABCDEFGH'), 1, 6));
    exit when not exists (select 1 from public.rst_groups where code = c);
    tries := tries + 1; if tries > 10 then raise exception 'code'; end if;
  end loop;
  insert into public.rst_groups (name, code, owner, book_title, book_author, cover)
    values (left(p_name, 60), c, uid, left(p_book_title, 120), left(coalesce(p_book_author, ''), 60), left(coalesce(p_cover, ''), 400000))
    returning * into g;
  insert into public.rst_group_members (group_id, user_id, nickname, role) values (g.id, uid, left(p_nickname, 20), 'host');
  return g;
end $$;

-- 초대 코드로 참여
create or replace function public.rst_join_group(p_code text, p_nickname text)
returns public.rst_groups language plpgsql security definer set search_path = '' as $$
declare uid uuid := auth.uid(); g public.rst_groups;
begin
  if uid is null then raise exception 'not authenticated'; end if;
  select * into g from public.rst_groups where code = upper(trim(p_code));
  if g.id is null then raise exception '초대 코드를 찾지 못했어요'; end if;
  if (select count(*) from public.rst_group_members where group_id = g.id) >= 60 then raise exception '모임 인원(60명)이 다 찼어요'; end if;
  insert into public.rst_group_members (group_id, user_id, nickname) values (g.id, uid, left(p_nickname, 20))
    on conflict (group_id, user_id) do update set nickname = excluded.nickname;
  return g;
end $$;

-- AI 생각 지도 저장: 회원 누구나
create or replace function public.rst_set_group_summary(p_group uuid, p_summary jsonb)
returns void language plpgsql security definer set search_path = '' as $$
begin
  if not public.rst_is_member(p_group) then raise exception 'not a member'; end if;
  update public.rst_groups set summary = p_summary, summarized_at = now() where id = p_group;
end $$;

revoke all on function public.rst_create_group(text, text, text, text, text) from public, anon;
revoke all on function public.rst_join_group(text, text) from public, anon;
revoke all on function public.rst_set_group_summary(uuid, jsonb) from public, anon;
grant execute on function public.rst_create_group(text, text, text, text, text) to authenticated;
grant execute on function public.rst_join_group(text, text) to authenticated;
grant execute on function public.rst_set_group_summary(uuid, jsonb) to authenticated;

-- 실시간: 새 감상과 공감이 바로 보이게
do $$ begin
  if not exists (select 1 from pg_publication_tables where pubname = 'supabase_realtime' and tablename = 'rst_group_posts') then
    alter publication supabase_realtime add table public.rst_group_posts;
  end if;
  if not exists (select 1 from pg_publication_tables where pubname = 'supabase_realtime' and tablename = 'rst_group_likes') then
    alter publication supabase_realtime add table public.rst_group_likes;
  end if;
end $$;
