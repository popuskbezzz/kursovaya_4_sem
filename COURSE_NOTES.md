# Методические заметки к курсовой работе

**Тема:** Веб-приложение для планирования семейного бюджета  
**Студент:** Меликджанян София Артемовна, ИКБО-15-24, РТУ МИРЭА

---

## Соответствие требованиям задания

### HTML5 / CSS3

- `index.html` — семантическая разметка, lang="ru", viewport meta, подключение шрифта Inter
- `src/styles/global.css` — CSS Custom Properties (переменные темы), CSS Reset, темёмная тема через `[data-theme="dark"]`
- CSS Modules в каждом компоненте — изолированные стили без конфликтов имён
- Адаптивная вёрстка: Sidebar на десктопе, BottomNav на мобильных (`max-width: 767px`)
- Flex и Grid для раскладки карточек, форм, панелей

### TypeScript

- Строгий режим: `strict: true`, `noImplicitAny`, `strictNullChecks` в `tsconfig.json`
- Все типы приложения в `src/types/index.ts`: `Transaction`, `Category`, `User`, `Goal`, `AppSettings`
- Enum-подобные типы: `BudgetScope`, `TransactionType`, `UserRole`, `ThemeType`
- Generics в хуках: `useLocalStorage<T>`, `useDebounce<T>`
- Типизированные Redux хуки: `useAppDispatch`, `useAppSelector`
- Zod выводит типы форм через `z.infer<typeof schema>`

### React 18

- `ReactDOM.createRoot` (новый root API)
- `React.StrictMode` в `main.tsx`
- Функциональные компоненты, хуки
- `useRef` для Chart.js canvas
- `useEffect` для загрузки данных и уничтожения графиков
- Кастомные хуки: `useToast`, `useLocalStorage`, `useDebounce`
- `<dialog>` нативный элемент для модальных окон

### React Router v6

- `createBrowserRouter` с вложенными маршрутами
- `<Outlet>` в `AppLayout` для дочерних страниц
- `ProtectedRoute` — обёртка с перенаправлением на `/login`
- `useNavigate`, `useParams` в компонентах
- Маршрут редактирования: `/transactions/:id/edit`

### Redux Toolkit

- `configureStore` с 5 слайсами: auth, transactions, categories, goals, ui
- `createSlice` — reducers и actions
- `createAsyncThunk` — асинхронные операции CRUD через API
- `createSelector` — мемоизированные вычисляемые селекторы в `src/app/store/selectors.ts`
- Ключевые селекторы (всё вычисляется на клиенте):
  - `selectCurrentBalance` — текущий баланс (scoped, не зависит от фильтров UI)
  - `selectScopedTransactions` — транзакции текущего режима бюджета (personal/family)
  - `selectFilteredTransactions` — с применением поисковых фильтров UI
  - `selectIncomeTotal` / `selectExpenseTotal` — итоги на `selectScopedTransactions` (не на filtered)
  - `selectRecentTransactions` — 5 последних с явной сортировкой по дате
  - `selectExpenseByCategory` — данные для круговой диаграммы
  - `selectDynamicsData` — данные для линейного графика
  - `selectBudgetHints` — подсказки анализа бюджета
  - `selectCategoryLimitStatuses` — статусы лимитов по категориям
  - `selectDailyLimit` — дневной лимит трат

### React Hook Form + Zod

- `zodResolver` связывает схему с формой
- Схемы в `src/schemas/index.ts`: `transactionSchema`, `categorySchema`, `goalSchema`
- Все сообщения об ошибках на русском языке
- Поле `amount` — положительное число
- Поле `comment` — опционально, максимум 200 символов
- `goalSchema` — кросс-поле валидация: `currentAmount <= targetAmount` через `.refine()`
- `setValue` используется для программной установки `categoryId` после создания новой категории прямо из формы транзакции

### json-server (Mock REST API)

- Порт 3001, данные в `db.json`
- Ресурсы: `transactions`, `categories`, `goals`, `users`
- Сортировка: `GET /transactions?_sort=date&_order=desc`
- `apiClient` в `src/api/client.ts` — обёртка над `fetch` с обработкой ошибок
- Прямые запросы к `http://localhost:3001` через константу `API_BASE_URL`

### localStorage

- 4 ключа (константа `LS_KEYS` в `src/types/index.ts`)
- Сессия: `budget_app_userId`, `budget_app_budgetMode`
- Настройки UI: `budget_app_theme`
- Фильтры: `budget_app_lastFilters`
- Синхронизация в Redux слайсах при изменении состояния

