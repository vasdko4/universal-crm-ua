-- Передзамовлення: термін виготовлення товару в днях і позначка в позиції замовлення.
-- order_items.preorder_days: NULL — звичайна позиція, 0 — під замовлення без терміну.
ALTER TABLE products ADD COLUMN IF NOT EXISTS preorder_days integer;
ALTER TABLE order_items ADD COLUMN IF NOT EXISTS preorder_days integer;
