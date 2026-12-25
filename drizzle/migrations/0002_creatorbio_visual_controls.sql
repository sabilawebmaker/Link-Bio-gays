ALTER TABLE public.profiles
  ADD COLUMN background_style text NOT NULL DEFAULT 'plain' CHECK (background_style IN ('plain', 'soft', 'gradient', 'video')),
  ADD COLUMN background_video_path text,
  ADD COLUMN background_overlay_opacity smallint NOT NULL DEFAULT 40 CHECK (background_overlay_opacity BETWEEN 0 AND 100),
  ADD COLUMN link_card_size text NOT NULL DEFAULT 'standard' CHECK (link_card_size IN ('compact', 'standard', 'wide')),
  ADD COLUMN link_card_shape text NOT NULL DEFAULT 'rounded' CHECK (link_card_shape IN ('oval', 'rounded', 'square')),
  ADD COLUMN link_card_color text NOT NULL DEFAULT 'accent' CHECK (link_card_color IN ('accent', 'violet', 'blue', 'emerald', 'rose', 'amber', 'slate')),
  ADD COLUMN link_card_position text NOT NULL DEFAULT 'center' CHECK (link_card_position IN ('left', 'center', 'right')),
  ADD COLUMN link_card_opacity smallint NOT NULL DEFAULT 100 CHECK (link_card_opacity BETWEEN 0 AND 100),
  ADD COLUMN product_card_size text NOT NULL DEFAULT 'standard' CHECK (product_card_size IN ('compact', 'standard', 'wide')),
  ADD COLUMN product_card_shape text NOT NULL DEFAULT 'rounded' CHECK (product_card_shape IN ('oval', 'rounded', 'square')),
  ADD COLUMN product_card_color text NOT NULL DEFAULT 'accent' CHECK (product_card_color IN ('accent', 'violet', 'blue', 'emerald', 'rose', 'amber', 'slate')),
  ADD COLUMN product_card_position text NOT NULL DEFAULT 'center' CHECK (product_card_position IN ('left', 'center', 'right')),
  ADD COLUMN product_card_opacity smallint NOT NULL DEFAULT 100 CHECK (product_card_opacity BETWEEN 0 AND 100);

CREATE POLICY "Background video owner uploads"
  ON storage.objects FOR INSERT TO authenticated
  WITH CHECK (bucket_id = 'background-videos' AND (storage.foldername(name))[1] = auth.uid()::text);

CREATE POLICY "Background video owner reads"
  ON storage.objects FOR SELECT TO authenticated
  USING (bucket_id = 'background-videos' AND (storage.foldername(name))[1] = auth.uid()::text);

CREATE POLICY "Background video owner updates"
  ON storage.objects FOR UPDATE TO authenticated
  USING (bucket_id = 'background-videos' AND (storage.foldername(name))[1] = auth.uid()::text)
  WITH CHECK (bucket_id = 'background-videos' AND (storage.foldername(name))[1] = auth.uid()::text);

CREATE POLICY "Background video owner deletes"
  ON storage.objects FOR DELETE TO authenticated
  USING (bucket_id = 'background-videos' AND (storage.foldername(name))[1] = auth.uid()::text);