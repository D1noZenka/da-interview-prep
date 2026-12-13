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

---
id: sql-01
num: 1
level: low
source: course
tags: [sql, databases]
---
## Поясніть різницю між реляційними та нереляційними базами даних. Коли використовувати кожен тип?

> **Коротко:** **реляційні** (SQL) БД зберігають дані в таблицях зі строгою схемою і зв'язками через ключі: PostgreSQL, MySQL, MS SQL, BigQuery. **Нереляційні** (NoSQL) — гнучкі формати: документи (MongoDB), ключ-значення (Redis), колонкові (Cassandra), графові (Neo4j). Реляційні — коли важливі цілісність, транзакції та складні запити; NoSQL — коли потрібні гнучка схема, горизонтальне масштабування і дуже швидкий доступ за ключем.

### Порівняння

| | Реляційні (SQL) | Нереляційні (NoSQL) |
|---|---|---|
| Структура | таблиці, рядки, стовпці | документи, пари ключ-значення, графи, широкі стовпці |
| Схема | фіксована, задається наперед | гнучка, може відрізнятися між записами |
| Зв'язки | JOIN через первинні / зовнішні ключі | зазвичай денормалізовані (вкладені дані) |
| Транзакції | ACID | часто BASE (eventual consistency), залежить від системи |
| Масштабування | переважно вертикальне | горизонтальне (шардинг) |
| Мова запитів | SQL | своя API / мова (у MongoDB — JSON-подібні запити) |

### Коли що

- **SQL:** фінанси, замовлення, облік, CRM, аналітичні сховища — де дані структуровані, а помилки неприпустимі.
- **NoSQL:** каталоги з різними атрибутами товарів (документи), кеш і сесії (Redis), логи й події у великих обсягах, соціальні графи.

Для аналітика: майже вся аналітика робиться в **реляційних / аналітичних сховищах** (BigQuery, Snowflake, ClickHouse, Redshift), куди дані з NoSQL зазвичай вивантажуються через ETL.

### Можуть запитати далі

- Що таке ACID? (Atomicity, Consistency, Isolation, Durability — гарантії транзакцій)
- Що таке OLTP vs OLAP? (транзакційні системи для операцій vs аналітичні для запитів по великих обсягах)

---
id: sql-02
num: 2
level: low
source: course
tags: [sql]
---
## Що таке функція CAST в SQL?

> **Коротко:** `CAST` **перетворює значення з одного типу даних в інший**: текст у число, рядок у дату, число в текст. Синтаксис: `CAST(вираз AS тип)`. У PostgreSQL є коротка форма `вираз::тип`, у BigQuery — `SAFE_CAST`, яка повертає `NULL` замість помилки.

### Приклади

```sql
SELECT
  CAST('2026-03-15' AS DATE)       AS order_date,
  CAST('199.90' AS NUMERIC(10, 2)) AS price,
  CAST(user_id AS VARCHAR)         AS user_id_text,
  CAST(amount AS INTEGER)          AS amount_int,   -- дробову частину буде відкинуто або округлено (залежить від СУБД)
  created_at::date                 AS created_day   -- PostgreSQL-скорочення
FROM orders;
```

### Типові задачі аналітика

- **Ціле ділення:** у PostgreSQL `5 / 2 = 2`. Щоб отримати частку, перетворюємо: `CAST(paid AS NUMERIC) / total` або `paid * 1.0 / total`.
- **Дати з тексту** після імпорту CSV.
- **Об'єднання таблиць**, де ключ в одній — число, в іншій — текст.
- **Конкатенація** числа з рядком.

### Пастки

- Неможливе перетворення (`CAST('abc' AS INT)`) — помилка. У BigQuery — `SAFE_CAST`, у SQL Server — `TRY_CAST`, у PostgreSQL треба фільтрувати регулярним виразом.
- `CAST` у `WHERE` або `JOIN` по стовпцю може **вимкнути використання індексу** і сповільнити запит.

### Можуть запитати далі

- Чим `CAST` відрізняється від `CONVERT`? (`CONVERT` — специфічна для SQL Server / MySQL, дає додаткові параметри формату; `CAST` — стандарт ANSI)

---
id: sql-03
num: 3
level: low
source: course
tags: [metrics, marketing]
---
## Поясніть різницю між маркетинговими метриками CPM, CPC та CPA. Як їх розрахувати?

> **Коротко:** це три моделі оцінки вартості реклами за різними етапами воронки. **CPM** — ціна за 1000 показів (охоплення), **CPC** — ціна за клік (трафік), **CPA** — ціна за цільову дію (покупку, реєстрацію). Що нижче по воронці, то ближче метрика до бізнес-результату.

### Формули

$$
CPM = \frac{\text{Витрати}}{\text{Покази}} \times 1000 \qquad
CPC = \frac{\text{Витрати}}{\text{Кліки}} \qquad
CPA = \frac{\text{Витрати}}{\text{Конверсії}}
$$

Зв'язок між ними через CTR і конверсію (CR):

