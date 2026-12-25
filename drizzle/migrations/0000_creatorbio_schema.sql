-- CreatorBio schema
create table public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  username text not null unique,
  display_name text not null default '',
  bio text not null default '',
  avatar_url text,
  accent_color text not null default 'violet',
  font_family text not null default 'jakarta',
  layout text not null default 'stacked',
  button_style text not null default 'soft',
  socials jsonb not null default '[]'::jsonb,
  seo_title text,
  seo_description text,
  is_public boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint username_format check (username ~ '^[a-z0-9][a-z0-9-]{2,29}$')
);

create table public.links (
  id uuid primary key default gen_random_uuid(),
  profile_id uuid not null references public.profiles(id) on delete cascade,
  title text not null,
  url text not null,
  description text not null default '',
  icon text not null default 'link',
  position integer not null default 0,
  is_active boolean not null default true,
  created_at timestamptz not null default now()
);

create table public.products (
  id uuid primary key default gen_random_uuid(),
  profile_id uuid not null references public.profiles(id) on delete cascade,
  title text not null,
  url text not null,
  description text not null default '',
  image_url text,
  price text not null default '',
  badge text not null default '',
  position integer not null default 0,
  is_active boolean not null default true,
  created_at timestamptz not null default now()
);

create table public.page_views (
  id bigint generated always as identity primary key,
  profile_id uuid not null references public.profiles(id) on delete cascade,
  referrer text not null default '',
  device text not null default 'unknown',
  created_at timestamptz not null default now()
);

create table public.link_clicks (
  id bigint generated always as identity primary key,
  profile_id uuid not null references public.profiles(id) on delete cascade,
  link_id uuid not null references public.links(id) on delete cascade,
  created_at timestamptz not null default now()
);

create table public.product_clicks (
  id bigint generated always as identity primary key,
  profile_id uuid not null references public.profiles(id) on delete cascade,
  product_id uuid not null references public.products(id) on delete cascade,
  created_at timestamptz not null default now()
);

create index idx_page_views_profile_date on public.page_views (profile_id, created_at);
create index idx_link_clicks_profile_date on public.link_clicks (profile_id, created_at);
create index idx_link_clicks_link on public.link_clicks (link_id);
create index idx_product_clicks_profile_date on public.product_clicks (profile_id, created_at);
create index idx_links_profile_position on public.links (profile_id, position);
create index idx_products_profile_position on public.products (profile_id, position);

-- Grants (Data API does not grant default privileges on public)
grant select on public.profiles to anon, authenticated;
grant update on public.profiles to authenticated;
grant all on public.profiles to service_role;

grant select on public.links to anon, authenticated;
grant insert, update, delete on public.links to authenticated;
grant all on public.links to service_role;

grant select on public.products to anon, authenticated;
grant insert, update, delete on public.products to authenticated;
grant all on public.products to service_role;

grant insert on public.page_views to anon, authenticated;
grant select on public.page_views to authenticated;
grant all on public.page_views to service_role;

grant insert on public.link_clicks to anon, authenticated;
grant select on public.link_clicks to authenticated;
grant all on public.link_clicks to service_role;

grant insert on public.product_clicks to anon, authenticated;
grant select on public.product_clicks to authenticated;
grant all on public.product_clicks to service_role;

-- RLS
alter table public.profiles enable row level security;
alter table public.links enable row level security;
alter table public.products enable row level security;
alter table public.page_views enable row level security;
alter table public.link_clicks enable row level security;
alter table public.product_clicks enable row level security;

-- profiles policies
create policy "Public profiles are readable"
  on public.profiles for select to anon
  using (is_public);
create policy "Own profile readable"
  on public.profiles for select to authenticated
  using (id = auth.uid());
create policy "Owner updates own profile"
  on public.profiles for update to authenticated
  using (id = auth.uid())
  with check (id = auth.uid());

-- links policies
create policy "Active links on public profiles readable"
  on public.links for select to anon
  using (exists (select 1 from public.profiles p where p.id = profile_id and p.is_public));
create policy "Own links readable"
  on public.links for select to authenticated
  using (auth.uid() = profile_id);
create policy "Owner manages own links"
  on public.links for insert to authenticated
  with check (auth.uid() = profile_id);
create policy "Owner updates own links"
  on public.links for update to authenticated
  using (auth.uid() = profile_id)
  with check (auth.uid() = profile_id);
create policy "Owner deletes own links"
  on public.links for delete to authenticated
  using (auth.uid() = profile_id);

-- products policies
create policy "Products on public profiles readable"
  on public.products for select to anon
  using (exists (select 1 from public.profiles p where p.id = profile_id and p.is_public));
create policy "Own products readable"
  on public.products for select to authenticated
  using (auth.uid() = profile_id);
create policy "Owner inserts own products"
  on public.products for insert to authenticated
  with check (auth.uid() = profile_id);
create policy "Owner updates own products"
  on public.products for update to authenticated
  using (auth.uid() = profile_id)
  with check (auth.uid() = profile_id);
create policy "Owner deletes own products"
  on public.products for delete to authenticated
  using (auth.uid() = profile_id);

-- analytics policies
create policy "Anyone records page views"
  on public.page_views for insert to anon, authenticated
  with check (true);
create policy "Owner reads own page views"
  on public.page_views for select to authenticated
  using (auth.uid() = profile_id);

create policy "Anyone records link clicks"
  on public.link_clicks for insert to anon, authenticated
  with check (true);
create policy "Owner reads own link clicks"
  on public.link_clicks for select to authenticated
  using (auth.uid() = profile_id);

create policy "Anyone records product clicks"
  on public.product_clicks for insert to anon, authenticated
  with check (true);
create policy "Owner reads own product clicks"
  on public.product_clicks for select to authenticated
  using (auth.uid() = profile_id);

-- Auto-create profile on signup
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  base text;
  candidate text;
begin
  base := lower(regexp_replace(split_part(coalesce(new.email, 'user'), '@', 1), '[^a-z0-9]', '', 'g'));
  if length(base) < 3 then
    base := base || 'bio';
  end if;
  candidate := base;
  while exists (select 1 from public.profiles where username = candidate) loop
    candidate := base || substr(md5(random()::text), 1, 4);
  end loop;
  insert into public.profiles (id, username, display_name)
  values (
    new.id,
    candidate,
    coalesce(new.raw_user_meta_data->>'full_name', split_part(coalesce(new.email, 'user'), '@', 1))
  );
  return new;
end;
$$;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- Keep updated_at fresh
create or replace function public.set_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

create trigger profiles_updated_at
  before update on public.profiles
  for each row execute function public.set_updated_at();

-- Storage policies for avatars bucket
create policy "Avatar owner uploads"
  on storage.objects for insert to authenticated
  with check (bucket_id = 'avatars' and (storage.foldername(name))[1] = auth.uid()::text);
create policy "Avatar owner updates"
  on storage.objects for update to authenticated
  using (bucket_id = 'avatars' and (storage.foldername(name))[1] = auth.uid()::text);
create policy "Avatar owner deletes"
  on storage.objects for delete to authenticated
  using (bucket_id = 'avatars' and (storage.foldername(name))[1] = auth.uid()::text);
create policy "Avatars are publicly readable"
  on storage.objects for select to anon, authenticated
  using (bucket_id = 'avatars');