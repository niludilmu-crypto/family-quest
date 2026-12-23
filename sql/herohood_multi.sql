-- Herohood multi-family backend (Telegram-verified RPC, RLS deny-all)
create extension if not exists pgcrypto with schema extensions;

create table if not exists public.hh_family(
  id uuid primary key default gen_random_uuid(),
  name text,
  data jsonb not null,
  version int not null default 0,
  chat_id bigint,
  created_by bigint,
  created_at timestamptz default now(),
  updated_at timestamptz default now());
create table if not exists public.hh_member(
  fam uuid references public.hh_family(id) on delete cascade,
  tg bigint not null,
  role text not null check (role in ('parent','kid')),
  kid text,
  name text,
  primary key(fam,tg));
create table if not exists public.hh_invite(
  code text primary key,
  fam uuid references public.hh_family(id) on delete cascade,
  role text not null check (role in ('parent','kid')),
  kid text,
  created_at timestamptz default now(),
  used_by bigint);
alter table public.hh_family enable row level security;
alter table public.hh_member enable row level security;
alter table public.hh_invite enable row level security;
revoke all on public.hh_family, public.hh_member, public.hh_invite from anon, authenticated;

create or replace function public.hh_urldecode(t text) returns text language plpgsql immutable as $f$
declare r bytea := ''::bytea; i int := 1; c text; n int := length(t);
begin
  while i <= n loop
    c := substr(t,i,1);
    if c = '%' then r := r || decode(substr(t,i+1,2),'hex'); i := i+3;
    elsif c = '+' then r := r || '\x20'::bytea; i := i+1;
    else r := r || convert_to(c,'UTF8'); i := i+1; end if;
  end loop;
  return convert_from(r,'UTF8');
end $f$;

-- returns verified Telegram user json ({id, first_name, ...}); raises on bad signature
create or replace function public.hh_user(init text) returns jsonb language plpgsql security definer
set search_path = public, extensions as $f$
declare p text; k text; v text; h text; parts text[] := '{}'; tok text; sec bytea; calc text; u jsonb; ad bigint;
begin
  if init is null or init = '' then raise exception 'auth: no init data'; end if;
  foreach p in array string_to_array(init,'&') loop
    k := split_part(p,'=',1); v := public.hh_urldecode(substr(p, length(k)+2));
    if k = 'hash' then h := v; else parts := parts || (k||'='||v); end if;
    if k = 'user' then u := v::jsonb; end if;
    if k = 'auth_date' then ad := v::bigint; end if;
  end loop;
  select decrypted_secret into tok from vault.decrypted_secrets where name in ('hh_bot_token','tg_bot_token') order by (name='hh_bot_token') desc limit 1;
  sec := hmac(convert_to(tok,'UTF8'), convert_to('WebAppData','UTF8'), 'sha256');
  calc := encode(hmac(convert_to(array_to_string(array(select x from unnest(parts) x order by x collate "C"), E'\n'),'UTF8'), sec, 'sha256'),'hex');
  if h is null or calc <> h then raise exception 'auth: bad signature'; end if;
  if ad is null or ad < extract(epoch from now()) - 60*60*24*30 then raise exception 'auth: expired'; end if;
  if u is null or u->>'id' is null then raise exception 'auth: no user'; end if;
  return u;
end $f$;

-- server-side membership is the only source of who/parents
create or replace function public.hh_roles(f uuid) returns jsonb language sql security definer set search_path = public as $f$
  select jsonb_build_object(
    'parents', coalesce((select jsonb_object_agg(tg::text, 1) from hh_member where fam=f and role='parent'),'{}'::jsonb),
    'who', coalesce((select jsonb_object_agg(tg::text, kid) from hh_member where fam=f and role='kid' and kid is not null),'{}'::jsonb));
$f$;

create or replace function public.hh_me(init text) returns jsonb language plpgsql security definer set search_path = public as $f$
declare u jsonb := public.hh_user(init);
begin
  return jsonb_build_object('user', u, 'families', coalesce((select jsonb_agg(jsonb_build_object('fam',m.fam,'name',f.name,'role',m.role,'kid',m.kid) order by f.created_at)
    from hh_member m join hh_family f on f.id=m.fam where m.tg=(u->>'id')::bigint),'[]'::jsonb));
end $f$;