$$
CPC = \frac{CPM}{1000 \times CTR}, \qquad CPA = \frac{CPC}{CR}
$$

### Приклад

Витрати 10 000 грн, 500 000 показів, 5 000 кліків, 100 покупок:

- CPM = 10 000 / 500 000 × 1000 = **20 грн**
- CPC = 10 000 / 5 000 = **2 грн**
- CPA = 10 000 / 100 = **100 грн**

### Коли яка метрика важлива

| Метрика | Мета кампанії | Обмеження |
|---|---|---|
| CPM | впізнаваність бренду, охоплення | не каже, чи хтось зацікавився |
| CPC | залучення трафіку на сайт | клік ≠ покупка |
| CPA | продажі, реєстрації (performance) | залежить від якості сайту, не лише реклами |

### SQL-приклад

```sql
SELECT
  campaign,
  SUM(cost)                                   AS cost,
  ROUND(SUM(cost) * 1000.0 / NULLIF(SUM(impressions), 0), 2) AS cpm,
  ROUND(SUM(cost) * 1.0    / NULLIF(SUM(clicks), 0), 2)      AS cpc,
  ROUND(SUM(cost) * 1.0    / NULLIF(SUM(conversions), 0), 2) AS cpa
FROM ad_stats
GROUP BY campaign
ORDER BY cpa;
```

`NULLIF(..., 0)` захищає від ділення на нуль.

### Можуть запитати далі

- Як CPA пов'язаний з CAC? (CPA — вартість будь-якої цільової дії в рекламі; CAC — повна вартість залучення платного клієнта, включно з іншими витратами)
- Що таке ROAS? (дохід від реклами / витрати на рекламу)

---
id: sql-04
num: 4
level: low
source: course
tags: [metrics, marketing]
---
## Що таке CTR і чому він важливий для аналізу ефективності реклами? Як його покращити?

> **Коротко:** **CTR (Click-Through Rate)** — частка показів, що закінчилися кліком: $CTR = \frac{\text{Кліки}}{\text{Покази}} \times 100\%$. Показує, наскільки оголошення **релевантне і привабливе** для аудиторії. Високий CTR знижує вартість кліку в аукціонних системах (Google, Meta), бо платформа «винагороджує» релевантну рекламу.

### Приклад

10 000 показів, 250 кліків → CTR = 250 / 10 000 = **2,5%**.

### Чому важливий

- **Індикатор креативу і таргетингу:** низький CTR — оголошення не чіпляє або показується не тим людям.
- **Впливає на ціну:** у Google Ads CTR входить у Quality Score → вищий CTR = нижчий CPC.
- **Порівняння варіантів:** A/B-тести креативів, заголовків.

### Обмеження

- CTR — **не мета сама по собі**: клікбейтне оголошення дає високий CTR, але низьку конверсію і високий CPA.
- Норми дуже різні: пошукова реклама — кілька %, медійна — десяті частки %.
- Порівнювати треба в одному каналі й форматі.

### Як покращити

1. **Таргетинг:** точніша аудиторія, мінус-слова в пошуку, виключення нерелевантних плейсментів.
2. **Креатив:** чіткий оффер, вигода в заголовку, заклик до дії, якісне зображення / відео.
3. **Релевантність:** ключове слово в тексті оголошення, різні оголошення для різних сегментів.
4. **Розширення оголошень** (sitelinks, ціни, відгуки) — більше місця і довіри.
5. **Тестування:** регулярні A/B-тести креативів, боротьба з «вигоранням» (частота показів).

### SQL

```sql
SELECT ad_id,
       SUM(clicks) * 100.0 / NULLIF(SUM(impressions), 0) AS ctr_pct
FROM ad_stats
WHERE date >= CURRENT_DATE - INTERVAL '30 days'
GROUP BY ad_id
HAVING SUM(impressions) >= 1000   -- відсікаємо оголошення з малою кількістю показів
ORDER BY ctr_pct DESC;
```

---
id: sql-06
num: 6
level: low
source: course
tags: [sql]
---
## Що таке COALESCE функція і як вона допомагає при роботі з NULL значеннями?

> **Коротко:** `COALESCE(a, b, c, ...)` **повертає перше значення, яке не є NULL**. Використовується, щоб підставити значення за замовчуванням замість `NULL`: `COALESCE(discount, 0)`, `COALESCE(city, 'Невідомо')`, або взяти перше доступне з кількох полів.

### Приклади

```sql
-- 1. Значення за замовчуванням
SELECT order_id, amount - COALESCE(discount, 0) AS net_amount
FROM orders;

-- 2. Перше доступне контактне поле
SELECT user_id, COALESCE(mobile_phone, work_phone, email, 'немає контакту') AS contact
FROM users;

-- 3. Після LEFT JOIN — нулі замість NULL для користувачів без замовлень
SELECT u.user_id, COALESCE(SUM(o.amount), 0) AS revenue
FROM users u
LEFT JOIN orders o ON o.user_id = u.user_id
GROUP BY u.user_id;
```

### Чому NULL — проблема