### Chart.js

- Прямой API без обёрток (raw canvas API)
- `ExpenseChart` — `Doughnut` (расходы по категориям)
- `DynamicsChart` — `Line` с `fill: true` (динамика доходов и расходов)
- Ручная регистрация элементов: `Chart.register(...)`
- Уничтожение экземпляра при размонтировании: `chartRef.current?.destroy()`

### Адаптивный дизайн

- `AppLayout` — условный рендеринг `Sidebar` / `BottomNav`
- CSS медиа-запросы в `global.css` и модулях компонентов
- `max-width: 767px` — мобильная версия с нижней навигацией
- Sidebar фиксирован на десктопе, скрыт на мобильных

---

## Структура для главы 2 (Проектирование)

### 2.1 Архитектура приложения

Архитектура «толстого клиента» (Thick Client):
- Сервер (`json-server`) отвечает только за хранение и CRUD операций с данными
- Все вычисления (баланс, аналитика, подсказки, лимиты) выполняются на frontend
- Данные загружаются в Redux store один раз, затем фильтруются и трансформируются через мемоизированные селекторы

Схема для диаграммы:
```
Пользователь → React UI → Redux Store → json-server (db.json)
                              ↓
                    Вычисления на клиенте
                    (calculations.ts + selectors.ts)
```

### 2.2 Модель данных

Основные сущности (TypeScript интерфейсы в `src/types/index.ts`):

**Transaction** — операция доходов/расходов:
```typescript
{
  id: string;
  type: 'income' | 'expense';
  amount: number;
  categoryId: string;
  date: string;        // ISO 8601
  comment?: string;
  budgetScope: 'personal' | 'family';
  isRecurring: boolean;
  userId: string;
  createdAt: string;
  updatedAt: string;
}
```

**Category** — категория операции:
```typescript
{
  id: string;
  name: string;
  type: 'income' | 'expense';
  color: string;       // HEX
  icon: string;        // emoji
  budgetScope: 'personal' | 'family' | 'both';
  limit?: number;      // лимит расходов в месяц
  isQuickAccess: boolean;
  userId: string;
}
```

### 2.3 Компонентная архитектура

Дерево компонентов (упрощённо):
```
App
└── AppProviders (Redux + Router)
    ├── LoginPage
    └── ProtectedRoute
        └── AppLayout
            ├── Sidebar (desktop)
            ├── Header
            ├── BottomNav (mobile)
            ├── ToastContainer
            └── <Outlet>
                ├── DashboardPage
                ├── TransactionsPage
                ├── TransactionFormPage
                ├── CategoriesPage
                ├── AnalyticsPage
                ├── GoalsPage
                └── SettingsPage
```

---

## Структура для главы 3 (Реализация)

### 3.1 Листинги для включения в работу

**Листинг 1** — Схема валидации транзакции (Zod):  
`src/schemas/index.ts` → `transactionSchema`

**Листинг 2** — Мемоизированный селектор фильтрации транзакций:  
`src/app/store/selectors.ts` → `selectFilteredTransactions`

**Листинг 3** — Расчёт баланса и итогов за период:  
`src/utils/calculations.ts` → `calculateBalance`, `calculatePeriodTotals`

**Листинг 4** — Вычисление дневного лимита до конца месяца:  
`src/utils/calculations.ts` → `calculateDailyLimit`

**Листинг 5** — Построение данных для графика динамики:  
`src/utils/calculations.ts` → `buildDynamicsData`

**Листинг 6** — Генерация подсказок бюджета:  
`src/utils/calculations.ts` → `generateBudgetHints`

**Листинг 7** — Мемоизированный селектор фильтрации транзакций:  
`src/app/store/selectors.ts` → `selectFilteredTransactions`, `selectScopedTransactions`

**Листинг 8** — Клиент API с обработкой ошибок:  
`src/api/client.ts` — класс `ApiError` и `apiClient`

**Листинг 9** — Redux thunk создания транзакции:  
`src/app/store/slices/transactionsSlice.ts` → `createTransaction`

**Листинг 10** — Chart.js инициализация (Doughnut):  
`src/components/charts/ExpenseChart.tsx`

**Листинг 11** — Unit-тесты бизнес-логики (фрагмент):  
`src/tests/calculations.test.ts` → группа `calculateBalance` или `getCategoryLimitStatuses`

