CREATE POLICY "artwork images viewable" ON storage.objects FOR SELECT TO anon, authenticated
  USING (bucket_id = 'artwork-images' AND (storage.foldername(name))[1] = 'public');
CREATE POLICY "admins manage artwork images" ON storage.objects FOR ALL TO authenticated
  USING (bucket_id = 'artwork-images' AND public.has_role(auth.uid(),'admin'))
  WITH CHECK (bucket_id = 'artwork-images' AND public.has_role(auth.uid(),'admin'));
CREATE POLICY "users upload own refs" ON storage.objects FOR INSERT TO authenticated
  WITH CHECK (bucket_id = 'artwork-images' AND (storage.foldername(name))[1] = 'refs' AND (storage.foldername(name))[2] = auth.uid()::text);
CREATE POLICY "users read own refs" ON storage.objects FOR SELECT TO authenticated
  USING (bucket_id = 'artwork-images' AND (storage.foldername(name))[1] = 'refs' AND (storage.foldername(name))[2] = auth.uid()::text);