- **Арифметика:** `100 - NULL = NULL` — весь вираз стає NULL.
- **Порівняння:** `NULL = NULL` не TRUE, а NULL. Тому `WHERE col = NULL` не працює, потрібно `IS NULL`.
- **Агрегати:** `SUM`, `AVG`, `COUNT(col)` **ігнорують NULL**. `AVG` по стовпцю з NULL рахує середнє лише за заповненими значеннями. Іноді це правильно, іноді треба `AVG(COALESCE(col, 0))` — залежить від змісту.
- **Конкатенація:** у більшості СУБД `'a' || NULL = NULL`.

### Пастка

Заміна NULL на 0 **змінює зміст**: «оцінки немає» і «оцінка 0» — різні речі. Підставляйте значення свідомо.

### Можуть запитати далі

- Чим `COALESCE` відрізняється від `IFNULL` / `ISNULL` / `NVL`? (це аналоги для двох аргументів у різних СУБД; `COALESCE` — стандарт і приймає будь-яку кількість)
- Що робить `NULLIF(a, b)`? (повертає NULL, якщо a = b; класика — `x / NULLIF(y, 0)`)

---
id: sql-07
num: 7
level: high
source: course
tags: [sql, databases]
---
## Поясніть різницю між VIEW та MATERIALIZED VIEW в SQL. Коли використовувати кожен?

> **Коротко:** **VIEW** — це збережений **запит**: даних не зберігає, при кожному зверненні запит виконується заново, тому дані завжди актуальні. **MATERIALIZED VIEW** — збережений **результат** запиту на диску: читається швидко, але дані актуальні на момент останнього **оновлення (refresh)**. VIEW — для зручності й контролю доступу; materialized — для важких агрегацій, які часто читають.

### Порівняння

| | VIEW | MATERIALIZED VIEW |
|---|---|---|
| Що зберігає | лише текст запиту | фізичний результат |
| Актуальність | завжди свіжі дані | на момент останнього REFRESH |
| Швидкість читання | як у вихідного запиту | як у звичайної таблиці, можна індексувати |
| Місце на диску | майже не займає | займає |
| Оновлення | не потрібне | вручну, за розкладом або інкрементально (залежить від СУБД) |

### Приклад (PostgreSQL)

```sql
-- Звичайне представлення: зручна «таблиця» з оплаченими замовленнями
CREATE VIEW paid_orders AS
SELECT order_id, user_id, amount, created_at
FROM orders
WHERE status = 'paid';

-- Матеріалізоване: важка щоденна агрегація для дашборду
CREATE MATERIALIZED VIEW daily_revenue AS
SELECT DATE(created_at) AS day, COUNT(*) AS orders, SUM(amount) AS revenue
FROM orders
WHERE status = 'paid'
GROUP BY 1;

CREATE INDEX ON daily_revenue (day);

-- Оновлення (CONCURRENTLY — не блокує читання, потрібен унікальний індекс)
REFRESH MATERIALIZED VIEW daily_revenue;
```

### Коли що використовувати

**VIEW:**
- сховати складність (JOIN-и і фільтри) за простою назвою;
- єдине визначення бізнес-логіки («що таке активний користувач»);
- обмежити доступ: дати аналітикам VIEW без персональних даних.

**MATERIALIZED VIEW:**
- дашборди, що читають ті самі важкі агрегати багато разів;
- дані, яким не обов'язково бути «до секунди» свіжими (оновлення раз на годину / ніч);
- у BigQuery — зменшення обсягу сканованих даних, а отже й вартості.

### Ризики

- Звичайний VIEW поверх VIEW поверх VIEW — повільні запити, які важко оптимізувати.
- Materialized view може «тихо» застаріти, якщо refresh зламався — варто показувати час оновлення.

### Можуть запитати далі

- Чи можна змінювати дані через VIEW? (прості VIEW з однієї таблиці — інколи так, updatable views; складні — ні)
- Чим materialized view відрізняється від окремої таблиці, яку перезаписує ETL? (по суті те саме, але СУБД сама зберігає визначення і вміє оновлювати)

---
id: sql-08
num: 8
level: medium
source: course
tags: [marketing, sql]
---
## Що таке UTM-маркери і як їх аналізувати за допомогою SQL для відстеження ефективності кампаній?

> **Коротко:** UTM-мітки — це **параметри в URL**, які кажуть системі аналітики, звідки прийшов користувач: `utm_source` (джерело), `utm_medium` (тип трафіку), `utm_campaign` (кампанія), а також `utm_content` і `utm_term`. У SQL ми витягуємо ці параметри з URL або з полів сесій, групуємо і рахуємо трафік, конверсії, витрати й ROI по джерелах і кампаніях.

### Приклад посилання

```text
https://shop.com/sale?utm_source=facebook&utm_medium=cpc&utm_campaign=black_friday&utm_content=video_1
```

| Параметр | Що означає | Приклад |
|---|---|---|
| `utm_source` | звідки (платформа) | google, facebook, newsletter |
| `utm_medium` | тип каналу | cpc, email, social, referral |
| `utm_campaign` | назва кампанії | black_friday_2026 |
| `utm_content` | варіант креативу / посилання | video_1, banner_top |
| `utm_term` | ключове слово (пошукова реклама) | купити кросівки |