### 3.2 Скриншоты для включения в работу

| № | Где делать | URL / действие | Что показывает |
|---|-----------|----------------|----------------|
| 1 | Браузер | `/login` | Выбор демо-профиля, карточки пользователей |
| 2 | Браузер | `/dashboard` (Личный бюджет) | Баланс, income/expense, дневной лимит, режим «Личный» |
| 3 | Браузер | `/dashboard` (Семейный бюджет) | Тот же экран, переключён режим → видно как данные меняются |
| 4 | Браузер | `/transactions` | Список транзакций с фильтрами |
| 5 | Браузер | `/transactions/new` | Форма добавления, тип расход/доход, валидация |
| 6 | Браузер | `/transactions/new` → «+ Новая категория» | Модальное окно создания категории из формы транзакции |
| 7 | Браузер | `/categories` | Карточки категорий с лимитами, вкладки Расходы/Доходы |
| 8 | Браузер | `/analytics` | Doughnut chart расходов + линейный график динамики |
| 9 | Браузер | `/analytics` → период «Последние 6 мес.» | Полный обзор аналитики + статус лимитов |
| 10 | Браузер | `/goals` | Карточки целей с прогресс-барами |
| 11 | Браузер | `/settings` | Настройки: профиль, режим бюджета, тема, localStorage |
| 12 | Браузер | `/settings` → «🌙 Тёмная» | Весь интерфейс в тёмной теме |
| 13 | DevTools → Toggle device (375px) | `/dashboard` | Мобильный вид: нижняя навигация с emoji-иконками |
| 14 | DevTools → 375px | `/transactions` | Мобильные фильтры, карточки транзакций |
| 15 | DevTools Application → Local Storage | — | Ключи localStorage (userId, budgetMode, theme) |

**Порядок скриншотов для КР:**  
Рисунок 1 = вход, Рисунок 2 = Dashboard, Рисунок 3 = Транзакции, Рисунок 4 = Аналитика (charts), Рисунок 5 = Категории, Рисунок 6 = Цели, Рисунок 7 = Настройки, Рисунок 8 = мобильная версия, Рисунок 9 = тёмная тема, Рисунок 10 = localStorage.

### 3.3 Описание ключевых алгоритмов

**Алгоритм фильтрации по budgetScope:**  
json-server не поддерживает условие OR в query-параметрах. Поэтому все категории загружаются с сервера, а фильтрация по `budgetScope === 'both'` выполняется на клиенте в селекторе `selectCurrentCategories`.

**Алгоритм «Подсказки бюджета»:**  
Детерминированный анализ трат:
1. Проверить превышение лимитов категорий → предупреждение
2. Проверить приближение к лимиту (>80%) → предупреждение
3. Сравнить расходы текущего месяца с предыдущим → информация
4. Проверить наличие целей накопления → мотивирующий совет
Максимум 4 подсказки за раз.

**Inline создание категории:**  
В форме транзакции кнопка «+ Новая» открывает модальное окно с `QuickCategoryForm`. После успешного создания через `createCategory` thunk результат сохраняется в Redux, и вызывается `setValue('categoryId', newId)` — React Hook Form автоматически выбирает новую категорию в форме.

---

## Демо-данные для защиты

Приложение содержит 138 демонстрационных транзакций за 6 месяцев (декабрь 2024 — май 2025). Тестовое покрытие: 84 теста (Vitest + React Testing Library), охватывают все функции `calculations.ts`, Zod-схемы, граничные случаи и пользовательские сценарии.

- Регулярные платежи: зарплата, аренда, ЖКХ, подписки, абонементы
- Переменные расходы: продукты, кафе, транспорт, одежда, медицина
- Общесемейные и личные операции
- Превышение лимита в категории «Кафе» для демонстрации предупреждений

### Сценарий для демонстрации на защите

1. Запустить `npm start`
2. Войти как Алексей (владелец)
3. Переключиться в семейный режим → показать расширение данных
4. Перейти в Аналитику → показать диаграммы
5. Создать новую транзакцию → создать категорию inline прямо из формы
6. Отредактировать транзакцию (`/transactions/:id/edit`)
7. Зайти в Настройки → переключить тему
8. Открыть DevTools → Application → Local Storage → показать ключи
9. Сузить окно до 375px → показать мобильную версию с BottomNav

---

## Ответы на возможные вопросы комиссии

