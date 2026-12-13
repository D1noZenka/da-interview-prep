---
category: python
title: Python
order: 4
---

---
id: python-07
num: 7
level: medium
source: course
tags: [python]
---
## Напишіть функцію в Python, яка приймає список чисел і повертає суму парних чисел

> **Коротко:** число парне, якщо остача від ділення на 2 дорівнює нулю (`n % 2 == 0`). Проходимо по списку, відбираємо парні й сумуємо. Найбільш «пітонівський» варіант — генераторний вираз усередині `sum()`.

### Варіант 1. Явний цикл (зрозуміло пояснити на співбесіді)

```python
def sum_even(numbers: list[int]) -> int:
    """Повертає суму парних чисел зі списку."""
    total = 0
    for n in numbers:
        if n % 2 == 0:
            total += n
    return total


print(sum_even([1, 2, 3, 4, 5, 6]))
print(sum_even([-4, 7, 10]))
print(sum_even([]))
```

```output
12
6
0
```

### Варіант 2. Коротко і ідіоматично

```python
def sum_even(numbers: list[int]) -> int:
    return sum(n for n in numbers if n % 2 == 0)
```

Генераторний вираз не створює проміжний список у пам'яті — це плюс для великих даних.

### Варіант 3. NumPy / Pandas (якщо дані вже в масиві)

```python
import numpy as np

arr = np.array([1, 2, 3, 4, 5, 6])
print(arr[arr % 2 == 0].sum())
```

```output
12
```

### На що звернути увагу

- **Порожній список** → `0`, обидва варіанти це обробляють.
- **Від'ємні числа:** `-4 % 2 == 0` у Python дає `True`, тож вони теж враховуються.
- **Не цілі значення:** `4.0 % 2 == 0` — теж `True`. Якщо потрібні лише `int`, можна додати `isinstance(n, int)`.
- **None / рядки** в списку викличуть `TypeError` — варто уточнити в інтерв'юера, чи треба таке обробляти.

### Можуть запитати далі

- Як зробити те саме через `filter` і `lambda`? → `sum(filter(lambda n: n % 2 == 0, numbers))`
- Яка складність алгоритму? → O(n) за часом, O(1) за пам'яттю (для варіантів 1 і 2).

---
id: python-01
num: 1
level: low
source: course
tags: [python]
---
## Які основні типи даних існують в Python і наведіть приклади їх використання?

> **Коротко:** базові **скалярні** типи: `int` (цілі), `float` (дробові), `bool` (True / False), `str` (рядки), `None` (відсутність значення). **Колекції:** `list` (змінюваний упорядкований список), `tuple` (незмінюваний), `dict` (ключ → значення), `set` (унікальні елементи). Для аналітика також важливі типи бібліотек: `datetime`, `Decimal`, NumPy-масиви та pandas `DataFrame` / `Series`.

### Огляд

| Тип | Приклад | Змінюваний | Використання в аналітиці |
|---|---|---|---|
| `int` | `orders = 42` | — | кількості, ID |
| `float` | `cr = 0.034` | — | частки, середні, гроші (обережно з точністю) |
| `bool` | `is_paid = True` | — | прапорці, маски фільтрації |
| `str` | `city = "Київ"` | ні | назви, категорії, текст |
| `None` | `discount = None` | — | відсутнє значення |
| `list` | `[120, 340, 90]` | так | послідовність значень |
| `tuple` | `(50.45, 30.52)` | ні | координати, фіксовані записи, ключі словника |
| `dict` | `{"user_id": 7, "plan": "pro"}` | так | записи, конфіги, JSON, мапінги |
| `set` | `{"ios", "android"}` | так | унікальні значення, перетини множин |

```python
revenue = [1200.5, 980.0, 1530.25]       # list[float]
user = {"id": 7, "name": "Олена", "active": True}
platforms = {"ios", "android", "ios"}    # set → {'ios', 'android'}

print(type(revenue), sum(revenue) / len(revenue))
print(user["name"], len(platforms))
```

```output
<class 'list'> 1236.9166666666667
Олена 2
```

### Нюанси

- `0.1 + 0.2 == 0.3` → `False` через двійкове представлення `float`. Для грошей — `Decimal` або зберігати в копійках (`int`).
- Python — **динамічно типізований**: тип визначає значення, а не змінна; перевірка — `type()` / `isinstance()`.
- Перетворення типів: `int("42")`, `str(3.5)`, `float("1.5")`, `list("abc")`.

