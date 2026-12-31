-- Доставка за счёт магазина: письмо и ТТН должны отличать её от «по тарифам перевозчика».
ALTER TABLE orders ADD COLUMN IF NOT EXISTS delivery_free boolean NOT NULL DEFAULT false;

-- Знаки & < > в отзывах и вопросах хранились как &amp; &lt; &gt; и так же показывались.
UPDATE product_reviews SET body = replace(replace(replace(body, '&lt;', '<'), '&gt;', '>'), '&amp;', '&')
 WHERE body ~ '&(lt|gt|amp);';
UPDATE product_reviews SET pros = replace(replace(replace(pros, '&lt;', '<'), '&gt;', '>'), '&amp;', '&')
 WHERE pros ~ '&(lt|gt|amp);';
UPDATE product_reviews SET cons = replace(replace(replace(cons, '&lt;', '<'), '&gt;', '>'), '&amp;', '&')
 WHERE cons ~ '&(lt|gt|amp);';
UPDATE product_reviews SET title = replace(replace(replace(title, '&lt;', '<'), '&gt;', '>'), '&amp;', '&')
 WHERE title ~ '&(lt|gt|amp);';
UPDATE product_questions SET question = replace(replace(replace(question, '&lt;', '<'), '&gt;', '>'), '&amp;', '&')
 WHERE question ~ '&(lt|gt|amp);';
