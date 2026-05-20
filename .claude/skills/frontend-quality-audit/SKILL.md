# Skill: frontend-quality-audit

Аудит качества фронтенд-кода курсовой работы. Запускай после реализации каждого крупного блока или перед сдачей.

---

## TypeScript — чек-лист строгости

- [ ] `tsconfig.json` содержит: `"strict": true` (или явно `strictNullChecks`, `noImplicitAny`, `strictFunctionTypes`).
- [ ] Нет `any` без `// eslint-disable-next-line @typescript-eslint/no-explicit-any` и комментария-причины.
- [ ] Все API-ответы типизированы — не `Response` напрямую, а `Promise<Transaction[]>` и т.д.
- [ ] Типы вынесены в `types/` или рядом с компонентом (не дублируются).
- [ ] Нет `as SomeType` без явной необходимости.
- [ ] Enum-ы используются для фиксированных значений (тип операции: `INCOME | EXPENSE`).
- [ ] Props компонентов типизированы отдельным `interface ComponentNameProps`.

---

## React — архитектурный чек-лист

- [ ] Компоненты функциональные (нет class-based).
- [ ] Структура папок соответствует FSD или feature-based:
  ```
  src/
    features/         # транзакции, категории, настройки, отчёты
    components/       # общие UI-компоненты
    store/            # Redux Toolkit слайсы
    api/              # функции работы с json-server
    hooks/            # кастомные хуки
    types/            # TypeScript-типы
    utils/            # чистые функции (расчёты, форматирование)
    pages/            # страницы (роуты)
  ```
- [ ] Один компонент — одна ответственность. Нет «компонента-монстра» на 300+ строк.
- [ ] Кастомные хуки вынесены в `hooks/` если логика используется в 2+ компонентах.
- [ ] Нет прямых вызовов `fetch` внутри компонентов — через RTK Query или API-модуль.
- [ ] Мемоизация (`useMemo`, `useCallback`, `React.memo`) применяется только там, где есть реальная проблема производительности — не везде.
- [ ] Нет лишних `useEffect` для синхронной логики.

---

## Redux Toolkit — чек-лист

- [ ] Один `store.ts` — экспортирует `store`, `RootState`, `AppDispatch`.
- [ ] Каждый слайс в своём файле: `transactionsSlice.ts`, `categoriesSlice.ts`, `settingsSlice.ts`.
- [ ] Асинхронные операции через `createAsyncThunk` — не в компоненте.
- [ ] Selectors вынесены рядом со слайсом или в `selectors.ts` — не пишутся прямо в компоненте.
- [ ] Нет мутаций состояния вне Redux (нет `state.items.push(...)` вне `createSlice`).
- [ ] `extraReducers` обрабатывает `pending`, `fulfilled`, `rejected`.
- [ ] Loading/error состояния хранятся в сторе и отображаются в UI.

---

## React Hook Form + Zod — чек-лист

- [ ] Zod-схема определена отдельно (`schemas/transactionSchema.ts`).
- [ ] Схема реиспользуется для TypeScript-типа через `z.infer<typeof schema>`.
- [ ] `useForm` принимает `resolver: zodResolver(schema)`.
- [ ] Ошибки отображаются через `errors.fieldName?.message` — не через `alert`.
- [ ] Форма сбрасывается после успешной отправки (`reset()`).
- [ ] Поля формы контролируются через `register` или `Controller`.
- [ ] Нет лишних `useState` для значений формы, если форма управляется RHF.

---

## REST API / json-server — чек-лист

- [ ] `db.json` содержит начальные данные для `transactions` и `categories`.
- [ ] API-функции вынесены в `api/transactions.ts` и `api/categories.ts`.
- [ ] Базовый URL вынесен в константу (`API_BASE_URL = 'http://localhost:3001'`).
- [ ] Все запросы используют `async/await` с блоком `try/catch`.
- [ ] Ошибки API обрабатываются и показываются пользователю (не только `console.error`).
- [ ] Запросы на фильтрацию используют query-параметры json-server (`?type=expense&_sort=date`).
- [ ] CRUD покрыт: GET (список), GET (один), POST (создание), PUT/PATCH (обновление), DELETE.

---

## Chart.js — чек-лист

- [ ] Chart.js подключён правильно: `import { Chart, registerables } from 'chart.js'; Chart.register(...registerables);`
- [ ] Canvas очищается при перерисовке (`chart.destroy()` перед новой инициализацией).
- [ ] `useRef` используется для ссылки на canvas-элемент.
- [ ] Данные для графика вычисляются в `useMemo` или в selectors.
- [ ] Диаграмма расходов по категориям — тип `doughnut` или `pie`.
- [ ] График динамики — тип `line` или `bar`.
- [ ] Легенда и подписи осей на **русском языке**.
- [ ] Chart.js не пересоздаётся при каждом ре-рендере.

---

## Адаптивный CSS — чек-лист

- [ ] Mobile-first: базовые стили для мобильных, медиазапросы расширяют для планшета и десктопа.
- [ ] Breakpoints: `min-width: 768px` (планшет), `min-width: 1280px` (десктоп).
- [ ] Нет фиксированных ширин в пикселях для крупных блоков — используй `%`, `vw`, `max-width`.
- [ ] Навигация адаптируется (бургер-меню или скрытие на мобильных).
- [ ] Таблица транзакций читаема на мобильном (горизонтальный скролл или карточный вид).
- [ ] Формы не выходят за границы экрана на мобильном.
- [ ] Кнопки минимального размера 44×44px для мобильного (доступность).
- [ ] Протестировано в DevTools: 375px, 768px, 1280px.

---

## Зависимости — чек-лист (нет лишнего)

- [ ] `package.json` не содержит: Axios без причины, lodash (используй нативные методы), moment.js (используй `date-fns` или `Intl`), jQuery, Bootstrap, MUI, Ant Design.
- [ ] Нет зависимостей с 0 использований в коде.
- [ ] `devDependencies` правильно отделены от `dependencies`.
- [ ] Версии зависимостей зафиксированы (без `^` для критических пакетов, если требуется стабильность).
- [ ] `node_modules` в `.gitignore`.
- [ ] Скрипты в `package.json`: `start`, `build`, `test`, `json-server` (или `server`).