**Q: Почему json-server, а не реальный бэкенд?**  
A: Задание — курсовая по frontend-разработке. json-server выполняет роль mock REST API для демонстрации клиент-серверного взаимодействия без написания серверного кода.

**Q: Где хранятся пароли?**  
A: Нигде — приложение использует демо-аутентификацию. Пользователь выбирает профиль из списка. `currentUserId` сохраняется в localStorage как идентификатор сессии.

**Q: Это AI-аналитика?**  
A: Нет. «Подсказки бюджета» — детерминированный алгоритм: анализирует числовые данные по заданным правилам (превышение лимитов, сравнение с прошлым месяцем). Никакие AI/ML модели не используются.

**Q: Почему Chart.js без react-chartjs-2?**  
A: Задание требует использования Chart.js. Прямой API (raw canvas) демонстрирует понимание работы с нативными API браузера без лишних зависимостей.

**Q: Как обеспечивается производительность при большом количестве транзакций?**  
A: Через мемоизированные селекторы Redux (`createSelector`). Пересчёт происходит только при изменении зависимых данных, а не при каждом рендере.

---

## Соответствие листу задания

Проверочная таблица: каждое требование из задания → где реализовано → чем доказать на защите.

### Обязательная функциональность

| Требование | Статус | Файл(ы) реализации | Листинг / скриншот |
|-----------|--------|-------------------|--------------------|
| Список транзакций (доходы / расходы) | ✅ | `src/features/transactions/TransactionsPage.tsx` | Скриншот 3 (Транзакции) |
| Форма добавления транзакции (RHF + Zod) | ✅ | `src/features/transactions/TransactionFormPage.tsx`, `src/schemas/index.ts` | Листинг 1 (transactionSchema), Скриншот 4 |
| Форма редактирования транзакции | ✅ | `src/features/transactions/TransactionFormPage.tsx` — маршрут `/transactions/:id/edit` | Скриншот 5 (форма с заполненными полями) |
| Управление категориями (CRUD) | ✅ | `src/features/categories/CategoriesPage.tsx`, `src/app/store/slices/categoriesSlice.ts` | Скриншот 5 (Категории) |
| Фильтрация по дате и типу операции | ✅ | `src/features/transactions/TransactionsPage.tsx`, `src/utils/calculations.ts` | Листинг 2 (selectFilteredTransactions) |
| Расчёт текущего баланса | ✅ | `src/utils/calculations.ts` → `calculateBalance`, `src/app/store/selectors.ts` → `selectCurrentBalance` | Листинг 3, Скриншот 2 |
| Расчёт итогов за период | ✅ | `src/utils/calculations.ts` → `calculatePeriodTotals` | Листинг 3 |
| Настройки (сохранение через localStorage) | ✅ | `src/features/settings/SettingsPage.tsx`, `src/utils/localStorage.ts` | Скриншот 7, Скриншот 10 (DevTools) |
| Диаграмма расходов по категориям (Chart.js) | ✅ | `src/components/charts/ExpenseChart.tsx` | Листинг 10, Скриншот 4 |
| График динамики доходов/расходов (Chart.js) | ✅ | `src/components/charts/DynamicsChart.tsx`, `src/utils/calculations.ts` → `buildDynamicsData` | Листинг 5, Скриншот 4 |
| REST API через json-server (транзакции) | ✅ | `src/api/client.ts`, `src/api/transactions.ts`, `db.json` | Листинг 8 (ApiError + apiClient) |
| REST API через json-server (категории) | ✅ | `src/api/categories.ts` | Листинг 8 |
| Unit-тесты для расчётных функций | ✅ | `src/tests/calculations.test.ts` — 59 тестов | Листинг 11, скриншот вывода Vitest |
| Unit-тесты для Zod-схем | ✅ | `src/tests/schemas.test.ts` — 16 тестов | Листинг 11 |
| RTL-тесты компонентов (LoginPage, TransactionsPage) | ✅ | `src/tests/components.test.tsx` — 9 тестов | Листинг 11 |
| Инструкция по запуску и деплою | ✅ | `README.md` | — |
| Адаптивная вёрстка | ✅ | `src/styles/global.css`, CSS Modules всех компонентов | Скриншот 8 (375px mobile), Скриншот 9 (тёмная тема) |

### Технический стек

