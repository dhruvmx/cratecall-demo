create table public.notebooks (
 owner_hash text primary key,
 revision integer not null check(revision>0),
 data jsonb not null check(jsonb_typeof(data)='object'),
 saved_at timestamptz not null default now()
);
alter table public.notebooks enable row level security;
revoke all on public.notebooks from public, anon, authenticated;
grant select,insert,update,delete on public.notebooks to service_role;
create table public.request_limits (client text primary key, minute bigint not null, hits integer not null);
alter table public.request_limits enable row level security;
revoke all on public.request_limits from public, anon, authenticated;
grant select,insert,update,delete on public.request_limits to service_role;
create function public.check_quota(client_id text) returns boolean language plpgsql set search_path='' as $$
declare n int;
begin
insert into public.request_limits as r values(client_id,floor(extract(epoch from now())/60),1)
on conflict(client) do update set hits=case when r.minute=excluded.minute then r.hits+1 else 1 end,minute=excluded.minute returning hits into n;
if random()<0.02 then delete from public.request_limits where minute < floor(extract(epoch from now())/60)-1440; end if;
return n<=90;
end $$;
revoke all on function public.check_quota(text) from public, anon, authenticated;
grant execute on function public.check_quota(text) to service_role;
