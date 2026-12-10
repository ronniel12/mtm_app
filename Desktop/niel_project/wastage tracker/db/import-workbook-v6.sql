DO $import$
DECLARE
  imported_count integer;
BEGIN
  INSERT INTO data_imports (import_key) VALUES ('restaurant_kitchen_wastage_tracker_v6')
  ON CONFLICT DO NOTHING;
  IF NOT FOUND THEN
    RETURN;
  END IF;

  INSERT INTO inventory_items (name, price_unit, unit_price, category) VALUES
    ('Red Cabbage', 'kg', 2, 'Vegetables'),
    ('Green Cabbage', 'kg', 1.6, 'Vegetables'),
    ('Pakchoi', 'kg', 7.7, 'Vegetables'),
    ('Carrots', 'kg', 1.6, 'Vegetables'),
    ('Beef Patty Burger', 'kg', 23, 'Meat / Protein'),
    ('Avocado', 'kg', 10.95, 'Produce'),
    ('Onion', 'kg', 1.7, 'Vegetables'),
    ('Mix Cabbage', 'kg', 1.8, 'Vegetables'),
    ('Spring onion', 'kg', 30, 'Vegetables'),
    ('Tofu', 'kg', 10, 'Plant Protein'),
    ('Lime', 'kg', 6, 'Produce')
  ON CONFLICT DO NOTHING;

  INSERT INTO wastage_entries (entry_date, restaurant, item_id, item_name, reason, quantity, unit, cost, notes)
  SELECT source.entry_date::date, 'TGM', item.id, source.item_name, source.reason,
         source.quantity, 'g', source.cost, source.notes
  FROM (VALUES
    ('2026-12-04', 'Red Cabbage', 'Trim / Prep', 150, 0.3, ''),
    ('2026-12-04', 'Green Cabbage', 'Trim / Prep', 20, 0.032, ''),
    ('2026-12-04', 'Pakchoi', 'Trim / Prep', 20, 0.154, ''),
    ('2026-12-04', 'Carrots', 'Trim / Prep', 10, 0.016, ''),
    ('2026-12-04', 'Pakchoi', 'End Cut', 20, 0.154, ''),
    ('2026-12-04', 'Beef Patty Burger', 'Waste / Leftover', 768, 17.664, ''),
    ('2026-12-05', 'Onion', 'Peel / Skin', 15, 0.0255, ''),
    ('2026-12-05', 'Avocado', 'Peel / Skin', 120, 1.314, ''),
    ('2026-12-05', 'Onion', 'Prep / Stock', 50, 0.085, '2 pcs | Ramen soup'),
    ('2026-12-05', 'Carrots', 'Peel / Skin', 60, 0.096, '4 pcs | Ramen soup'),
    ('2026-12-05', 'Mix Cabbage', 'Trim / Prep', 70, 0.126, ''),
    ('2026-12-05', 'Pakchoi', 'Spoiled', 200, 1.54, ''),
    ('2026-12-05', 'Spring onion', 'End Cut', 15, 0.45, ''),
    ('2026-12-05', 'Pakchoi', 'End Cut', 20, 0.154, ''),
    ('2026-12-06', 'Pakchoi', 'End Cut', 60, 0.462, ''),
    ('2026-12-06', 'Onion', 'Peel / Skin', 5, 0.0085, ''),
    ('2026-12-06', 'Spring onion', 'End Cut', 5, 0.15, ''),
    ('2026-12-06', 'Mix Cabbage', 'Trim / Prep', 40, 0.072, ''),
    ('2026-12-06', 'Spring onion', 'End Cut', 15, 0.45, ''),
    ('2026-12-06', 'Tofu', 'End of Day', 10, 0.1, ''),
    ('2026-12-07', 'Mix Cabbage', 'Trim / Prep', 80, 0.144, ''),
    ('2026-12-07', 'Tofu', 'Trim / Prep', 10, 0.1, ''),
    ('2026-12-07', 'Onion', 'Trim / Prep', 5, 0.0085, ''),
    ('2026-12-07', 'Pakchoi', 'End Cut', 40, 0.308, ''),
    ('2026-12-07', 'Carrots', 'Trim / Prep', 20, 0.032, ''),
    ('2026-12-07', 'Red Cabbage', 'Trim / Prep', 10, 0.02, ''),
    ('2026-12-07', 'Lime', 'Trim / Prep', 5, 0.03, ''),
    ('2026-12-07', 'Mix Cabbage', 'Spoiled', 50, 0.09, '')
  ) AS source(entry_date, item_name, reason, quantity, cost, notes)
  JOIN inventory_items item ON lower(trim(item.name)) = lower(trim(source.item_name));

  GET DIAGNOSTICS imported_count = ROW_COUNT;
  IF imported_count <> 28 THEN
    RAISE EXCEPTION 'Workbook import expected 28 entries, imported %', imported_count;
  END IF;
END
$import$;