create or replace function public.hh_create(init text, fname text, data jsonb) returns uuid language plpgsql security definer set search_path = public as $f$
declare u jsonb := public.hh_user(init); uid bigint := (u->>'id')::bigint; f uuid; n int;
begin
  select count(*) into n from hh_member where tg=uid and role='parent';
  if n >= 5 then raise exception 'limit: too many families'; end if;
  if pg_column_size(data) > 900000 then raise exception 'too big'; end if;
  insert into hh_family(name,data,created_by) values (left(fname,60), data, uid) returning id into f;
  insert into hh_member(fam,tg,role,name) values (f,uid,'parent',left(coalesce(u->>'first_name',''),60));
  update hh_family set data = data || public.hh_roles(f) where id=f;
  return f;
end $f$;

create or replace function public.hh_get(init text, fam uuid) returns jsonb language plpgsql security definer set search_path = public as $f$
declare uid bigint := (public.hh_user(init)->>'id')::bigint; r record;
begin
  if not exists(select 1 from hh_member where hh_member.fam=hh_get.fam and tg=uid) then raise exception 'forbidden'; end if;
  select data, version into r from hh_family where id=hh_get.fam;
  return jsonb_build_object('data', r.data || public.hh_roles(hh_get.fam), 'version', r.version);
end $f$;

create or replace function public.hh_put(init text, fam uuid, data jsonb, ver int) returns boolean language plpgsql security definer set search_path = public as $f$
declare uid bigint := (public.hh_user(init)->>'id')::bigint; n int;
begin
  if not exists(select 1 from hh_member where hh_member.fam=hh_put.fam and tg=uid) then raise exception 'forbidden'; end if;
  if pg_column_size(data) > 900000 then raise exception 'too big'; end if;
  update hh_family set data = hh_put.data || public.hh_roles(hh_put.fam), version = ver+1, updated_at = now()
    where id=hh_put.fam and version=ver;
  get diagnostics n = row_count;
  return n > 0;
end $f$;

create or replace function public.hh_invite_make(init text, fam uuid, role text, kid text) returns text language plpgsql security definer set search_path = public, extensions as $f$
declare uid bigint := (public.hh_user(init)->>'id')::bigint; c text;
begin
  if not exists(select 1 from hh_member m where m.fam=hh_invite_make.fam and m.tg=uid and m.role='parent') then raise exception 'forbidden'; end if;
  if role not in ('parent','kid') then raise exception 'bad role'; end if;
  c := lower(encode(gen_random_bytes(6),'hex'));
  insert into hh_invite(code,fam,role,kid) values (c, hh_invite_make.fam, role, case when role='kid' then kid end);
  return c;
end $f$;

create or replace function public.hh_join(init text, code text) returns uuid language plpgsql security definer set search_path = public as $f$
declare u jsonb := public.hh_user(init); uid bigint := (u->>'id')::bigint; i record;
begin
  select * into i from hh_invite where hh_invite.code=lower(trim(hh_join.code));
  if i is null then raise exception 'invite: not found'; end if;
  if i.used_by is not null and i.used_by <> uid then raise exception 'invite: used'; end if;
  if i.created_at < now() - interval '14 days' then raise exception 'invite: expired'; end if;
  insert into hh_member(fam,tg,role,kid,name) values (i.fam,uid,i.role,i.kid,left(coalesce(u->>'first_name',''),60))
    on conflict (fam,tg) do update set role=excluded.role, kid=excluded.kid;
  update hh_invite set used_by=uid where hh_invite.code=i.code;
  update hh_family set data = data || public.hh_roles(i.fam), version = version+1 where id=i.fam;
  return i.fam;
end $f$;

create or replace function public.hh_leave_member(init text, fam uuid, who bigint) returns boolean language plpgsql security definer set search_path = public as $f$
declare uid bigint := (public.hh_user(init)->>'id')::bigint;
begin
  if not exists(select 1 from hh_member m where m.fam=hh_leave_member.fam and m.tg=uid and m.role='parent') then raise exception 'forbidden'; end if;
  if who = uid then raise exception 'cannot remove yourself'; end if;
  delete from hh_member m where m.fam=hh_leave_member.fam and m.tg=who;
  update hh_family set data = data || public.hh_roles(hh_leave_member.fam), version = version+1 where id=hh_leave_member.fam;
  return true;
end $f$;

revoke all on function public.hh_user(text), public.hh_roles(uuid), public.hh_urldecode(text) from public, anon, authenticated;
grant execute on function public.hh_me(text), public.hh_create(text,text,jsonb), public.hh_get(text,uuid), public.hh_put(text,uuid,jsonb,int),
  public.hh_invite_make(text,uuid,text,text), public.hh_join(text,text), public.hh_leave_member(text,uuid,bigint) to anon, authenticated;
