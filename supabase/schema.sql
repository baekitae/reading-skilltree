-- 독서 스킬트리: 기록 저장 표와 책 파일 저장소
-- Supabase 대시보드 > SQL Editor 에 붙여넣고 실행하세요.

create table if not exists public.rst_items (
  user_id    uuid not null default auth.uid() references auth.users(id) on delete cascade,
  id         text not null,
  type       text not null check (type in ('book', 'note', 'tree')),
  data       jsonb not null,
  updated_at timestamptz not null default now(),
  primary key (user_id, id)
);

alter table public.rst_items enable row level security;

-- 각자 자기 기록만 읽고 쓰기
drop policy if exists "rst own select" on public.rst_items;
drop policy if exists "rst own insert" on public.rst_items;
drop policy if exists "rst own update" on public.rst_items;
drop policy if exists "rst own delete" on public.rst_items;
create policy "rst own select" on public.rst_items for select to authenticated using ((select auth.uid()) = user_id);
create policy "rst own insert" on public.rst_items for insert to authenticated with check ((select auth.uid()) = user_id);
create policy "rst own update" on public.rst_items for update to authenticated using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);
create policy "rst own delete" on public.rst_items for delete to authenticated using ((select auth.uid()) = user_id);

-- 책 파일(EPUB·PDF) 저장소: 비공개, 파일 하나 최대 50MB
insert into storage.buckets (id, name, public, file_size_limit)
values ('rst-files', 'rst-files', false, 52428800)
on conflict (id) do nothing;

-- 내 폴더(내 사용자 id)에만 올리고 읽기
drop policy if exists "rst files select" on storage.objects;
drop policy if exists "rst files insert" on storage.objects;
drop policy if exists "rst files delete" on storage.objects;
create policy "rst files select" on storage.objects for select to authenticated
  using (bucket_id = 'rst-files' and (storage.foldername(name))[1] = (select auth.uid())::text);
create policy "rst files insert" on storage.objects for insert to authenticated
  with check (bucket_id = 'rst-files' and (storage.foldername(name))[1] = (select auth.uid())::text);
create policy "rst files delete" on storage.objects for delete to authenticated
  using (bucket_id = 'rst-files' and (storage.foldername(name))[1] = (select auth.uid())::text);

-- ===== 동기화·사용량 (2026-12 추가) =====
create or replace function public.rst_save_tree(p_base int, p_data jsonb)
returns jsonb language plpgsql security invoker set search_path = '' as $$
declare cur jsonb; cur_rev int; uid uuid := auth.uid();
begin
  if uid is null then raise exception 'not authenticated'; end if;
  select data into cur from public.rst_items where user_id = uid and id = 'tree' for update;
  if cur is null then
    insert into public.rst_items (user_id, id, type, data) values (uid, 'tree', 'tree', p_data)
      on conflict (user_id, id) do nothing;
    if not found then
      select data into cur from public.rst_items where user_id = uid and id = 'tree';
      return jsonb_build_object('ok', false, 'rev', coalesce((cur->>'rev')::int, 0), 'data', cur);
    end if;
    return jsonb_build_object('ok', true, 'rev', coalesce((p_data->>'rev')::int, 0));
  end if;
  cur_rev := coalesce((cur->>'rev')::int, 0);
  if cur_rev <> p_base then
    return jsonb_build_object('ok', false, 'rev', cur_rev, 'data', cur);
  end if;
  update public.rst_items set data = p_data, updated_at = now() where user_id = uid and id = 'tree';
  return jsonb_build_object('ok', true, 'rev', coalesce((p_data->>'rev')::int, 0));
end $$;
revoke all on function public.rst_save_tree(int, jsonb) from public, anon;
grant execute on function public.rst_save_tree(int, jsonb) to authenticated;

do $$ begin
  if not exists (select 1 from pg_publication_tables where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = 'rst_items') then
    alter publication supabase_realtime add table public.rst_items;
  end if;
end $$;

create table if not exists public.rst_usage (
  id bigint generated always as identity primary key,
  user_id uuid not null references auth.users(id) on delete cascade,
  at timestamptz not null default now(),
  feature text, model text, input_tokens int, output_tokens int
);
create index if not exists rst_usage_user_at on public.rst_usage (user_id, at);
alter table public.rst_usage enable row level security;
drop policy if exists "rst usage own select" on public.rst_usage;
create policy "rst usage own select" on public.rst_usage for select to authenticated using ((select auth.uid()) = user_id);