### Витягнути UTM з URL (PostgreSQL)

```sql
SELECT
  session_id,
  SUBSTRING(landing_url FROM 'utm_source=([^&]+)')   AS utm_source,
  SUBSTRING(landing_url FROM 'utm_medium=([^&]+)')   AS utm_medium,
  SUBSTRING(landing_url FROM 'utm_campaign=([^&]+)') AS utm_campaign
FROM sessions;
```

У BigQuery — `REGEXP_EXTRACT(landing_url, r'utm_source=([^&]+)')`.

### Аналіз ефективності кампаній

```sql
WITH s AS (
  SELECT
    LOWER(COALESCE(utm_source, '(direct)'))  AS source,
    LOWER(COALESCE(utm_campaign, '(none)'))  AS campaign,
    session_id, user_id
  FROM sessions
  WHERE session_date BETWEEN '2026-11-01' AND '2026-11-30'
)
SELECT
  s.source, s.campaign,
  COUNT(DISTINCT s.session_id)                         AS sessions,
  COUNT(DISTINCT o.order_id)                           AS orders,
  ROUND(COUNT(DISTINCT o.order_id) * 100.0 / COUNT(DISTINCT s.session_id), 2) AS cr_pct,
  COALESCE(SUM(o.amount), 0)                           AS revenue
FROM s
LEFT JOIN orders o ON o.session_id = s.session_id
GROUP BY 1, 2
ORDER BY revenue DESC;
```

Далі приєднуємо таблицю витрат по кампаніях і рахуємо CPA, ROAS, ROMI.

### Пастки

- **Неконсистентне написання:** `Facebook`, `facebook`, `fb` — нормалізуємо через `LOWER` і довідник-мапінг; краще мати правила неймінгу UTM у команді.
- **Втрата міток** при редиректах, у застосунках, через блокувальники.
- **Модель атрибуції:** last click, first click, лінійна — та сама кампанія може виглядати по-різному.

### Можуть запитати далі

- Як порахувати first-touch vs last-touch атрибуцію в SQL? (`ROW_NUMBER() OVER (PARTITION BY user_id ORDER BY session_start)` — перша / остання сесія до покупки)

---
id: sql-09
num: 9
level: medium
source: course
tags: [sql, databases]
---
## Поясніть концепцію JSON в контексті баз даних та як з ним працювати в SQL