---
id: python-02
num: 2
level: low
source: course
tags: [python]
---
## Поясніть різницю між списками (list) і кортежами (tuple). Коли варто використовувати кожен з них?

> **Коротко:** обидва — **впорядковані** колекції з доступом за індексом. **List змінюваний** (можна додавати, видаляти, змінювати елементи), **tuple незмінюваний** після створення. Tuple трохи швидший і легший, може бути ключем словника чи елементом множини. List — для колекцій, що змінюються; tuple — для фіксованих записів.

### Порівняння

| | `list` | `tuple` |
|---|---|---|
| Синтаксис | `[1, 2, 3]` | `(1, 2, 3)` або `1, 2, 3` |
| Змінюваність | так: `append`, `remove`, `sort`, `a[0] = 5` | ні |
| Методи | багато | лише `count`, `index` |
| Пам'ять і швидкість | більше | менше, трохи швидше |
| Ключ у `dict` / елемент `set` | ні (unhashable) | так (якщо всі елементи незмінювані) |

```python
prices = [100, 250, 80]
prices.append(300)          # ок
prices[0] = 110             # ок

point = (50.45, 30.52)
# point[0] = 51             # TypeError: 'tuple' object does not support item assignment

sales = {("Київ", 2026): 1_200_000}   # кортеж як складений ключ
print(prices, sales[("Київ", 2026)])
```

```output
[110, 250, 80, 300] 1200000
```

### Коли що використовувати

- **list** — набір значень, який будуємо або змінюємо: результати в циклі, список файлів, ID для фільтра.
- **tuple** — фіксована структура: координати, пара (min, max), рядок результату БД, кілька значень, які повертає функція (`return mean, std`), ключ словника.

Нюанс: кортеж незмінюваний «поверхнево» — якщо всередині список, сам список змінити можна: `t = ([1], 2); t[0].append(3)`.

---
id: python-03
num: 3
level: medium
source: course
tags: [python]
---
## Напишіть код циклу for, який пройде по словнику і виведе ключі та значення

> **Коротко:** найкращий спосіб — `for key, value in d.items():`. Метод `.items()` повертає пари (ключ, значення), які одразу розпаковуються у дві змінні. Окремо ключі — `d.keys()` (або просто `for key in d`), значення — `d.values()`.

```python
sales = {"Київ": 1_250_000, "Львів": 830_000, "Одеса": 610_000}

for city, revenue in sales.items():
    print(f"{city}: {revenue:,} грн")
```

```output
Київ: 1,250,000 грн
Львів: 830,000 грн
Одеса: 610,000 грн
```

### Варіації, які можуть попросити

```python
# Лише ключі / лише значення
for city in sales:            # те саме, що sales.keys()
    print(city)
print(sum(sales.values()))    # 2690000

# З номером
for i, (city, revenue) in enumerate(sales.items(), start=1):
    print(i, city, revenue)

# Відсортовано за значенням (за спаданням)
for city, revenue in sorted(sales.items(), key=lambda kv: kv[1], reverse=True):
    print(city, revenue)

# Вкладений словник
users = {"u1": {"name": "Анна", "orders": 3}, "u2": {"name": "Богдан", "orders": 1}}
for uid, info in users.items():
    print(uid, info["name"], info["orders"])
```

### Нюанси

- З Python 3.7 словник **зберігає порядок вставки**.
- **Не можна змінювати розмір словника під час ітерації** (`RuntimeError`). Якщо треба видаляти — ітерувати по копії: `for k in list(d):`.
- Dict comprehension: `{k: v * 1.2 for k, v in sales.items()}` — новий словник з перетвореними значеннями.

---
id: python-04
num: 4
level: low
source: course
tags: [python, pandas]
---
## Що таке DataFrame в Pandas і як його можна створити? Наведіть 2-3 способи

> **Коротко:** **DataFrame** — двовимірна таблиця pandas з **іменованими стовпцями** (кожен стовпець — `Series` зі своїм типом) і **індексом** рядків. Це основна структура для аналізу даних у Python, аналог аркуша Excel або SQL-таблиці. Створити можна зі словника, зі списку записів, з NumPy-масиву або (найчастіше) завантаживши файл / результат SQL-запиту.

### Спосіб 1. Зі словника списків (стовпці)

```python
import pandas as pd

df = pd.DataFrame({
    "city":    ["Київ", "Львів", "Одеса"],
    "orders":  [120, 85, 60],
    "revenue": [240_000, 150_000, 98_000],
})
print(df)
```

```output
    city  orders  revenue
0   Київ     120   240000
1  Львів      85   150000
2  Одеса      60    98000
```

