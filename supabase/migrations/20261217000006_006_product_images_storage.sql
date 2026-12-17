-- Optional: create a public-read bucket for product images only.
-- The API requires the server-only SUPABASE_SERVICE_ROLE_KEY for writes.
-- No anonymous/authenticated write policies are added by this migration.
INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES ('product-images','product-images',TRUE,3145728,ARRAY['image/jpeg','image/png','image/webp'])
ON CONFLICT (id) DO NOTHING;
-- If the bucket already exists, verify its settings and policies in Supabase Storage.
