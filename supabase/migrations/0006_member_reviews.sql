create table if not exists public.member_reviews (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  rating integer not null check (rating between 1 and 5),
  title text not null check (char_length(trim(title)) between 3 and 120),
  body text not null check (char_length(trim(body)) between 10 and 2000),
  category text not null default 'Workspace experience',
  status text not null default 'pending' check (status in ('pending', 'published')),
  created_at timestamptz not null default now()
);

create index if not exists member_reviews_user_created_idx on public.member_reviews(user_id, created_at desc);
alter table public.member_reviews enable row level security;

drop policy if exists "Members can read their reviews" on public.member_reviews;
create policy "Members can read their reviews" on public.member_reviews for select to authenticated using (user_id = auth.uid() or public.is_admin());

drop policy if exists "Members can submit their reviews" on public.member_reviews;
create policy "Members can submit their reviews" on public.member_reviews for insert to authenticated with check (user_id = auth.uid());

create or replace function public.list_member_portal_reviews(p_limit integer default 50)
returns setof public.member_reviews
language sql stable security definer set search_path = public
as $$
  select * from public.member_reviews
  where user_id = auth.uid()
  order by created_at desc
  limit greatest(1, least(coalesce(p_limit, 50), 100));
$$;

create or replace function public.submit_member_portal_review(p_rating integer, p_title text, p_body text, p_category text default 'Workspace experience')
returns public.member_reviews
language plpgsql security definer set search_path = public
as $$
declare
  created_review public.member_reviews;
begin
  if p_rating < 1 or p_rating > 5 then raise exception 'Rating must be between 1 and 5'; end if;
  insert into public.member_reviews(user_id, rating, title, body, category)
  values (auth.uid(), p_rating, trim(p_title), trim(p_body), coalesce(nullif(trim(p_category), ''), 'Workspace experience'))
  returning * into created_review;
  return created_review;
end;
$$;

grant execute on function public.list_member_portal_reviews(integer) to authenticated;
grant execute on function public.submit_member_portal_review(integer, text, text, text) to authenticated;
