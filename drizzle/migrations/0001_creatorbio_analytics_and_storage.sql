-- Aggregated analytics for the owner (runs with invoker RLS)
create or replace function public.profile_analytics(_profile_id uuid)
returns jsonb
language sql
stable
security invoker
set search_path = public
as $$
with daily as (
  select created_at::date as day, count(*) as cnt
  from public.page_views
  where profile_id = _profile_id and created_at >= current_date - 29
  group by 1
),
days as (
  select d::date as day from generate_series(current_date - 29, current_date, interval '1 day') d
),
link_counts as (
  select link_id, count(*) as cnt from public.link_clicks where profile_id = _profile_id group by link_id
),
product_counts as (
  select product_id, count(*) as cnt from public.product_clicks where profile_id = _profile_id group by product_id
)
select jsonb_build_object(
  'viewsTotal', (select count(*) from public.page_views where profile_id = _profile_id),
  'views30d', (select count(*) from public.page_views where profile_id = _profile_id and created_at >= current_date - 29),
  'views7d', (select count(*) from public.page_views where profile_id = _profile_id and created_at >= current_date - 6),
  'clicksTotal', (select count(*) from public.link_clicks where profile_id = _profile_id),
  'clicks30d', (select count(*) from public.link_clicks where profile_id = _profile_id and created_at >= current_date - 29),
  'productClicksTotal', (select count(*) from public.product_clicks where profile_id = _profile_id),
  'daily', (
    select coalesce(jsonb_agg(jsonb_build_object('date', days.day::text, 'views', coalesce(daily.cnt, 0)) order by days.day), '[]'::jsonb)
    from days left join daily on daily.day = days.day
  ),
  'links', (
    select coalesce(jsonb_agg(jsonb_build_object('id', l.id, 'title', l.title, 'clicks', coalesce(lc.cnt, 0)) order by coalesce(lc.cnt, 0) desc), '[]'::jsonb)
    from public.links l left join link_counts lc on lc.link_id = l.id
    where l.profile_id = _profile_id
  ),
  'products', (
    select coalesce(jsonb_agg(jsonb_build_object('id', p.id, 'title', p.title, 'clicks', coalesce(pc.cnt, 0)) order by coalesce(pc.cnt, 0) desc), '[]'::jsonb)
    from public.products p left join product_counts pc on pc.product_id = p.id
    where p.profile_id = _profile_id
  )
);
$$;

grant execute on function public.profile_analytics(uuid) to authenticated;

-- Owner can read (and therefore sign) their own avatar files
create policy "Avatar owner reads own files"
  on storage.objects for select to authenticated
  using (bucket_id = 'avatars' and (storage.foldername(name))[1] = auth.uid()::text);