### Спосіб 2. Зі списку словників (рядки / записи)

Зручно для JSON з API:

```python
records = [
    {"user_id": 1, "plan": "free"},
    {"user_id": 2, "plan": "pro", "seats": 5},   # відсутні ключі стануть NaN
]
df = pd.DataFrame(records)
```

### Спосіб 3. З файлів і баз даних

```python
df = pd.read_csv("orders.csv", parse_dates=["created_at"])
df = pd.read_excel("report.xlsx", sheet_name="Sales")
df = pd.read_json("events.json")
df = pd.read_sql("SELECT * FROM orders WHERE created_at >= '2026-01-01'", con=engine)
```

### Також

```python
import numpy as np
df = pd.DataFrame(np.random.rand(3, 2), columns=["a", "b"])   # з NumPy-масиву
df = pd.DataFrame([[1, "a"], [2, "b"]], columns=["id", "label"])  # зі списку списків
```

### Перші кроки після створення

`df.head()`, `df.shape`, `df.info()` (типи і пропуски), `df.describe()` (статистика), `df.dtypes`.

---
id: python-05
num: 5
level: low
source: course
tags: [python, pandas]
---
## Як вибрати конкретні стовпці та рядки з DataFrame? Покажіть приклади коду

> **Коротко:** стовпці — `df["col"]` (Series) або `df[["col1", "col2"]]` (DataFrame). Рядки — **за умовою** (boolean indexing): `df[df["revenue"] > 1000]`; **за мітками** — `df.loc[рядки, стовпці]`; **за позицією** — `df.iloc[рядки, стовпці]`. Для умов з кількома частинами — `&`, `|`, `~` і дужки, або `df.query()`.

```python
import pandas as pd

df = pd.DataFrame({
    "order_id": [1, 2, 3, 4],
    "city":     ["Київ", "Львів", "Київ", "Одеса"],
    "amount":   [1200, 450, 3100, 800],
    "status":   ["paid", "paid", "refunded", "paid"],
})
```

### Стовпці

```python
df["amount"]                 # Series
df[["city", "amount"]]       # DataFrame з двома стовпцями
df.filter(like="am")         # стовпці, у назві яких є "am"
```

### Рядки за умовою

```python
df[df["amount"] > 1000]
df[(df["city"] == "Київ") & (df["status"] == "paid")]     # дужки обов'язкові
df[df["city"].isin(["Львів", "Одеса"])]
df[~df["status"].eq("refunded")]                          # заперечення
df.query("amount > 500 and status == 'paid'")
```

### loc і iloc

```python
df.loc[df["amount"] > 1000, ["order_id", "amount"]]   # умова + стовпці за назвами
df.loc[0:2, "city":"amount"]                         # мітки, кінець ВКЛЮЧНО
df.iloc[0:2, 1:3]                                    # позиції, кінець НЕ включно
df.iloc[-1]                                          # останній рядок
```

```output
   order_id  amount
0         1    1200
2         3    3100
```

### Пастки

- `and` / `or` замість `&` / `|` → помилка `The truth value of a Series is ambiguous`.
- `df[df.a > 1]["b"] = 0` — ланцюгове присвоєння, може не змінити `df` (`SettingWithCopyWarning`). Правильно: `df.loc[df.a > 1, "b"] = 0`.
- `loc` включає кінець зрізу, `iloc` — ні.

---
id: python-06
num: 6
level: medium
source: course
tags: [python, pandas]
---
## Що таке групування в Pandas і як використовувати groupby()? Наведіть приклад

> **Коротко:** `groupby()` реалізує схему **split → apply → combine**: розбиває таблицю на групи за значеннями стовпців, застосовує до кожної групи функцію (агрегацію, перетворення, фільтр) і збирає результат. Це аналог `GROUP BY` у SQL. Найчастіше — `df.groupby("col").agg(...)`.

```python
import pandas as pd

df = pd.DataFrame({
    "city":    ["Київ", "Київ", "Львів", "Львів", "Одеса"],
    "channel": ["ads", "organic", "ads", "ads", "organic"],
    "user_id": [1, 2, 3, 3, 5],
    "amount":  [1200, 450, 800, 300, 950],
})

summary = (
    df.groupby("city")
      .agg(orders=("amount", "size"),
           revenue=("amount", "sum"),
           avg_check=("amount", "mean"),
           users=("user_id", "nunique"))
      .sort_values("revenue", ascending=False)
      .reset_index()
)
print(summary)
```

