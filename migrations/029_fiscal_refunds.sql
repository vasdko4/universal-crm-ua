-- Чеки возврата ПРРО Checkbox. Одна строка = один возвратный чек.
--
-- Возвраты, сделанные до появления таблицы, заносятся со статусом 'skipped':
-- сами они не пробиваются (чек могли выдать вручную в кабинете Checkbox), но
-- их можно пробить кнопкой в карточке заказа. Заполнение выполняется только
-- вместе с созданием таблицы, поэтому повторный запуск ничего не добавляет.
DO $$
BEGIN
  IF to_regclass('public.fiscal_refunds') IS NULL THEN
    CREATE TABLE fiscal_refunds (
      id serial PRIMARY KEY,
      order_id integer NOT NULL REFERENCES orders(id) ON DELETE CASCADE,
      receipt_id varchar(64) NOT NULL UNIQUE,
      amount numeric(12,2) NOT NULL CHECK (amount > 0),
      status varchar(20) NOT NULL DEFAULT 'pending',
      fiscal_code varchar(64),
      fiscal_url varchar(500),
      attempts integer NOT NULL DEFAULT 0,
      retry_at timestamptz,
      created_at timestamptz NOT NULL DEFAULT NOW()
    );
    CREATE INDEX fiscal_refunds_order_idx ON fiscal_refunds (order_id);
    CREATE INDEX fiscal_refunds_retry_idx ON fiscal_refunds (retry_at) WHERE retry_at IS NOT NULL;

    INSERT INTO fiscal_refunds (order_id, receipt_id, amount, status)
    SELECT o.id, gen_random_uuid()::text, r.amount, 'skipped'
      FROM orders o
      CROSS JOIN LATERAL (
        SELECT CASE WHEN o.payment_status = 'refunded' THEN o.total
                    ELSE LEAST(o.total, (SELECT MAX(p.refunded_amount) FROM payments p
                                          WHERE p.order_reference = o.order_number)) END AS amount
      ) r
     WHERE o.fiscal_receipt_id IS NOT NULL AND r.amount > 0;
  END IF;
END $$;
