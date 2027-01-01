-- Кур'єр магазину й кур'єр Нової Пошти: способи доставки, вимкнені, доки власник не увімкне їх в «Доставка».
-- На порожній базі рядки додають seed.sql і майстер встановлення: там важливі номери id.
INSERT INTO delivery_methods (code, name, is_active, is_removable, config, sort_order)
SELECT 'courier', 'Кур''єр', false, true, '{}'::jsonb, 3
 WHERE EXISTS (SELECT 1 FROM delivery_methods)
ON CONFLICT DO NOTHING;
INSERT INTO delivery_methods (code, name, is_active, is_removable, config, sort_order)
SELECT 'np_courier', 'Кур''єр Нової Пошти', false, true, '{}'::jsonb, 4
 WHERE EXISTS (SELECT 1 FROM delivery_methods)
ON CONFLICT DO NOTHING;