```output
    city  orders  revenue  avg_check  users
0   Київ       2     1650      825.0      2
1  Львів       2     1100      550.0      1
2  Одеса       1      950      950.0      1
```

### Інші корисні варіанти

```python
df.groupby(["city", "channel"])["amount"].sum()              # кілька ключів → MultiIndex
df.groupby("city")["amount"].sum().unstack()                 # (з двома ключами) у широку таблицю
df.pivot_table(index="city", columns="channel", values="amount", aggfunc="sum", fill_value=0)

# transform: результат того ж розміру, що й df — частка замовлення в місті
df["share_in_city"] = df["amount"] / df.groupby("city")["amount"].transform("sum")

# filter: лише міста з виручкою > 1000
df.groupby("city").filter(lambda g: g["amount"].sum() > 1000)

# групування за датою (місяцем)
# df.groupby(pd.Grouper(key="created_at", freq="MS"))["amount"].sum()
```

### Нюанси

- Після `groupby` ключі стають **індексом**; `reset_index()` або `as_index=False` повертає їх у стовпці.
- `NaN` у ключах за замовчуванням **відкидаються**: `dropna=False`, щоб їх зберегти.
- `size` рахує рядки, `count` — не-NaN значення.

---
id: python-08
num: 8
level: medium
source: course
tags: [python, numpy]
---
## Яка різниця між NumPy array і Python списком? Чому NumPy швидший?

> **Коротко:** **список** — універсальний контейнер посилань на об'єкти будь-яких типів. **NumPy array** — **однотипний** масив, що зберігає числа **суцільним блоком пам'яті**, як у C. Операції над масивом **векторизовані**: цикл виконується в скомпільованому C-коді, а не в інтерпретаторі Python. Тому NumPy у десятки разів швидший і займає менше пам'яті.

### Порівняння

| | `list` | `np.ndarray` |
|---|---|---|
| Типи елементів | будь-які, змішані | один тип (`int64`, `float64`, …) |
| Зберігання | масив посилань на об'єкти в різних місцях пам'яті | суцільний блок «сирих» чисел |
| Операції | `[1, 2] * 2 → [1, 2, 1, 2]` (повтор) | `np.array([1, 2]) * 2 → [2, 4]` (поелементно) |
| Математика | цикли / comprehension | векторизовано: `arr.sum()`, `arr.mean()`, `arr * 1.2` |
| Розмір | легко `append` | фіксований; `np.append` створює новий масив |
| Багатовимірність | список списків | справжні n-вимірні масиви, broadcasting |

```python
import numpy as np, timeit

lst = list(range(1_000_000))
arr = np.arange(1_000_000)

print(timeit.timeit(lambda: [x * 2 for x in lst], number=10))
print(timeit.timeit(lambda: arr * 2, number=10))
```

```output
0.45
0.012
```

