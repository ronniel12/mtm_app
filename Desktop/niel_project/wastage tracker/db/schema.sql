CREATE TABLE IF NOT EXISTS inventory_items (
  id integer GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  name text NOT NULL CHECK (length(trim(name)) BETWEEN 1 AND 120),
  category text NOT NULL DEFAULT '',
  price_unit text NOT NULL,
  unit_price numeric(12, 4) NOT NULL CHECK (unit_price >= 0),
  created_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE inventory_items ADD COLUMN IF NOT EXISTS contents_quantity numeric(12, 4)
  CHECK (contents_quantity > 0);
ALTER TABLE inventory_items ADD COLUMN IF NOT EXISTS contents_unit text;

DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'inventory_items_contents_pair' AND conrelid = 'inventory_items'::regclass) THEN
    ALTER TABLE inventory_items ADD CONSTRAINT inventory_items_contents_pair
      CHECK ((contents_quantity IS NULL) = (contents_unit IS NULL));
  END IF;
END $$;

CREATE UNIQUE INDEX IF NOT EXISTS inventory_items_name_unique
  ON inventory_items (lower(trim(name)));

CREATE TABLE IF NOT EXISTS wastage_entries (
  id integer GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  entry_date date NOT NULL,
  restaurant text NOT NULL,
  item_id integer NOT NULL REFERENCES inventory_items(id),
  item_name text NOT NULL,
  reason text NOT NULL,
  quantity numeric(12, 4) NOT NULL CHECK (quantity > 0),
  unit text NOT NULL,
  cost numeric(14, 4) NOT NULL CHECK (cost >= 0),
  notes text NOT NULL DEFAULT '',
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS wastage_entries_date_idx ON wastage_entries (entry_date DESC, id DESC);

CREATE TABLE IF NOT EXISTS wastage_reasons (
  id integer GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  name text NOT NULL CHECK (length(trim(name)) BETWEEN 1 AND 120),
  active boolean NOT NULL DEFAULT true
);

CREATE UNIQUE INDEX IF NOT EXISTS wastage_reasons_name_unique
  ON wastage_reasons (lower(trim(name)));

CREATE TABLE IF NOT EXISTS data_imports (
  import_key text PRIMARY KEY,
  imported_at timestamptz NOT NULL DEFAULT now()
);

WITH first_setup AS (
  INSERT INTO data_imports (import_key) VALUES ('default_wastage_reasons_v1')
  ON CONFLICT DO NOTHING RETURNING import_key
)
INSERT INTO wastage_reasons (name)
SELECT defaults.name FROM first_setup CROSS JOIN (VALUES
  ('Trim / Prep'), ('End Cut'), ('Peel / Skin'), ('Spoiled'),
  ('Waste / Leftover'), ('Prep / Stock'), ('End of Day'),
  ('Overproduction / Excess Prep'), ('Kitchen Error / Burnt / Dropped'),
  ('Customer Return / Complaint'), ('Improper Storage / Temperature'),
  ('Supplier Quality Issue'), ('Other')
) AS defaults(name)
ON CONFLICT DO NOTHING;