> **Коротко:** JSON — текстовий формат для **напівструктурованих даних** (об'єкти й масиви з довільними полями). У БД його зберігають у полі типу `JSON` / `JSONB` (PostgreSQL) або `JSON` (BigQuery, MySQL), коли структура змінюється або вкладена: параметри подій, атрибути товарів, відповіді API. SQL має функції, щоб **витягувати поля**, **розгортати масиви** в рядки і фільтрувати за вмістом.

### Приклад даних

```json
{
  "event": "purchase",
  "device": {"os": "Android", "version": "14"},
  "items": [
    {"sku": "A1", "price": 499},
    {"sku": "B7", "price": 120}
  ]
}
```

### PostgreSQL (JSONB)

```sql
SELECT
  payload ->> 'event'                 AS event,        -- ->> повертає текст
  payload -> 'device' ->> 'os'        AS os,           -- ->  повертає JSON (для вкладеності)
  (payload #>> '{device,version}')::int AS os_version
FROM events
WHERE payload @> '{"event": "purchase"}';             -- містить пару ключ-значення (працює з GIN-індексом)

-- Розгорнути масив items у рядки
SELECT e.id, item ->> 'sku' AS sku, (item ->> 'price')::numeric AS price
FROM events e
CROSS JOIN LATERAL jsonb_array_elements(e.payload -> 'items') AS item;
```

### BigQuery

```sql
SELECT
  JSON_VALUE(payload, '$.device.os')            AS os,
  JSON_VALUE(item, '$.sku')                     AS sku,
  CAST(JSON_VALUE(item, '$.price') AS NUMERIC)  AS price
FROM events,
UNNEST(JSON_QUERY_ARRAY(payload, '$.items')) AS item;
```

### Коли JSON доречний і коли ні

- ✅ Атрибути, що відрізняються між записами; сирі події й логи; швидке прототипування.
- ❌ Поля, за якими постійно фільтрують, групують і з'єднують — їх краще винести в окремі стовпці: так швидше, з типами й валідацією.

### Пастки

- Значення з JSON — **текст**, треба `CAST` для чисел і дат.
- Відсутній ключ дає `NULL` без помилки — легко пропустити друкарську помилку в назві поля.
- У PostgreSQL `JSONB` краще за `JSON`: бінарний формат, швидший пошук, індекси.

---
id: sql-10
num: 10
level: high
source: course
tags: [sql, databases, bigquery]
---
## Що особливого в BigQuery порівняно з традиційними БД? Які обмеження потрібно враховувати?

> **Коротко:** BigQuery — **serverless аналітичне сховище** Google Cloud: не треба адмініструвати сервери, воно **колонкове** і розподіляє запит на тисячі вузлів, тому сканує терабайти за секунди. Оплата за **обсяг прочитаних даних** (або за зарезервовані слоти). Обмеження: це OLAP, а не транзакційна БД — немає індексів у звичному сенсі, дорогі дрібні оновлення, вартість залежить від того, як написаний запит.

### Особливості

| | Традиційна БД (PostgreSQL, MySQL) | BigQuery |
|---|---|---|
| Призначення | OLTP: багато дрібних читань / записів | OLAP: аналітичні запити по великих обсягах |
| Зберігання | рядкове | **колонкове** — читаються лише потрібні стовпці |
| Інфраструктура | свій сервер, налаштування, індекси | serverless, масштабується автоматично |
| Оплата | за сервер | за скановані байти (on-demand) або слоти |
| Оптимізація | індекси | **партиціювання і кластеризація** |
| Типи | плоскі таблиці | вкладені й повторювані поля: `STRUCT`, `ARRAY` |

Додатково: інтеграція з GA4 (експорт подій), Looker Studio, BigQuery ML (моделі прямо в SQL), публічні датасети.

### Обмеження і на що зважати

1. **Вартість = скановані дані.** `SELECT *` по великій таблиці дорогий, навіть з `LIMIT 10` — LIMIT не зменшує сканування.
2. **Партиції.** Фільтр за полем партиціювання (дата) обмежує сканування; без нього читається вся таблиця.
3. **DML-операції** (`UPDATE`, `DELETE`) — для пакетних змін, не для частих дрібних; є квоти.
4. **Немає первинних / зовнішніх ключів з примусовою перевіркою** — цілісність контролюється в ETL.
5. **Затримка запиту** — секунди, не мілісекунди: не підходить як бекенд для застосунку.
6. **Особливості SQL:** `UNNEST` для масивів, `SAFE_CAST`, `SAFE_DIVIDE`, `QUALIFY` для фільтрації віконних функцій, дати в UTC.

### Як писати економні запити

```sql
SELECT user_id, event_name, event_timestamp         -- лише потрібні стовпці
FROM `project.analytics.events_*`                    -- шардовані таблиці GA4
WHERE _TABLE_SUFFIX BETWEEN '20261101' AND '20261130' -- обмежуємо дні
  AND event_name = 'purchase';
```

Перед запуском дивимося оцінку «This query will process X GB» у редакторі.

### Можуть запитати далі

- Чим партиціювання відрізняється від кластеризації? (партиція — фізичний поділ таблиці за датою / числом, дозволяє не читати зайві частини; кластеризація — сортування даних усередині партицій за кількома стовпцями для швидших фільтрів)
- Як працювати з даними GA4 в BigQuery? (таблиці `events_YYYYMMDD`, `UNNEST(event_params)` для параметрів)

---
id: sql-11
num: 11
level: medium
source: course
tags: [sql]
---
## У чому різниця між агрегатними функціями (наприклад, SUM(), AVG()) та віконними функціями (OVER())?

> **Коротко:** **агрегатна функція з `GROUP BY` згортає** групу рядків в один: з 1000 замовлень отримуємо 10 рядків — по одному на місто. **Віконна функція (`OVER`) рахує по групі рядків, але залишає кожен рядок**: біля кожного замовлення можна показати суму по місту, ранг, накопичувальний підсумок чи значення попереднього рядка.

### Приклад

```sql
-- Агрегат: один рядок на користувача
SELECT user_id, SUM(amount) AS total
FROM orders
GROUP BY user_id;

-- Віконна: кожне замовлення залишається, але з додатковими обчисленнями
SELECT
  user_id, order_id, created_at, amount,
  SUM(amount)  OVER (PARTITION BY user_id)                       AS user_total,
  amount * 100.0 / SUM(amount) OVER (PARTITION BY user_id)       AS share_pct,
  SUM(amount)  OVER (PARTITION BY user_id ORDER BY created_at)   AS running_total,
  ROW_NUMBER() OVER (PARTITION BY user_id ORDER BY created_at)   AS order_number,
  LAG(created_at) OVER (PARTITION BY user_id ORDER BY created_at) AS prev_order_at
FROM orders;
```

```output
user_id | order_id | amount | user_total | running_total | order_number
--------+----------+--------+------------+---------------+-------------
1       | 101      | 200    | 500        | 200           | 1
1       | 105      | 300    | 500        | 500           | 2
2       | 102      | 150    | 150        | 150           | 1
```

### Складові вікна

- `PARTITION BY` — на які групи ділити (як GROUP BY, але без згортання);
- `ORDER BY` — порядок усередині групи (для рангів, накопичувальних сум, LAG / LEAD);
- рамка `ROWS BETWEEN ...` — які рядки брати, наприклад ковзне середнє за 7 днів: `AVG(revenue) OVER (ORDER BY day ROWS BETWEEN 6 PRECEDING AND CURRENT ROW)`.

### Типові віконні функції

- ранжування: `ROW_NUMBER`, `RANK`, `DENSE_RANK`, `NTILE`;
- зсув: `LAG`, `LEAD`, `FIRST_VALUE`, `LAST_VALUE`;
- агрегати як вікна: `SUM`, `AVG`, `COUNT`, `MIN`, `MAX` з `OVER`.

### Пастки

- Віконні функції **не можна використовувати у `WHERE`** — вони обчислюються після нього. Фільтр — через підзапит / CTE або `QUALIFY` (BigQuery, Snowflake).
- `SUM(...) OVER (ORDER BY ...)` без явної рамки за замовчуванням рахує `RANGE ... CURRENT ROW` — однакові значення ORDER BY потрапляють в один крок.

---
id: sql-12
num: 12
level: medium
source: course
tags: [sql, performance]
---
## Поясніть принципи оптимізації SQL запитів для роботи з великими обсягами даних

> **Коротко:** головна ідея — **читати і обробляти якомога менше даних**: вибирати лише потрібні стовпці, фільтрувати якомога раніше (особливо за партиціями й індексами), агрегувати до JOIN, уникати зайвих `DISTINCT` і функцій над індексованими полями у фільтрах. Перевіряти план виконання через `EXPLAIN`.

### Практичні правила

1. **Без `SELECT *`.** Особливо в колонкових сховищах (BigQuery, ClickHouse) — платимо і чекаємо за кожен стовпець.
2. **Фільтрувати рано.** Умови у `WHERE` або всередині CTE до JOIN. Обмежувати період дат.
3. **Партиції та індекси.** Фільтр по полю партиціювання / індексу. Не обгортати його функцією:

```sql
-- погано: індекс по created_at не використовується
WHERE DATE(created_at) = '2026-11-01'
-- добре
WHERE created_at >= '2026-11-01' AND created_at < '2026-11-02'
```

4. **Агрегувати до JOIN.** Спершу `GROUP BY` у великій таблиці, потім приєднувати довідник — менше рядків у з'єднанні.
5. **Правильні JOIN.** З'єднувати за ключами з однаковим типом; стежити, щоб JOIN не «розмножив» рядки (many-to-many).
6. **`EXISTS` замість `IN` з великим підзапитом**, `UNION ALL` замість `UNION`, якщо дублікатів немає (UNION робить дорогий DISTINCT).
7. **Уникати зайвого `DISTINCT` і `ORDER BY`** у проміжних кроках — сортування дороге.
8. **Наближені функції** для великих обсягів: `APPROX_COUNT_DISTINCT` у BigQuery.
9. **Попередньо агреговані таблиці / materialized views** для дашбордів замість щоразу рахувати по сирих подіях.
10. **`EXPLAIN` / `EXPLAIN ANALYZE`** — подивитися, де повне сканування (Seq Scan), який тип JOIN, скільки рядків.

### Можуть запитати далі

- Що таке індекс і чому він не завжди допомагає? (структура для швидкого пошуку, як зміст книжки; при виборі великої частки таблиці повне сканування швидше, а індекси уповільнюють запис)
- CTE чи підзапит — що швидше? (у сучасних СУБД зазвичай однаково; CTE — заради читабельності)

---
id: sql-13
num: 13
level: medium
source: course
tags: [sql]
---
## Як можна знайти друге за величиною значення у стовпці за допомогою SQL-запиту?

> **Коротко:** три класичні способи: **підзапит з `MAX`** (`MAX` серед значень менших за максимум), **`DENSE_RANK()`** (найгнучкіше — працює для N-го значення і по групах) або **`ORDER BY ... LIMIT 1 OFFSET 1`** з `DISTINCT`. Важливо уточнити, що робити з **дублікатами** і коли значень менше двох.

### Спосіб 1. Підзапит з MAX

```sql
SELECT MAX(salary) AS second_max
FROM employees
WHERE salary < (SELECT MAX(salary) FROM employees);
```

Простий і зрозумілий; якщо другого значення немає — поверне `NULL`.

### Спосіб 2. DENSE_RANK (рекомендований)

```sql
WITH ranked AS (
  SELECT salary, DENSE_RANK() OVER (ORDER BY salary DESC) AS rnk
  FROM employees
)
SELECT DISTINCT salary
FROM ranked
WHERE rnk = 2;
```

Легко змінити на N-те значення або на «друге за величиною в кожному відділі»: додати `PARTITION BY department`.

### Спосіб 3. LIMIT / OFFSET

```sql
SELECT DISTINCT salary
FROM employees
ORDER BY salary DESC
LIMIT 1 OFFSET 1;
```

Без `DISTINCT` при зарплатах 100, 100, 90 повернеться 100 — тобто «другий рядок», а не «друге значення».

### Чому DENSE_RANK, а не RANK чи ROW_NUMBER

Значення: 100, 100, 90.

| | ROW_NUMBER | RANK | DENSE_RANK |
|---|---|---|---|
| 100 | 1 | 1 | 1 |
| 100 | 2 | 1 | 1 |
| 90 | 3 | **3** | **2** |

З `RANK` рангу 2 немає взагалі, з `ROW_NUMBER` друге місце — знову 100. `DENSE_RANK` дає саме «друге за величиною значення» = 90.

---
id: sql-joins
level: low
source: extra
tags: [sql]
---
## Які типи JOIN існують у SQL і чим вони відрізняються?

> **Коротко:** **INNER JOIN** — лише рядки, що мають пару в обох таблицях. **LEFT JOIN** — усі рядки лівої таблиці + пари з правої (якщо пари немає — NULL). **RIGHT JOIN** — дзеркально. **FULL OUTER JOIN** — усі рядки з обох таблиць. **CROSS JOIN** — кожен рядок з кожним (декартів добуток). **SELF JOIN** — таблиця з'єднується сама з собою.

### Приклад

`users`: 1 Анна, 2 Богдан, 3 Віра. `orders`: (101, user 1), (102, user 1), (103, user 4).

| JOIN | Результат |
|---|---|
| `INNER` | Анна–101, Анна–102 |
| `LEFT` (users ← orders) | Анна–101, Анна–102, Богдан–NULL, Віра–NULL |
| `RIGHT` | Анна–101, Анна–102, NULL–103 |
| `FULL` | усі п'ять рядків вище, без дублів |
| `CROSS` | 3 × 3 = 9 рядків |

```sql
-- Користувачі без жодного замовлення (anti-join)
SELECT u.user_id, u.name
FROM users u
LEFT JOIN orders o ON o.user_id = u.user_id
WHERE o.order_id IS NULL;
```

### Пастки

- **Розмноження рядків:** якщо ключ не унікальний з обох боків, кількість рядків множиться і суми завищуються. Перевіряємо `COUNT(*)` до і після JOIN.
- **Фільтр по правій таблиці у `WHERE`** перетворює LEFT JOIN на INNER: `WHERE o.status = 'paid'` викидає користувачів без замовлень. Умову треба перенести в `ON`.
- **NULL у ключах** не з'єднуються між собою.

### Можуть запитати далі

- Як знайти записи, що є в одній таблиці і відсутні в іншій? (LEFT JOIN + `IS NULL`, `NOT EXISTS` або `EXCEPT`)
- Що таке SELF JOIN і де він потрібен? (ієрархія «співробітник — керівник», порівняння подій одного користувача)

---
id: sql-where-having
level: low
source: extra
tags: [sql]
---
## Чим відрізняється WHERE від HAVING?

> **Коротко:** **`WHERE` фільтрує рядки до групування**, **`HAVING` фільтрує групи після `GROUP BY`** і може використовувати агрегати. «Замовлення дорожчі за 100» — `WHERE amount > 100`; «клієнти, у яких сума замовлень більша за 1000» — `HAVING SUM(amount) > 1000`.

```sql
SELECT user_id, COUNT(*) AS orders, SUM(amount) AS revenue
FROM orders
WHERE status = 'paid'            -- фільтр рядків: лише оплачені замовлення
  AND created_at >= '2026-01-01'
GROUP BY user_id
HAVING COUNT(*) >= 3             -- фільтр груп: лише клієнти з 3+ замовленнями
ORDER BY revenue DESC;
```

### Деталі

- У `WHERE` **не можна** використовувати агрегатні функції — групування ще не відбулося.
- Умову, яку можна записати у `WHERE`, краще писати саме там: менше рядків потрапить у групування — запит швидший.
- `HAVING` можна використовувати і без `GROUP BY` — тоді вся таблиця вважається однією групою.

---
id: sql-order
level: medium
source: extra
tags: [sql]
---
## У якому порядку виконуються частини SQL-запиту?

> **Коротко:** логічний порядок відрізняється від порядку написання: **FROM / JOIN → WHERE → GROUP BY → HAVING → SELECT (і віконні функції) → DISTINCT → ORDER BY → LIMIT**. Звідси правила: псевдонім з `SELECT` не можна використати у `WHERE`, агрегат не можна поставити у `WHERE`, а віконну функцію не можна фільтрувати без підзапиту.

| Крок | Частина | Що відбувається |
|---|---|---|
| 1 | `FROM`, `JOIN` | збираємо вихідний набір рядків |
| 2 | `WHERE` | фільтруємо рядки |
| 3 | `GROUP BY` | групуємо |
| 4 | `HAVING` | фільтруємо групи |
| 5 | `SELECT` | обчислюємо вирази, агрегати, віконні функції, псевдоніми |
| 6 | `DISTINCT` | прибираємо дублікати |
| 7 | `ORDER BY` | сортуємо (тут псевдоніми вже доступні) |
| 8 | `LIMIT` / `OFFSET` | обрізаємо результат |

### Наслідки на практиці

```sql
-- ❌ Помилка: псевдонім revenue ще не існує на кроці WHERE
SELECT user_id, SUM(amount) AS revenue FROM orders WHERE revenue > 100 GROUP BY user_id;

-- ✅ Правильно
SELECT user_id, SUM(amount) AS revenue FROM orders GROUP BY user_id HAVING SUM(amount) > 100;

-- ✅ Фільтр по віконній функції — через CTE
WITH r AS (
  SELECT *, ROW_NUMBER() OVER (PARTITION BY user_id ORDER BY created_at) AS rn
  FROM orders
)
SELECT * FROM r WHERE rn = 1;   -- перше замовлення кожного користувача
```

Деякі СУБД (PostgreSQL, MySQL) дозволяють псевдоніми в `GROUP BY` і `ORDER BY` — це розширення, а не стандарт.

---
id: sql-cte
level: medium
source: extra
tags: [sql]
---
## Що таке CTE (WITH) і чим він відрізняється від підзапиту?

> **Коротко:** CTE (Common Table Expression) — **іменований тимчасовий результат** всередині одного запиту, оголошений через `WITH`. По суті це підзапит, винесений нагору з назвою. Переваги: читабельність, можливість використати той самий результат кілька разів, рекурсія. На продуктивність у сучасних СУБД зазвичай не впливає.

```sql
WITH paid AS (
  SELECT user_id, amount, created_at
  FROM orders
  WHERE status = 'paid'
),
user_stats AS (
  SELECT user_id, COUNT(*) AS orders, SUM(amount) AS revenue
  FROM paid
  GROUP BY user_id
)
SELECT
  CASE WHEN orders = 1 THEN 'one-time' ELSE 'repeat' END AS segment,
  COUNT(*)      AS users,
  AVG(revenue)  AS avg_revenue
FROM user_stats
GROUP BY 1;
```

Той самий запит з вкладеними підзапитами читався б «зсередини назовні» і був би значно важчий.

### CTE vs підзапит vs тимчасова таблиця

| | CTE | Підзапит | Тимчасова таблиця |
|---|---|---|---|
| Область дії | один запит | місце, де написаний | сесія |
| Повторне використання | так, за назвою | треба копіювати | так |
| Рекурсія | так (`WITH RECURSIVE`) | ні | ні |
| Індекси | ні | ні | так |

### Рекурсивний CTE (ієрархії, ряди дат)

```sql
WITH RECURSIVE days AS (
  SELECT DATE '2026-11-01' AS day
  UNION ALL
  SELECT day + 1 FROM days WHERE day < DATE '2026-11-30'
)
SELECT day FROM days;   -- календар без пропусків для LEFT JOIN з даними
```

---
id: sql-retention
level: high
source: extra
tags: [sql, metrics]
---
## Як порахувати когортний retention за допомогою SQL?

> **Коротко:** 1) визначаємо **когорту** кожного користувача — дату першої дії (реєстрації / першої покупки); 2) для кожної активності рахуємо **номер періоду** від когорти (день 0, 1, 7… або місяць 0, 1, 2…); 3) рахуємо унікальних користувачів за когортою і періодом; 4) ділимо на розмір когорти.

