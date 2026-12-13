---
category: sql
title: SQL
order: 2
---

---
id: sql-05
num: 5
level: medium
source: course
tags: [sql]
---
## Поясніть принцип роботи CASE оператора в SQL та наведіть приклад практичного використання

> **Коротко:** `CASE` — це «if-else» у SQL. Він перевіряє умови по черзі і повертає значення для **першої** істинної; якщо жодна не спрацювала — значення з `ELSE` (або `NULL`, якщо `ELSE` немає). Використовується для сегментації, перекодування значень, умовної агрегації і кастомного сортування.

### Синтаксис

```sql
CASE
  WHEN умова_1 THEN результат_1
  WHEN умова_2 THEN результат_2
  ELSE результат_за_замовчуванням
END
```

Є й коротка форма для порівняння з одним виразом: `CASE status WHEN 'paid' THEN 1 WHEN 'refund' THEN -1 ELSE 0 END`.

### Приклад 1. Сегментація замовлень

```sql
SELECT
  order_id,
  amount,
  CASE
    WHEN amount >= 1000 THEN 'large'
    WHEN amount >= 300  THEN 'medium'
    ELSE 'small'
  END AS order_segment
FROM orders;
```

```output
order_id | amount | order_segment
---------+--------+--------------
1        | 1250   | large
2        | 450    | medium
3        | 120    | small
```

Порядок `WHEN` важливий: замовлення на 1250 підходить під обидві умови, але потрапить у `large`, бо ця умова перша.

### Приклад 2. Умовна агрегація (pivot)

Найчастіший «аналітичний» кейс — порахувати кілька метрик в одному запиті:

```sql
SELECT
  DATE_TRUNC('month', created_at) AS month,
  COUNT(*)                                            AS orders,
  SUM(CASE WHEN status = 'paid'     THEN 1 ELSE 0 END) AS paid_orders,
  SUM(CASE WHEN status = 'refunded' THEN amount ELSE 0 END) AS refunded_amount,
  ROUND(AVG(CASE WHEN status = 'paid' THEN 1.0 ELSE 0 END) * 100, 1) AS paid_rate_pct
FROM orders
GROUP BY 1
ORDER BY 1;
```

### Підводні камені

- Усі гілки `THEN` мають повертати **сумісний тип** (не змішувати число і текст).
- Без `ELSE` неспівпалі рядки отримають `NULL` — це може зламати суми чи фільтри.
- Перевірка `= NULL` не працює, потрібно `WHEN col IS NULL THEN ...`.

### Можуть запитати далі

- **Де ще можна використовувати CASE?** У `ORDER BY` (кастомний порядок), `GROUP BY`, `WHERE`, всередині агрегатів і віконних функцій.
- **Чим CASE відрізняється від COALESCE?** `COALESCE` — частковий випадок: повертає перше не-NULL значення.