(конкретні числа залежать від комп'ютера, але різниця — порядки величини)

### Чому NumPy швидший

1. **Векторизація:** один виклик → цикл у C без накладних витрат інтерпретатора на кожен елемент.
2. **Однотипність:** не треба перевіряти тип кожного елемента.
3. **Суцільна пам'ять:** ефективне використання кешу процесора, SIMD-інструкції.
4. **Менше пам'яті:** `int64` — 8 байт, а Python `int` — об'єкт ~28 байт + посилання 8 байт.

pandas побудований поверх NumPy — тому в pandas теж варто уникати циклів по рядках і використовувати векторизовані операції.

---
id: python-09
num: 9
level: medium
source: course
tags: [python, pandas]
---
## Як об'єднати два DataFrame в Pandas? Які є способи?

> **Коротко:** основні способи: **`pd.merge()`** (або `df.merge`) — з'єднання за ключами, як SQL JOIN (`inner`, `left`, `right`, `outer`); **`pd.concat()`** — «склеювання» таблиць одна під одною (рядки) або поруч (стовпці); **`df.join()`** — з'єднання за індексом. Найчастіше аналітик використовує `merge` для JOIN і `concat` для об'єднання однакових вивантажень.

### merge — як SQL JOIN

```python
import pandas as pd

orders = pd.DataFrame({"order_id": [1, 2, 3], "user_id": [10, 11, 99], "amount": [500, 300, 700]})
users  = pd.DataFrame({"user_id": [10, 11, 12], "city": ["Київ", "Львів", "Одеса"]})

df = orders.merge(users, on="user_id", how="left", validate="many_to_one", indicator=True)
print(df)
```

```output
   order_id  user_id  amount   city     _merge
0         1       10     500   Київ       both
1         2       11     300  Львів       both
2         3       99     700    NaN  left_only
```

- `how`: `inner` (за замовчуванням), `left`, `right`, `outer`, `cross`.
- різні назви ключів: `left_on="user_id", right_on="id"`; кілька ключів: `on=["user_id", "date"]`.
- `validate="many_to_one"` — помилка, якщо ключ у правій таблиці не унікальний (захист від розмноження рядків).
- `indicator=True` — стовпець `_merge`, щоб знайти записи без пари.
- однакові назви неключових стовпців отримують суфікси `_x`, `_y` (`suffixes=(...)`).

### concat — склеювання

```python
jan = pd.read_csv("orders_2026_01.csv")
feb = pd.read_csv("orders_2026_02.csv")
all_orders = pd.concat([jan, feb], ignore_index=True)          # одна під одною

wide = pd.concat([df_a, df_b], axis=1)                          # поруч, за індексом
```

### join — за індексом

```python
users_idx = users.set_index("user_id")
orders.join(users_idx, on="user_id", how="left")
```

### Пастки

- **Розмноження рядків** при дублікатах ключа — перевіряти `len()` до і після або використовувати `validate`.
- **Різні типи ключів** (`int` і `str`) — merge не знайде збігів.
- `concat` з різними стовпцями заповнить відсутні `NaN`.

---
id: python-10
num: 10
level: low
source: course
tags: [python, pandas, data-quality]
---
## Як обробити пропущені значення (NaN) в DataFrame?

> **Коротко:** спершу **знайти і зрозуміти** пропуски: `df.isna().sum()`. Далі — залежно від причини і частки: **видалити** (`dropna`), **заповнити** (`fillna` константою, медіаною, середнім по групі, попереднім значенням — `ffill`, інтерполяцією) або **залишити** і позначити окремою категорією / прапорцем.

### Знайти

```python
df.isna().sum()                         # кількість пропусків по стовпцях
df.isna().mean().mul(100).round(1)      # частка, %
df[df["city"].isna()]                   # рядки з пропуском у city
```

### Видалити

```python
df.dropna()                             # рядки з будь-яким пропуском
df.dropna(subset=["user_id", "amount"]) # лише якщо пропуск у ключових стовпцях
df.dropna(axis=1, thresh=int(len(df) * 0.7))   # стовпці, де заповнено < 70%
```

### Заповнити

```python
df["discount"] = df["discount"].fillna(0)                       # знижки немає = 0
df["city"] = df["city"].fillna("Невідомо")                      # категорія
df["age"] = df["age"].fillna(df["age"].median())                # медіана стійка до викидів
df["price"] = df["price"].fillna(df.groupby("category")["price"].transform("median"))  # по групі
df["stock"] = df.sort_values("date").groupby("sku")["stock"].ffill()   # часовий ряд
df["temp"] = df["temp"].interpolate()                           # лінійна інтерполяція
```

### Як обрати стратегію

| Ситуація | Рішення |
|---|---|
| пропусків < 1–5%, випадкові | видалити рядки |
| NaN має зміст («немає знижки») | заповнити змістовним значенням |
| числова ознака з викидами | медіана (краще за загальну — по групі) |
| часовий ряд | `ffill` / інтерполяція |
| пропуск сам є сигналом | залишити + прапорець `df["age_missing"] = df["age"].isna()` |

### Пастки

- Пропуски можуть бути «замасковані»: `""`, `"N/A"`, `-1`, `0`. Замінити: `df.replace(["", "N/A"], pd.NA)` або `na_values=` у `read_csv`.
- Заповнення середнім **занижує дисперсію** і може спотворити кореляції.
- `NaN != NaN` — для перевірки завжди `isna()`.

---
id: python-11
num: 11
level: low
source: course
tags: [python, dataviz]
---
## Створіть простий графік за допомогою matplotlib або seaborn для візуалізації даних

> **Коротко:** базовий шаблон matplotlib: `fig, ax = plt.subplots()` → метод графіка (`ax.bar`, `ax.plot`, `ax.hist`, `ax.scatter`) → заголовок і підписи осей → `plt.show()`. seaborn будує поверх matplotlib і зручніше працює з DataFrame: `sns.barplot(data=df, x=..., y=...)`.

### matplotlib: стовпчикова діаграма

```python
import matplotlib.pyplot as plt
import pandas as pd

df = pd.DataFrame({
    "month":   ["Січ", "Лют", "Бер", "Кві", "Тра", "Чер"],
    "revenue": [120, 135, 128, 160, 172, 190],   # тис. грн
})

fig, ax = plt.subplots(figsize=(8, 4))
colors = ["#9db4e8"] * (len(df) - 1) + ["#2563eb"]       # акцент на останньому місяці
bars = ax.bar(df["month"], df["revenue"], color=colors)

ax.bar_label(bars)                                       # підписи значень
ax.set_title("Виручка зросла на 58% за пів року", fontweight="bold")
ax.set_ylabel("Виручка, тис. грн")
ax.spines[["top", "right"]].set_visible(False)            # менше «шуму»
ax.grid(axis="y", alpha=0.3)

plt.tight_layout()
plt.show()
```

<figure>
  <img src="images/python-bar-chart.svg" alt="Стовпчикова діаграма виручки за шість місяців, останній стовпчик виділено синім">
  <figcaption>Результат: стовпчики з підписами, акцент кольором на останньому місяці.</figcaption>
</figure>

### seaborn: той самий графік і ще два приклади

```python
import seaborn as sns

sns.barplot(data=df, x="month", y="revenue", color="#2563eb")

# розподіл суми чека
sns.histplot(data=orders, x="amount", bins=30, kde=True)

# залежність з лінією регресії
sns.regplot(data=ads, x="spend", y="sales")
```

### Що згадати на співбесіді

- Обрати **тип графіка під питання** (порівняння — bar, динаміка — line, розподіл — hist / box, залежність — scatter).
- Заголовок-висновок, підписи осей з одиницями, прибрати зайві рамки.
- `plt.savefig("chart.png", dpi=150, bbox_inches="tight")` — зберегти для звіту.
- Для інтерактивних графіків — plotly.

---
id: python-12
num: 12
level: low
source: course
tags: [python, process]
---
## Поясніть життєвий цикл проекту аналізу даних. Які етапи ви пройшли в курсі?

> **Коротко:** життєвий цикл: **1) постановка задачі → 2) збір даних → 3) очищення і підготовка → 4) розвідувальний аналіз (EDA) → 5) аналіз / моделювання → 6) візуалізація і комунікація результатів → 7) впровадження рекомендацій і моніторинг**. Друга частина питання — про **ваш досвід**: розкажіть про конкретний проєкт з курсу за цими етапами.