```sql
WITH first_seen AS (                       -- 1. когорта користувача
  SELECT user_id, DATE_TRUNC('month', MIN(created_at))::date AS cohort_month
  FROM orders
  GROUP BY user_id
),
activity AS (                              -- 2. номер місяця від когорти
  SELECT DISTINCT
    o.user_id,
    f.cohort_month,
    (EXTRACT(YEAR FROM o.created_at) - EXTRACT(YEAR FROM f.cohort_month)) * 12
      + (EXTRACT(MONTH FROM o.created_at) - EXTRACT(MONTH FROM f.cohort_month)) AS month_n
  FROM orders o
  JOIN first_seen f USING (user_id)
),
counts AS (                                -- 3. активні за когортою і місяцем
  SELECT cohort_month, month_n, COUNT(*) AS users
  FROM activity
  GROUP BY 1, 2
)
SELECT                                     -- 4. частка від розміру когорти
  cohort_month,
  month_n,
  users,
  ROUND(users * 100.0 / FIRST_VALUE(users) OVER (PARTITION BY cohort_month ORDER BY month_n), 1) AS retention_pct
FROM counts
ORDER BY cohort_month, month_n;
```

```output
cohort_month | month_n | users | retention_pct
-------------+---------+-------+--------------
2026-09-01   | 0       | 1200  | 100.0
2026-09-01   | 1       | 312   | 26.0
2026-09-01   | 2       | 228   | 19.0
2026-10-01   | 0       | 1350  | 100.0
2026-10-01   | 1       | 378   | 28.0
```

Результат розгортається у **когортну таблицю** (когорти в рядках, місяці в стовпцях) у BI-інструменті або через умовну агрегацію `SUM(CASE WHEN month_n = 1 THEN ...)`.

### На що звернути увагу

- `FIRST_VALUE(users)` = розмір когорти (місяць 0), бо в місяці 0 активні всі.
- **Незавершені періоди:** для когорти минулого місяця «місяць 2» ще не настав — це не нуль, а відсутність даних.
- Визначення активності (будь-яка подія чи покупка) і classic vs rolling retention — домовитися заздалегідь.
