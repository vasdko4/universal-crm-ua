-- Товары: включатель вариантов (цвет/размер и т.д.)
--
-- Раньше признаком «у товара варианты» служило просто наличие строк
-- в product_variants — это работало, но админ мог случайно оставить
-- заполненную матрицу вариантов, даже не собираясь её использовать, и
-- цена/остаток товара молча подменялись агрегатами по вариантам без
-- явного индикатора в интерфейсе. Явный флаг + блокировка полей
-- "Цена и остатки" в форме товара делают это поведение прозрачным.
-- Товары, у которых уже настроены комбинации вариантов, включаем
-- автоматически — иначе после апдейта их цена/остаток резко переключились
-- бы обратно на старые значения базового товара.
-- Только вместе с созданием колонки: файл выполняется при каждом запуске
-- контейнера и иначе снова включал бы варианты, выключенные в админке.
DO $variants$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_schema = 'public' AND table_name = 'products' AND column_name = 'variants_enabled'
  ) THEN
    ALTER TABLE "products" ADD COLUMN "variants_enabled" boolean DEFAULT false NOT NULL;
    UPDATE "products" p
    SET "variants_enabled" = true
    WHERE EXISTS (SELECT 1 FROM "product_variants" pv WHERE pv."product_id" = p."id");
  END IF;
END
$variants$;
