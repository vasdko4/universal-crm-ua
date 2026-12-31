-- Номер Google Merchant для отзывов покупателей был вписан в код. Теперь он в
-- Настройки → Google Ads; магазину, для которого он был вписан, номер остаётся.
UPDATE store_settings s
   SET google_ads = COALESCE(google_ads, '{}'::jsonb) || '{"reviewsMerchantId":"5871800327"}'::jsonb
 WHERE NOT (COALESCE(google_ads, '{}'::jsonb) ? 'reviewsMerchantId')
   AND s::text ILIKE '%powerfox.shop%';
