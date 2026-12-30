-- Align legacy category names inserted by seed.sql with the canonical
-- slugged categories seeded by schema.sql (no duplicate/empty categories).
BEGIN;

UPDATE products p
SET category_id = (SELECT category_id FROM categories WHERE LOWER(category_name) = 'smartphones' LIMIT 1)
WHERE p.category_id IN (SELECT category_id FROM categories WHERE LOWER(category_name) = 'smart phones')
  AND EXISTS (SELECT 1 FROM categories WHERE LOWER(category_name) = 'smartphones');

UPDATE products p
SET category_id = (SELECT category_id FROM categories WHERE LOWER(category_name) = 'smart tags and trackers' LIMIT 1)
WHERE p.category_id IN (SELECT category_id FROM categories WHERE LOWER(category_name) = 'accessories')
  AND EXISTS (SELECT 1 FROM categories WHERE LOWER(category_name) = 'smart tags and trackers');

UPDATE products p
SET category_id = (SELECT category_id FROM categories WHERE LOWER(category_name) = 'earbuds and headphones' LIMIT 1)
WHERE p.category_id IN (SELECT category_id FROM categories WHERE LOWER(category_name) = 'audio & earbuds')
  AND EXISTS (SELECT 1 FROM categories WHERE LOWER(category_name) = 'earbuds and headphones');

DELETE FROM categories
WHERE LOWER(category_name) IN ('smart phones', 'accessories', 'audio & earbuds')
  AND NOT EXISTS (SELECT 1 FROM products p WHERE p.category_id = categories.category_id);

COMMIT;
