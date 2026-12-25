DROP POLICY IF EXISTS "Public profiles are readable" ON public.profiles;
CREATE POLICY "Public profiles are readable"
  ON public.profiles FOR SELECT TO anon, authenticated
  USING (is_public);

DROP POLICY IF EXISTS "Active links on public profiles readable" ON public.links;
CREATE POLICY "Active links on public profiles readable"
  ON public.links FOR SELECT TO anon, authenticated
  USING (
    EXISTS (
      SELECT 1 FROM public.profiles p
      WHERE p.id = links.profile_id AND p.is_public
    )
  );

DROP POLICY IF EXISTS "Products on public profiles readable" ON public.products;
CREATE POLICY "Products on public profiles readable"
  ON public.products FOR SELECT TO anon, authenticated
  USING (
    EXISTS (
      SELECT 1 FROM public.profiles p
      WHERE p.id = products.profile_id AND p.is_public
    )
  );

DROP POLICY IF EXISTS "Anyone records page views" ON public.page_views;
CREATE POLICY "Anyone records page views"
  ON public.page_views FOR INSERT TO anon, authenticated
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM public.profiles p
      WHERE p.id = page_views.profile_id AND p.is_public
    )
  );

DROP POLICY IF EXISTS "Anyone records link clicks" ON public.link_clicks;
CREATE POLICY "Anyone records link clicks"
  ON public.link_clicks FOR INSERT TO anon, authenticated
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM public.profiles p
      WHERE p.id = link_clicks.profile_id AND p.is_public
    )
    AND EXISTS (
      SELECT 1 FROM public.links l
      WHERE l.id = link_clicks.link_id
        AND l.profile_id = link_clicks.profile_id
        AND l.is_active
    )
  );

DROP POLICY IF EXISTS "Anyone records product clicks" ON public.product_clicks;
CREATE POLICY "Anyone records product clicks"
  ON public.product_clicks FOR INSERT TO anon, authenticated
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM public.profiles p
      WHERE p.id = product_clicks.profile_id AND p.is_public
    )
    AND EXISTS (
      SELECT 1 FROM public.products p
      WHERE p.id = product_clicks.product_id
        AND p.profile_id = product_clicks.profile_id
        AND p.is_active
    )
  );

DROP POLICY IF EXISTS "Avatars are publicly readable" ON storage.objects;