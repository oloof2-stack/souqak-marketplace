-- Optional additive migration: existing rows remain top-level and are not rewritten.
-- Run once in the correct Supabase project after taking a database backup.
BEGIN;
ALTER TABLE marketplace.categories
  ADD COLUMN IF NOT EXISTS parent_id uuid REFERENCES marketplace.categories(id) ON DELETE RESTRICT;
CREATE INDEX IF NOT EXISTS categories_parent_id_idx ON marketplace.categories(parent_id);
CREATE OR REPLACE FUNCTION marketplace.validate_category_parent()
RETURNS trigger LANGUAGE plpgsql SET search_path = pg_catalog, marketplace AS $$
BEGIN
  IF NEW.parent_id IS NULL THEN RETURN NEW; END IF;
  IF NEW.parent_id = NEW.id THEN RAISE EXCEPTION 'A category cannot be its own parent'; END IF;
  IF NOT EXISTS (SELECT 1 FROM marketplace.categories WHERE id=NEW.parent_id AND parent_id IS NULL) THEN
    RAISE EXCEPTION 'Parent must be a top-level category';
  END IF;
  IF EXISTS (SELECT 1 FROM marketplace.categories WHERE parent_id=NEW.id) THEN
    RAISE EXCEPTION 'A category with children cannot be moved under another category';
  END IF;
  RETURN NEW;
END;
$$;
DROP TRIGGER IF EXISTS validate_category_parent_trigger ON marketplace.categories;
CREATE TRIGGER validate_category_parent_trigger BEFORE INSERT OR UPDATE OF parent_id ON marketplace.categories
  FOR EACH ROW EXECUTE FUNCTION marketplace.validate_category_parent();
COMMIT;