### Етапи і інструменти Python

| Етап | Що робимо | Інструменти |
|---|---|---|
| Постановка задачі | бізнес-питання, метрики успіху, гіпотези | — |
| Збір даних | SQL, API, файли | `pd.read_sql`, `requests`, `pd.read_csv` |
| Очищення | типи, пропуски, дублікати, викиди | `pandas`: `astype`, `fillna`, `drop_duplicates` |
| EDA | описова статистика, розподіли, кореляції | `describe`, `groupby`, `seaborn` |
| Аналіз | сегментація, когорти, тести, регресія | `scipy.stats`, `statsmodels`, `sklearn` |
| Комунікація | графіки, дашборд, висновки | `matplotlib`, Tableau / Power BI / Looker Studio |
| Моніторинг | метрики після впровадження | дашборди, алерти |

Детальніше про етапи — у питанні «Опишіть повний процес аналізу даних» (розділ Google Sheets).

### Шаблон відповіді про курс (заповніть своїми даними)

> **Проєкт:** _[назва, напр. «Аналіз продажів інтернет-магазину» / «Аналіз A/B-тесту нової сторінки оплати»]_.
>
> **Задача:** _[яке бізнес-питання вирішували]_.
>
> **Дані:** _[джерело, обсяг: «таблиці замовлень і користувачів у BigQuery, ~500 тис. рядків»]_.
>
> **Підготовка:** _[що чистили: дублікати, пропуски, формати дат, об'єднання таблиць]_.
>
> **Аналіз:** _[що робили: когорти, воронка, статистичний тест, сегментація]_.
>
> **Візуалізація:** _[інструмент і що показували: «дашборд у Tableau з динамікою виручки і retention»]_.
>
> **Результат / висновок:** _[головний інсайт і рекомендація: «конверсія на мобільних нижча на 30% через крок X — рекомендували спростити форму»]_.
>
> **Що б зробив інакше:** _[рефлексія — інтерв'юери це цінують]_.

Порада: розповідайте за структурою **STAR** (Situation, Task, Action, Result) і тримайтеся 2–3 хвилин.

---
id: python-13
num: 13
level: medium
source: course
tags: [python, pandas, data-quality]
---
## Як у Pandas перевірити, чи є в DataFrame дублікати, і видалити їх?

> **Коротко:** `df.duplicated()` повертає булеву маску дублікатів (за всіма стовпцями або за `subset`), `df.duplicated().sum()` — їх кількість. Видалити — `df.drop_duplicates()`, з параметрами `subset` (які стовпці порівнювати) і `keep` (`'first'`, `'last'` або `False` — видалити всі копії).

```python
import pandas as pd

df = pd.DataFrame({
    "order_id": [1, 2, 2, 3, 4],
    "user_id":  [10, 11, 11, 12, 10],
    "amount":   [500, 300, 300, 700, 250],
    "updated_at": pd.to_datetime(["2026-11-01", "2026-11-02", "2026-11-03", "2026-11-03", "2026-11-04"]),
})

print(df.duplicated().sum())                         # повні дублікати рядків
print(df.duplicated(subset=["order_id"]).sum())      # дублікати за ключем
print(df[df.duplicated(subset=["order_id"], keep=False)])   # показати всі копії
```

```output
0
1
   order_id  user_id  amount updated_at
1         2       11     300 2026-11-02
2         2       11     300 2026-11-03
```

Повних дублікатів немає (різний `updated_at`), але за `order_id` — є.

### Видалення

```python
df.drop_duplicates()                                       # повні дублікати
df.drop_duplicates(subset=["order_id"], keep="first")      # залишити першу копію

# залишити НАЙНОВІШИЙ запис по кожному замовленню
latest = (df.sort_values("updated_at")
            .drop_duplicates(subset=["order_id"], keep="last"))

df["order_id"].is_unique        # True / False — швидка перевірка ключа
```

### Нюанси

- Спершу **з'ясувати причину** дублікатів: подвійне вивантаження, JOIN, що розмножив рядки, оновлення запису. Від цього залежить, яку копію залишати.
- Дублікати в тексті можуть «ховатися» за регістром і пробілами: спершу `str.strip().str.lower()`.
- `drop_duplicates` повертає новий DataFrame; індекс залишається з «дірками» — `reset_index(drop=True)`.

---
id: python-vectorization
level: high
source: extra
tags: [python, pandas, performance]
---
## Чому в Pandas варто уникати циклів і apply по рядках? Як прискорити обробку великого DataFrame?

> **Коротко:** цикл `for` / `iterrows()` / `apply(axis=1)` виконує Python-код **для кожного рядка** — це повільно. Векторизовані операції pandas / NumPy працюють над **цілими стовпцями** в C-коді і швидші в десятки-сотні разів. Для прискорення: векторизація (`np.where`, `np.select`, `.str`, `.dt`), правильні типи (`category`, менші числові типи), читання лише потрібних стовпців, обробка частинами, а для дуже великих даних — SQL, Polars, DuckDB.

### Приклад: категоризація замовлень

```python
import numpy as np
import pandas as pd

df = pd.DataFrame({"amount": np.random.randint(10, 5000, 1_000_000)})

# ❌ повільно: Python-функція на кожен рядок
def segment(row):
    if row["amount"] >= 1000: return "large"
    if row["amount"] >= 300:  return "medium"
    return "small"
df["seg"] = df.apply(segment, axis=1)           # ~ секунди

# ✅ швидко: векторизовано
df["seg"] = np.select(
    [df["amount"] >= 1000, df["amount"] >= 300],
    ["large", "medium"],
    default="small",
)                                               # ~ десятки мілісекунд

# ✅ або для інтервалів
df["seg"] = pd.cut(df["amount"], bins=[0, 300, 1000, np.inf], labels=["small", "medium", "large"], right=False)
```

### Інші прийоми

| Прийом | Приклад |
|---|---|
| Векторні методи для рядків і дат | `df["email"].str.split("@").str[1]`, `df["ts"].dt.month` |
| Тип `category` для повторюваних рядків | `df["city"] = df["city"].astype("category")` — менше пам'яті, швидший groupby |
| Менші числові типи | `pd.to_numeric(df["qty"], downcast="integer")` |
| Читати лише потрібне | `pd.read_csv(path, usecols=[...], dtype={...}, parse_dates=[...])` |
| Обробка частинами | `for chunk in pd.read_csv(path, chunksize=500_000): ...` |
| Формат Parquet замість CSV | колонковий, стиснутий, зберігає типи |
| Агрегувати в БД | `GROUP BY` у SQL і вивантажувати вже агреговане |
| Інші інструменти | Polars (багатопотоковий), DuckDB (SQL по файлах), Dask / Spark (кластер) |

### Як знайти «вузьке місце»

`%timeit` у Jupyter, `df.info(memory_usage="deep")` для пам'яті, профайлер `%prun`.

### Коли apply — нормально

Для невеликих даних, для складної логіки, яку важко векторизувати, або для `groupby(...).apply(...)` по відносно невеликій кількості груп.

---
id: python-timeseries
level: high
source: extra
tags: [python, pandas]
---
## Як працювати з часовими рядами в Pandas: resample, rolling, shift?

> **Коротко:** для часових рядів потрібен **DatetimeIndex** (або стовпець дати + `pd.Grouper`). `resample("W")` / `resample("MS")` — **перегрупування за періодом** (дні → тижні / місяці), `rolling(7)` — **ковзні вікна** (ковзне середнє за 7 днів), `shift(1)` / `pct_change()` — **порівняння з попереднім періодом** (ріст день до дня, рік до року).

```python
import pandas as pd

orders = pd.read_csv("orders.csv", parse_dates=["created_at"])

daily = (orders.set_index("created_at")
               .resample("D")["amount"].sum()        # виручка по днях (пропущені дні = 0)
               .to_frame("revenue"))

daily["ma_7"]     = daily["revenue"].rolling(7, min_periods=7).mean()   # ковзне середнє
daily["dod_pct"]  = daily["revenue"].pct_change() * 100                 # день до дня, %
daily["wow_pct"]  = (daily["revenue"] / daily["revenue"].shift(7) - 1) * 100   # той самий день тижня минулого тижня

monthly = daily["revenue"].resample("MS").sum()                         # MS — початок місяця
yoy = monthly.pct_change(12) * 100                                      # рік до року

print(daily.tail(3))
```

```output
            revenue      ma_7  dod_pct  wow_pct
created_at
2026-11-28   184200  151871.4     41.6     22.3
2026-11-29   120500  153300.0    -34.6      9.0
2026-11-30    99800  152557.1    -17.2     -4.9
```

### Корисне

- **Частоти:** `D` (день), `W` / `W-MON` (тиждень з понеділка), `MS` / `ME` (початок / кінець місяця), `QS`, `YS`, `h` (година).
- **Агрегати в resample:** `.agg({"amount": "sum", "order_id": "nunique"})`.
- **Часові пояси:** `tz_localize("UTC").tz_convert("Europe/Kyiv")` — інакше день «зсувається».
- **Пропущені дати:** `resample` створює їх автоматично; для `groupby` по датах — `reindex(pd.date_range(...))`.
- **Компоненти дати:** `.dt.dayofweek`, `.dt.hour`, `.dt.to_period("M")` — сезонність по днях тижня і годинах.

### Навіщо ковзне середнє і WoW

Щоденні дані «шумлять» і мають тижневу сезонність (вихідні). Ковзне середнє за 7 днів згладжує шум, а порівняння з тим самим днем минулого тижня прибирає вплив дня тижня.

---
id: python-pivot-melt
level: medium
source: extra
tags: [python, pandas]
---
## Як перетворювати таблицю з «довгого» формату в «широкий» і навпаки (pivot_table, melt)?

> **Коротко:** **довгий** (long) формат — одне спостереження на рядок: `дата | канал | виручка`. **Широкий** (wide) — значення розгорнуті в стовпці: `дата | ads | organic | email`. `pivot_table` перетворює long → wide (з агрегацією), `melt` — wide → long. Довгий формат зручний для groupby, seaborn і BI-інструментів, широкий — для звітів і порівняння поруч.

```python
import pandas as pd

long = pd.DataFrame({
    "month":   ["2026-10", "2026-10", "2026-11", "2026-11", "2026-11"],
    "channel": ["ads", "organic", "ads", "organic", "ads"],
    "revenue": [100, 60, 120, 70, 30],
})

wide = long.pivot_table(index="month", columns="channel", values="revenue",
                        aggfunc="sum", fill_value=0, margins=True, margins_name="Total")
print(wide)
```

```output
channel  ads  organic  Total
month
2026-10  100       60    160
2026-11  150       70    220
Total    250      130    380
```

Зворотне перетворення:

```python
back = (wide.drop(index="Total", columns="Total")
            .reset_index()
            .melt(id_vars="month", var_name="channel", value_name="revenue"))
```

### Нюанси

- `pivot` (без `_table`) **не агрегує** і падає з помилкою, якщо є дублікати пари index / columns. `pivot_table` агрегує (за замовчуванням — `mean`, тому `aggfunc` краще вказувати явно).
- Альтернатива: `groupby([...]).sum().unstack()` / `stack()`.
- `crosstab(df.a, df.b)` — швидка таблиця частот (і з `normalize=True` — частки).