| Технология | Статус | Где применена |
|-----------|--------|---------------|
| HTML5 (семантическая разметка) | ✅ | `index.html`, все компоненты используют семантические теги, `<dialog>` для модалок |
| CSS3 (Custom Properties, адаптивность) | ✅ | `src/styles/global.css` — тема, CSS Variables, media queries |
| CSS Modules | ✅ | `.module.css` в каждом компоненте |
| TypeScript strict | ✅ | `tsconfig.json`: `strict: true`, `noImplicitAny`, `strictNullChecks` |
| Все типы в `src/types/index.ts` | ✅ | `Transaction`, `Category`, `User`, `Goal`, `AppSettings`, enums |
| React 18 (функциональные компоненты, хуки) | ✅ | `ReactDOM.createRoot`, `React.StrictMode`, `useRef`, `useEffect`, кастомные хуки |
| React Router v6 | ✅ | `createBrowserRouter`, `<Outlet>`, `ProtectedRoute`, `useNavigate`, `useParams` |
| Redux Toolkit | ✅ | `configureStore`, 5 слайсов, `createAsyncThunk`, `createSelector` |
| React Hook Form + Zod | ✅ | `zodResolver`, схемы форм, русские сообщения об ошибках |
| json-server (mock REST) | ✅ | Порт 3001, `db.json`, CRUD по всем ресурсам |
| localStorage | ✅ | 4 ключа: userId, budgetMode, theme, lastFilters |
| Chart.js (raw API) | ✅ | `Doughnut` + `Line`, ручная регистрация, уничтожение при размонтировании |
| Адаптивная вёрстка | ✅ | Sidebar на десктопе, BottomNav на мобильных (≤767px) |

### Ключевые архитектурные решения для защиты

| Требование КР | Как объяснить |
|--------------|---------------|
| **Толстый клиент** | «Вся бизнес-логика на клиенте: `calculations.ts` + `selectors.ts`. json-server — только хранилище.» |
| **Режим личный/семейный** | `selectScopedTransactions` фильтрует по `budgetScope`. Переключение через `setBudgetMode` → localStorage + Redux. |
| **Мемоизация** | `createSelector` пересчитывает только при изменении зависимостей — демо в DevTools React Profiler. |
| **Inline создание категории** | `setValue('categoryId', newId)` после dispatch `createCategory` — RHF реагирует автоматически. |
| **Демо-аутентификация** | `ProtectedRoute` читает из Redux + localStorage. Нет JWT, нет паролей — учебный паттерн. |

### Листинги для главы 3 — готовность

| Листинг | Файл | Функция | Готов |
|---------|------|---------|-------|
| 1 — Zod-схема транзакции | `src/schemas/index.ts` | `transactionSchema` | ✅ |
| 2 — Селектор фильтрации | `src/app/store/selectors.ts` | `selectFilteredTransactions` | ✅ |
| 3 — Расчёт баланса/итогов | `src/utils/calculations.ts` | `calculateBalance`, `calculatePeriodTotals` | ✅ |
| 4 — Дневной лимит | `src/utils/calculations.ts` | `calculateDailyLimit` | ✅ |
| 5 — Данные для графика | `src/utils/calculations.ts` | `buildDynamicsData` | ✅ |
| 6 — Подсказки бюджета | `src/utils/calculations.ts` | `generateBudgetHints` | ✅ |
| 7 — Селекторы (scoped + filtered) | `src/app/store/selectors.ts` | `selectScopedTransactions`, `selectFilteredTransactions` | ✅ |
| 8 — API-клиент | `src/api/client.ts` | `ApiError`, `apiClient` | ✅ |
| 9 — Redux thunk создания | `src/app/store/slices/transactionsSlice.ts` | `createTransaction` | ✅ |
| 10 — Chart.js Doughnut | `src/components/charts/ExpenseChart.tsx` | компонент целиком | ✅ |
| 11 — Unit-тесты | `src/tests/calculations.test.ts` | группа `calculateBalance` или `getCategoryLimitStatuses` | ✅ |

### Чек-лист перед сдачей

- [ ] `npm start` — запускается без ошибок в консоли
- [ ] Входим как Алексей → Dashboard показывает баланс, доходы, расходы
- [ ] Переключаем в «Семейный» → данные меняются (badge обновляется)
- [ ] `/analytics` — оба графика отображаются без ошибок
- [ ] Создаём транзакцию с новой категорией inline → категория сразу выбрана в форме
- [ ] Редактируем транзакцию → данные предзаполнены, сохраняется корректно
- [ ] Настройки → тёмная тема → весь UI переключается
- [ ] DevTools → Application → localStorage → видны 5 ключей `budget_app_*`
- [ ] Сужаем до 375px → BottomNav с emoji-иконками, Sidebar скрыт
- [ ] `npm run test:run` → 84/84 ✅
- [ ] `npx tsc --noEmit` → 0 ошибок ✅
- [ ] `npm run build` → собирается без ошибок ✅

