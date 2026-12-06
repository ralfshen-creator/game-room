-- 懷舊遊戲間：帳號與排行榜
-- 在 Supabase 專案的 SQL Editor 貼上整份執行一次即可（重複執行也安全）。

-- 玩家暱稱（註冊時自動建立）
create table if not exists public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  nickname text not null check (char_length(nickname) between 2 and 16 and nickname !~ '[<>&"''\s]'),
  created_at timestamptz not null default now()
);
create unique index if not exists profiles_nickname_key on public.profiles (lower(nickname));

-- 每位玩家在每個排行榜的最佳成績
create table if not exists public.best (
  user_id uuid not null references public.profiles (id) on delete cascade,
  game text not null,
  variant text not null default '',
  value integer not null,
  updated_at timestamptz not null default now(),
  primary key (user_id, game, variant)
);
create index if not exists best_board_idx on public.best (game, variant, value);

alter table public.profiles enable row level security;
alter table public.best enable row level security;

-- 大家都能看排行榜；寫入只能透過下面的函式
drop policy if exists "profiles are public" on public.profiles;
create policy "profiles are public" on public.profiles for select using (true);
drop policy if exists "best is public" on public.best;
create policy "best is public" on public.best for select using (true);

-- 排行榜規則：哪些榜存在、分數越低越好還是越高越好、合理範圍
create or replace function public.board_rule(p_game text, p_variant text)
returns table (low boolean, minv integer, maxv integer)
language sql immutable as $$
  select r.low, r.minv, r.maxv from (values
    ('blocks', '', false, 0, 5000000),
    ('bubbles', '', false, 0, 5000000),
    ('snake', '', false, 0, 1000000),
    ('marbles', '', false, 0, 5000000),
    ('pinball', '', false, 0, 50000000),
    ('solitaire', 'd1', false, 0, 100000),
    ('solitaire', 'd3', false, 0, 100000),
    ('spider', 's1', false, 0, 5000),
    ('spider', 's2', false, 0, 5000),
    ('spider', 's4', false, 0, 5000),
    ('freecell', '', true, 10, 86400),
    ('mahjong', 'pyramid', true, 20, 86400),
    ('mahjong', 'fortress', true, 20, 86400),
    ('mahjong', 'cross', true, 20, 86400),
    ('mahjong', 'bridge', true, 20, 86400),
    ('minesweeper', 'b', true, 0, 86400),
    ('minesweeper', 'i', true, 3, 86400),
    ('minesweeper', 'e', true, 10, 86400)
  ) as r (game, variant, low, minv, maxv)
  where r.game = p_game and r.variant = p_variant
$$;

-- 註冊時建立暱稱；暱稱撞名或不合規時自動改一個
create or replace function public.handle_new_user()
returns trigger language plpgsql security definer set search_path = public as $$
declare nick text := nullif(trim(new.raw_user_meta_data ->> 'nickname'), '');
begin
  begin
    insert into public.profiles (id, nickname) values (new.id, coalesce(nick, '玩家' || substr(new.id::text, 1, 6)));
  exception when unique_violation or check_violation then
    insert into public.profiles (id, nickname) values (new.id, '玩家' || substr(new.id::text, 1, 8));
  end;
  return new;
end $$;
drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created after insert on auth.users
  for each row execute function public.handle_new_user();

-- 暱稱是否可用
create or replace function public.nickname_free(p_nick text)
returns boolean language sql stable security definer set search_path = public as $$
  select not exists (select 1 from public.profiles where lower(nickname) = lower(trim(p_nick)))
$$;

-- 改暱稱
create or replace function public.set_nickname(p_nick text)
returns void language plpgsql security definer set search_path = public as $$
begin
  if auth.uid() is null then raise exception 'not signed in'; end if;
  update public.profiles set nickname = trim(p_nick) where id = auth.uid();
end $$;

-- 上傳成績：只保留最佳的一筆，回傳是否進步與目前名次
create or replace function public.submit_score(p_game text, p_variant text, p_value integer)
returns json language plpgsql security definer set search_path = public as $$
declare
  uid uuid := auth.uid();
  r record;
  old integer;
  cur integer;
  improved boolean;
  rk integer;
begin
  if uid is null then raise exception 'not signed in'; end if;
  select * into r from public.board_rule(p_game, p_variant);
  if not found then raise exception 'unknown board'; end if;
  if p_value is null or p_value < r.minv or p_value > r.maxv then raise exception 'value out of range'; end if;
  select value into old from public.best where user_id = uid and game = p_game and variant = p_variant;
  improved := old is null or (case when r.low then p_value < old else p_value > old end);
  if improved then
    insert into public.best (user_id, game, variant, value, updated_at)
    values (uid, p_game, p_variant, p_value, now())
    on conflict (user_id, game, variant) do update set value = excluded.value, updated_at = now();
    cur := p_value;
  else
    cur := old;
  end if;
  select 1 + count(*) into rk from public.best b
   where b.game = p_game and b.variant = p_variant
     and (case when r.low then b.value < cur else b.value > cur end);
  return json_build_object('improved', improved, 'best', cur, 'rank', rk);
end $$;

-- 我在每個榜的成績與名次
create or replace function public.my_ranks()
returns table (game text, variant text, value integer, rank bigint)
language sql stable security definer set search_path = public as $$
  select b.game, b.variant, b.value,
         (select 1 + count(*) from public.best o
           where o.game = b.game and o.variant = b.variant
             and (case when r.low then o.value < b.value else o.value > b.value end))
    from public.best b
    cross join lateral public.board_rule(b.game, b.variant) r
   where b.user_id = auth.uid()
$$;

-- 只有登入的玩家能上傳成績、改暱稱
revoke execute on function public.set_nickname(text) from public, anon;
revoke execute on function public.submit_score(text, text, integer) from public, anon;
revoke execute on function public.my_ranks() from public, anon;
grant execute on function public.set_nickname(text) to authenticated;
grant execute on function public.submit_score(text, text, integer) to authenticated;
grant execute on function public.my_ranks() to authenticated;
