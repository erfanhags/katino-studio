begin;
create table public.katino_members (
 id uuid primary key references auth.users(id) on delete cascade,
 email text, manager boolean not null default false, pro_until timestamptz
);
alter table public.katino_members enable row level security;
revoke all on public.katino_members from public, anon, authenticated;
grant select, update(pro_until) on public.katino_members to authenticated;
create function public.katino_manager() returns boolean language sql stable security definer set search_path='' as $$
 select exists(select 1 from public.katino_members where id=auth.uid() and manager)
$$;
revoke all on function public.katino_manager() from public;
grant execute on function public.katino_manager() to authenticated;
create policy read_members on public.katino_members for select to authenticated using (id=auth.uid() or public.katino_manager());
create policy change_plan on public.katino_members for update to authenticated using (public.katino_manager()) with check (public.katino_manager());
create function public.katino_sync() returns trigger language plpgsql security definer set search_path='' as $$
begin
 insert into public.katino_members(id,email) values(new.id,new.email)
 on conflict (id) do update set email=excluded.email;
 return new;
end $$;
create trigger katino_signup after insert or update of email on auth.users for each row execute function public.katino_sync();
insert into public.katino_members(id,email) select id,email from auth.users;
commit;