---

## Материалы для скриншотов

Запускай приложение через `npm start`. Браузер: Chrome/Edge.

### Скриншоты для включения в КР

| Рисунок | URL / действие | Что должно быть на скриншоте | Глава КР |
|---------|---------------|------------------------------|----------|
| **Рисунок 1** | `/login` | Карточка входа с заголовком «Казна», демо-предупреждением «Учебный демо-режим», тремя кнопками пользователей | Гл. 3 |
| **Рисунок 2** | `/dashboard` → режим «Личный» | Баланс, карточки Доходы/Расходы, badge «👤 Личный», дневной лимит, подсказки бюджета, последние транзакции | Гл. 3 |
| **Рисунок 3** | `/dashboard` → переключить на «Семейный» | Тот же экран, badge «👨‍👩‍👧 Семейный», другие числа (расширенные данные) | Гл. 3 |
| **Рисунок 4** | `/transactions` | Список транзакций с фильтрами (поиск, тип, категория, даты), карточки с суммами и badge | Гл. 3 |
| **Рисунок 5** | `/transactions/new` | Форма добавления — поля тип/сумма/категория/дата/комментарий/регулярный | Гл. 3 |
| **Рисунок 6** | `/transactions/new` → кнопка «+ Новая» рядом с полем категории | Модальное окно «Новая категория» поверх формы транзакции | Гл. 3 |
| **Рисунок 7** | `/categories` | Сетка карточек категорий с иконками, цветами, лимитами; вкладки «Расходы» / «Доходы» | Гл. 3 |
| **Рисунок 8** | `/analytics` | Doughnut-диаграмма расходов по категориям + линейный график динамики, вкладки периодов | Гл. 3 |
| **Рисунок 9** | `/goals` | Карточки целей с прогресс-барами, суммами, сроками | Гл. 3 |
| **Рисунок 10** | `/settings` | Профиль пользователя, кнопки переключения режима бюджета, выбор темы, кнопка сброса | Гл. 3 |
| **Рисунок 11** | `/settings` → нажать «🌙 Тёмная» | Весь интерфейс в тёмной теме (тёмный фон, светлый текст) | Гл. 3 |
| **Рисунок 12** | DevTools → Toggle device toolbar (Ctrl+Shift+M) → выбрать 375px → `/dashboard` | Мобильный вид: нижняя навигация с emoji-иконками (🏠 💳 🗂️ 📊 🎯 ⚙️), Sidebar скрыт | Гл. 3 |
| **Рисунок 13** | DevTools → Application → Local Storage → `http://localhost:5173` | Таблица с ключами: `budget_app_userId`, `budget_app_budgetMode`, `budget_app_theme`, `budget_app_lastFilters` | Гл. 3 |
| **Рисунок 14** | DevTools → Network → запрос `GET /transactions` или открыть `http://localhost:3001/transactions` | JSON-ответ json-server с массивом транзакций | Гл. 3 |

### Порядок для КР

> Рисунок 1 — Страница входа  
> Рисунок 2 — Панель управления (личный режим)  
> Рисунок 3 — Панель управления (семейный режим)  
> Рисунок 4 — Список транзакций  
> Рисунок 5 — Форма добавления транзакции  
> Рисунок 6 — Inline создание категории  
> Рисунок 7 — Управление категориями  
> Рисунок 8 — Аналитика и графики  
> Рисунок 9 — Цели накопления  
> Рисунок 10 — Настройки  
> Рисунок 11 — Тёмная тема  
> Рисунок 12 — Мобильная версия (375px)  
> Рисунок 13 — localStorage (DevTools)  
> Рисунок 14 — REST API json-server

### Скриншот вывода тестов (для Листинга 11)

```
Открой терминал → npm run test:run
Сделай скриншот вывода с "84 passed"
```

### Дополнительно: форма с ошибками валидации

Откроай `/transactions/new` → нажми «Сохранить» без заполнения полей → сделай скриншот красных сообщений об ошибках (Zod-валидация через RHF).
