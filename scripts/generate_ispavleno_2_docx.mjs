import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import JSZip from 'jszip';
import {
  AlignmentType,
  BorderStyle,
  convertMillimetersToTwip,
  Document,
  Footer,
  HeadingLevel,
  ImageRun,
  Packer,
  PageNumber,
  Paragraph,
  Table,
  TableCell,
  TableLayoutType,
  TableOfContents,
  TableRow,
  TextRun,
  WidthType,
} from 'docx';

const __filename = fileURLToPath(import.meta.url);
const ROOT = path.resolve(path.dirname(__filename), '..');
const OUT_DIR = path.join(ROOT, 'dist', 'coursework');
const OUT_DOCX = path.join(OUT_DIR, 'Исправлено2.0.docx');
const OUT_CHECK = path.join(OUT_DIR, 'Проверка_Исправлено2.0.md');
const SHOTS = path.join(ROOT, 'docs', 'screenshots');

const FONT = 'Times New Roman';
const CODE = 'Courier New';
const S14 = 28;
const S12 = 24;
const S11 = 22;
const S10 = 20;
const LINE_15 = 360;
const LINE_SINGLE = 240;
const INDENT = convertMillimetersToTwip(12.5);

fs.mkdirSync(OUT_DIR, { recursive: true });

function run(text, opts = {}) {
  return new TextRun({
    text,
    font: opts.font ?? FONT,
    size: opts.size ?? S14,
    bold: opts.bold ?? false,
    italics: opts.italics ?? false,
    break: opts.break,
  });
}

function par(text, opts = {}) {
  return new Paragraph({
    children: opts.children ?? [run(text, opts)],
    heading: opts.heading,
    alignment: opts.align ?? AlignmentType.JUSTIFIED,
    spacing: {
      line: opts.line ?? LINE_15,
      lineRule: 'auto',
      before: opts.before ?? 0,
      after: opts.after ?? 0,
    },
    indent: opts.noIndent ? {} : { firstLine: INDENT },
    pageBreakBefore: opts.pageBreakBefore ?? false,
  });
}

function h1(text) {
  return new Paragraph({
    children: [run(text.toUpperCase(), { bold: true })],
    heading: HeadingLevel.HEADING_1,
    alignment: AlignmentType.CENTER,
    pageBreakBefore: true,
    spacing: { line: LINE_15, lineRule: 'auto', before: 0, after: convertMillimetersToTwip(6) },
    indent: {},
  });
}

function h1First(text) {
  const p = h1(text);
  p.root[1].root = p.root[1].root.filter((x) => !String(x.rootKey).includes('pageBreakBefore'));
  return p;
}

function h2(text) {
  return new Paragraph({
    children: [run(text, { bold: true })],
    heading: HeadingLevel.HEADING_2,
    alignment: AlignmentType.LEFT,
    spacing: { line: LINE_15, lineRule: 'auto', before: convertMillimetersToTwip(6), after: convertMillimetersToTwip(3) },
    indent: {},
  });
}

function titleOnly(text) {
  return new Paragraph({
    children: [run(text.toUpperCase(), { bold: true })],
    alignment: AlignmentType.CENTER,
    pageBreakBefore: true,
    spacing: { line: LINE_15, lineRule: 'auto', before: 0, after: convertMillimetersToTwip(6) },
    indent: {},
  });
}

function empty() {
  return par('', { noIndent: true, line: LINE_SINGLE });
}

function item(num, text) {
  return new Paragraph({
    children: [run(`${num}. ${text}`)],
    alignment: AlignmentType.JUSTIFIED,
    spacing: { line: LINE_15, lineRule: 'auto', before: 0, after: 0 },
    indent: { left: convertMillimetersToTwip(10), hanging: convertMillimetersToTwip(5) },
  });
}

function cap(text, kind = 'table') {
  return new Paragraph({
    children: [run(text, { size: kind === 'listing' ? S12 : S14 })],
    alignment: kind === 'figure' ? AlignmentType.CENTER : AlignmentType.LEFT,
    spacing: { line: LINE_SINGLE, lineRule: 'auto', before: convertMillimetersToTwip(3), after: convertMillimetersToTwip(2) },
    indent: {},
  });
}

const allBorders = {
  top: { style: BorderStyle.SINGLE, size: 4, color: '000000' },
  bottom: { style: BorderStyle.SINGLE, size: 4, color: '000000' },
  left: { style: BorderStyle.SINGLE, size: 4, color: '000000' },
  right: { style: BorderStyle.SINGLE, size: 4, color: '000000' },
  insideHorizontal: { style: BorderStyle.SINGLE, size: 4, color: '000000' },
  insideVertical: { style: BorderStyle.SINGLE, size: 4, color: '000000' },
};

const noBorders = {
  top: { style: BorderStyle.NONE, size: 0, color: 'FFFFFF' },
  bottom: { style: BorderStyle.NONE, size: 0, color: 'FFFFFF' },
  left: { style: BorderStyle.NONE, size: 0, color: 'FFFFFF' },
  right: { style: BorderStyle.NONE, size: 0, color: 'FFFFFF' },
  insideHorizontal: { style: BorderStyle.NONE, size: 0, color: 'FFFFFF' },
  insideVertical: { style: BorderStyle.NONE, size: 0, color: 'FFFFFF' },
};

function cell(text, opts = {}) {
  return new TableCell({
    children: [new Paragraph({
      children: [run(text, { bold: opts.bold ?? false, size: opts.size ?? S12 })],
      alignment: opts.align ?? AlignmentType.LEFT,
      spacing: { line: LINE_SINGLE, lineRule: 'auto', before: 40, after: 40 },
      indent: {},
    })],
    width: opts.width ? { size: opts.width, type: WidthType.DXA } : undefined,
    margins: { top: 70, bottom: 70, left: 70, right: 70 },
  });
}

function gridTable(headers, rows, widths) {
  return new Table({
    width: { size: 100, type: WidthType.PERCENTAGE },
    layout: TableLayoutType.FIXED,
    borders: allBorders,
    rows: [
      new TableRow({ tableHeader: true, children: headers.map((x, i) => cell(x, { bold: true, align: AlignmentType.CENTER, width: widths?.[i] })) }),
      ...rows.map((r) => new TableRow({ children: r.map((x, i) => cell(String(x), { width: widths?.[i] })) })),
    ],
  });
}

function borderlessGlossary(rows) {
  return new Table({
    width: { size: 100, type: WidthType.PERCENTAGE },
    layout: TableLayoutType.FIXED,
    borders: noBorders,
    rows: rows.map(([term, definition]) => new TableRow({
      children: [
        cell(term, { bold: true, width: 2200, size: S14 }),
        cell(`— ${definition}`, { width: 6800, size: S14 }),
      ],
    })),
  });
}

function read(rel) {
  return fs.readFileSync(path.join(ROOT, rel), 'utf8');
}

function snippet(rel, start, end, max = 42) {
  const lines = read(rel).split(/\r?\n/);
  const first = lines.findIndex((line) => line.includes(start));
  if (first < 0) return [`// Фрагмент ${start} не найден в ${rel}`];
  let last = lines.findIndex((line, i) => i > first && line.includes(end));
  if (last < 0) last = first + max - 1;
  return lines.slice(first, Math.min(last + 1, first + max));
}

function codeLines(lines) {
  return lines.map((line) => new Paragraph({
    children: [new TextRun({ text: line, font: CODE, size: S10 })],
    alignment: AlignmentType.LEFT,
    spacing: { line: LINE_SINGLE, lineRule: 'auto', before: 0, after: 0 },
    indent: { left: convertMillimetersToTwip(7) },
  }));
}

function listing(caption, rel, lines, explanation) {
  return [cap(caption, 'listing'), ...codeLines(lines), par(`Пояснение. ${explanation}`)];
}

function fig(file, width, height, caption) {
  const full = path.join(SHOTS, file);
  return [
    new Paragraph({
      children: [new ImageRun({ data: fs.readFileSync(full), transformation: { width, height }, type: 'png' })],
      alignment: AlignmentType.CENTER,
      spacing: { line: LINE_SINGLE, lineRule: 'auto', before: convertMillimetersToTwip(3), after: 0 },
      indent: {},
    }),
    cap(caption, 'figure'),
  ];
}

async function extractDocxTextBySize(size) {
  const file = fs.readdirSync(ROOT).find((name) => name.endsWith('.docx') && fs.statSync(path.join(ROOT, name)).size === size);
  const zip = await JSZip.loadAsync(fs.readFileSync(path.join(ROOT, file)));
  const xml = await zip.file('word/document.xml').async('string');
  return xml.replace(/<w:tab\/>/g, '\t').replace(/<w:br\/>/g, '\n').replace(/<\/w:p>/g, '\n').replace(/<[^>]+>/g, '').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&amp;/g, '&');
}

function annotation() {
  return [
    h1First('Аннотация'),
    par('Курсовая работа посвящена разработке учебного веб-приложения для планирования семейного бюджета. В работе рассматриваются учет доходов и расходов, управление категориями, расчет баланса, фильтрация операций и визуализация финансовых отчетов.'),
    par('Цель работы состоит в разработке одностраничного frontend-приложения, которое позволяет пользователю вести личный и семейный бюджет через браузерный интерфейс.'),
    par('Для реализации используются HTML5, CSS3, TypeScript, React, React Router, Redux Toolkit, React Hook Form, Zod, Chart.js и mock REST API на базе json-server. Пользовательские настройки и демонстрационная сессия сохраняются в localStorage.'),
    par('Результатом является веб-приложение с CRUD-операциями для транзакций и категорий, отчетами, расчетными подсказками, адаптивной версткой, обработкой ошибок и unit-тестами.'),
  ];
}

function toc() {
  return [
    titleOnly('Содержание'),
    new TableOfContents('Содержание', {
      hyperlink: true,
      headingStyleRange: '1-3',
      hideTabAndPageNumbersInWebView: true,
      useAppliedParagraphOutlineLevel: true,
      beginDirty: true,
    }),
  ];
}

function abbreviations() {
  return [
    h1('Перечень сокращений и обозначений'),
    borderlessGlossary([
      ['HTML', 'язык гипертекстовой разметки веб-страниц'],
      ['CSS', 'язык описания внешнего вида веб-интерфейса'],
      ['SPA', 'одностраничное веб-приложение без полной перезагрузки страниц'],
      ['API', 'программный интерфейс взаимодействия компонентов'],
      ['REST', 'архитектурный стиль API на основе ресурсов и HTTP-методов'],
      ['JSON', 'текстовый формат обмена структурированными данными'],
      ['CRUD', 'операции создания, чтения, изменения и удаления данных'],
      ['UI', 'пользовательский интерфейс'],
      ['UX', 'пользовательский опыт при работе с интерфейсом'],
      ['DOM', 'объектная модель документа в браузере'],
      ['npm', 'пакетный менеджер для JavaScript-проектов'],
      ['URL', 'адрес ресурса в сети'],
      ['localStorage', 'браузерное хранилище пар ключ-значение'],
      ['TypeScript', 'типизированное расширение языка JavaScript'],
      ['React', 'библиотека для построения пользовательских интерфейсов'],
    ]),
  ];
}

function terms() {
  return [
    h1('Термины и определения'),
    borderlessGlossary([
      ['веб-приложение', 'прикладная программа, доступная пользователю через браузер'],
      ['SPA', 'тип веб-приложения, в котором переходы выполняются средствами клиентской маршрутизации'],
      ['транзакция', 'запись о доходе или расходе с суммой, датой, категорией и режимом бюджета'],
      ['категория', 'группа операций одного типа, используемая для классификации доходов или расходов'],
      ['семейный бюджет', 'совокупность доходов, расходов, целей и настроек нескольких участников семьи'],
      ['REST API', 'интерфейс доступа к ресурсам через HTTP-методы GET, POST, PATCH и DELETE'],
      ['mock-сервер', 'сервер-имитатор, используемый для учебного хранения и проверки запросов'],
      ['json-server', 'инструмент для создания демонстрационного REST API на основе JSON-файла'],
      ['localStorage', 'локальное браузерное хранилище для сессии, темы и фильтров'],
      ['толстый клиент', 'архитектура, при которой расчеты, фильтры и аналитика выполняются на клиенте'],
      ['валидация', 'проверка пользовательского ввода перед сохранением данных'],
      ['адаптивная верстка', 'верстка, которая подстраивается под размеры экрана устройства'],
      ['диаграмма', 'графическое представление агрегированных данных'],
      ['пользовательский сценарий', 'последовательность действий пользователя для решения задачи'],
    ]),
  ];
}

const tasks = [
  'проанализировать предметную область учета личных и семейных финансов',
  'рассмотреть существующие решения и определить их ограничения',
  'сформулировать функциональные и нефункциональные требования',
  'спроектировать структуру SPA и навигацию',
  'разработать структуру основных экранов приложения',
  'реализовать CRUD-операции для транзакций и категорий через REST API',
  'реализовать фильтрацию операций по дате и типу',
  'реализовать расчет баланса и итогов за период',
  'реализовать диаграмму расходов по категориям и график динамики',
  'реализовать валидацию форм и обработку ошибок',
  'разработать unit-тесты для расчетов и основных сценариев',
  'подготовить инструкцию по запуску и сборке приложения',
];

function introduction() {
  return [
    h1('Введение'),
    par('Учет личных и семейных финансов требует регулярной фиксации доходов и расходов, распределения операций по категориям и анализа изменений за период. Без единого инструмента пользователь вынужден переносить данные между таблицами, банковскими приложениями и заметками, что усложняет контроль бюджета.'),
    par('Разрабатываемое веб-приложение должно решать учебную задачу frontend-разработки: показать работу с формами, клиентской маршрутизацией, состоянием, REST API, визуализацией данных и адаптивной версткой. При этом приложение не предполагает реальные банковские интеграции, производственную аутентификацию или полноценную серверную базу данных.'),
    par('Целью курсовой работы является разработка веб-приложения для планирования семейного бюджета, обеспечивающего учет доходов и расходов, управление категориями, расчет баланса, фильтрацию операций и визуализацию отчетов.'),
    par('Для достижения цели необходимо решить следующие задачи:'),
    ...tasks.map((t, i) => item(i + 1, `${t}.`)),
    par('Практическая значимость работы заключается в создании воспроизводимого учебного frontend-проекта с демонстрационным REST API, локальным хранением настроек, расчетами на стороне клиента и проверяемыми unit-тестами.'),
    par('Работа состоит из введения, трех глав, заключения и списка использованных источников. В первой главе анализируется предметная область и формируются требования. Во второй главе описывается технологический этап: архитектура, стек, структура проекта и логика интерфейса. В третьей главе рассматриваются практическая реализация, тестирование, запуск и сборка.'),
  ];
}

function chapter1() {
  return [
    h1('Глава 1. Анализ предметной области'),
    h2('1.1 Теоретическая база'),
    par('Личные и семейные финансы включают доходы, расходы, накопления и планируемые платежи. Для контроля бюджета пользователь должен видеть, сколько средств поступило, сколько было потрачено и какие категории формируют основную долю расходов.'),
    par('Веб-приложение для такой предметной области должно работать с операциями двух типов: доходами и расходами. Доход увеличивает доступный баланс, расход уменьшает его. Категории нужны для группировки записей и последующей аналитики.'),
    h2('1.2 Процесс планирования семейного бюджета'),
    par('Процесс планирования начинается с определения источников дохода и регулярных расходов. Затем пользователь заносит фактические операции, просматривает баланс, сравнивает расходы по категориям и проверяет итоги за выбранный период.'),
    par('Для семейного бюджета дополнительно важен режим совместного просмотра. Пользователь должен иметь возможность переключаться между личным и семейным режимом, чтобы отделять собственные операции от общих расходов.'),
    h2('1.3 Обзор существующих решений и аналогов'),
    par('Существующие решения можно разделить на финансовые трекеры, банковскую аналитику, электронные таблицы и специализированные семейные приложения. Сравнение приведено в таблице 1.1.'),
    cap('Таблица 1.1 — Сравнение существующих решений'),
    gridTable(['Аналог', 'Полезные функции', 'Ограничения', 'Требование к приложению'], [
      ['Финансовый трекер', 'категории, отчеты, лимиты, история операций', 'часть функций зависит от регистрации, платных возможностей или облачного сервиса', 'реализовать базовый учет, категории, фильтры и отчеты без внешних сервисов'],
      ['Банковская аналитика', 'автоматическая группировка платежей по карте', 'учитывает только операции конкретного банка и не подходит для учебного ручного ввода', 'не заявлять банковские интеграции, использовать ручной CRUD через mock API'],
      ['Электронная таблица', 'гибкие формулы и произвольная структура', 'неудобна на мобильном экране, нет встроенной валидации форм и маршрутов приложения', 'реализовать формы, адаптивную верстку и проверку ввода'],
      ['Семейное бюджетное приложение', 'совместный учет, роли участников, цели накопления', 'часто требует постоянной учетной записи и облачного хранения', 'использовать демонстрационную авторизацию и режимы personal/family'],
    ], [1900, 2300, 2500, 2300]),
    h2('1.4 Проблемы существующих решений и постановка задачи разработки'),
    par('Основные проблемы аналогов для данной курсовой работы связаны с зависимостью от внешних учетных записей, избыточностью функций и недостаточной прозрачностью клиентской логики. Учебный проект должен показывать, как frontend самостоятельно обрабатывает маршруты, формы, состояние, фильтрацию, расчеты и визуализацию.'),
    par('Задача разработки состоит в создании SPA для планирования семейного бюджета с демонстрационной авторизацией, mock REST API на базе json-server, расчетами на клиенте, сохранением настроек в localStorage и адаптацией интерфейса под разные экраны.'),
    h2('1.5 Требования к веб-приложению'),
    par('Функциональные требования приведены в таблице 1.2.'),
    cap('Таблица 1.2 — Функциональные требования'),
    gridTable(['Код', 'Требование'], [
      ['ФТ-1', 'выбор демонстрационного пользователя для входа'],
      ['ФТ-2', 'просмотр баланса, доходов и расходов'],
      ['ФТ-3', 'создание, просмотр, редактирование и удаление транзакций'],
      ['ФТ-4', 'создание, редактирование и удаление категорий'],
      ['ФТ-5', 'фильтрация операций по дате, типу, категории и поисковой строке'],
      ['ФТ-6', 'расчет баланса и итогов за период'],
      ['ФТ-7', 'построение диаграммы расходов и графика динамики'],
      ['ФТ-8', 'валидация форм и отображение ошибок'],
      ['ФТ-9', 'сохранение темы, режима бюджета и фильтров в localStorage'],
      ['ФТ-10', 'подготовка инструкций по запуску, тестированию и сборке'],
    ], [1200, 7800]),
    par('Нефункциональные требования приведены в таблице 1.3.'),
    cap('Таблица 1.3 — Нефункциональные требования'),
    gridTable(['Код', 'Требование'], [
      ['НФТ-1', 'приложение работает как SPA'],
      ['НФТ-2', 'клиентская часть написана на TypeScript'],
      ['НФТ-3', 'интерфейс адаптируется под desktop и мобильную ширину'],
      ['НФТ-4', 'расчеты, фильтрация и аналитика выполняются на frontend'],
      ['НФТ-5', 'json-server используется только как mock REST API для CRUD'],
      ['НФТ-6', 'сборка проходит без ошибок TypeScript'],
      ['НФТ-7', 'расчетная логика покрыта unit-тестами'],
      ['НФТ-8', 'не используются реальные банковские интеграции и production-аутентификация'],
    ], [1200, 7800]),
  ];
}

function chapter2() {
  return [
    h1('Глава 2. Технологический этап'),
    h2('2.1 Архитектура веб-приложения'),
    par('Архитектура приложения строится как толстый клиент. Пользователь работает с React UI, данные загружаются в Redux Store, CRUD-запросы отправляются в json-server, а расчеты выполняются в браузере. Это означает, что баланс, фильтры, аналитика, лимиты и расчетные подсказки не рассчитываются на сервере.'),
    cap('Таблица 2.1 — Архитектурные уровни приложения'),
    gridTable(['Уровень', 'Компоненты', 'Назначение'], [
      ['Интерфейс', 'React-страницы и компоненты', 'ввод данных, навигация, отображение списков и отчетов'],
      ['Маршрутизация', 'React Router', 'переходы между экранами SPA'],
      ['Состояние', 'Redux Toolkit', 'хранение загруженных данных, фильтров и UI-состояний'],
      ['Расчеты', 'utils/calculations.ts, selectors.ts', 'баланс, итоги, группировка, динамика и лимиты на клиенте'],
      ['Mock API', 'json-server, db.json', 'учебные REST CRUD-операции'],
      ['Локальное хранение', 'localStorage', 'сессия, режим бюджета, тема и последние фильтры'],
    ], [1800, 3200, 4000]),
    h2('2.2 Обоснование выбора технологий'),
    par('React выбран для построения компонентного интерфейса. TypeScript снижает риск ошибок в моделях данных и API. React Router обеспечивает клиентскую навигацию SPA. Redux Toolkit используется для централизованного состояния и асинхронных запросов. React Hook Form и Zod применяются для форм и валидации. Chart.js используется для диаграммы расходов и графика динамики. json-server выбран как mock REST API для учебного проекта.'),
    cap('Таблица 2.2 — Технологии и их роль'),
    gridTable(['Технология', 'Роль в приложении'], [
      ['HTML5, CSS3', 'разметка, стили и адаптивная верстка'],
      ['TypeScript', 'типы сущностей, API и состояния'],
      ['React', 'компонентная структура интерфейса'],
      ['React Router', 'маршрутизация SPA'],
      ['Redux Toolkit', 'слайсы, thunk-операции и селекторы'],
      ['React Hook Form, Zod', 'управление формами и проверка ввода'],
      ['Chart.js', 'визуализация расходов и динамики'],
      ['json-server', 'mock REST API для транзакций, категорий, целей и пользователей'],
      ['localStorage', 'хранение пользовательских настроек и демонстрационной сессии'],
    ], [3000, 6000]),
    h2('2.3 Структура проекта и организация файлов'),
    par('Структура проекта разделена по ответственности. API-клиенты находятся в `src/api`, маршруты и store — в `src/app`, экраны — в `src/features`, общие компоненты — в `src/components`, расчетная логика — в `src/utils`, схемы валидации — в `src/schemas`, тесты — в `src/tests`.'),
    cap('Таблица 2.3 — Основные каталоги проекта'),
    gridTable(['Каталог', 'Назначение'], [
      ['src/api', 'обертки над REST-запросами к json-server'],
      ['src/app/router', 'конфигурация маршрутов React Router'],
      ['src/app/store', 'Redux store, слайсы и селекторы'],
      ['src/features', 'страницы по функциональным разделам'],
      ['src/components', 'переиспользуемые компоненты интерфейса'],
      ['src/schemas', 'Zod-схемы форм'],
      ['src/utils', 'расчеты, фильтры, localStorage'],
      ['src/tests', 'unit- и компонентные тесты'],
    ], [3000, 6000]),
    h2('2.4 Проектирование интерфейса веб-приложения'),
    par('Интерфейс разделен на экраны: вход, сводка, операции, форма операции, категории, аналитика, цели и настройки. Такая структура соответствует основным пользовательским сценариям и не перегружает один экран разными задачами.'),
    par('Перед рисунком 2.1 отметим, что экран входа нужен только для демонстрационной авторизации без пароля. Он сохраняет выбранного пользователя в localStorage.'),
    ...fig('01_login.png', 560, 315, 'Рисунок 2.1 — Экран выбора демонстрационного пользователя'),
    par('Сводка бюджета должна быстро показывать баланс, доходы, расходы и последние операции. Пример экрана приведен на рисунке 2.2.'),
    ...fig('02_dashboard_personal.png', 560, 315, 'Рисунок 2.2 — Главный экран личного бюджета'),
    cap('Таблица 2.4 — Пользовательские сценарии'),
    gridTable(['Сценарий', 'Действия', 'Результат'], [
      ['Вход', 'выбор демонстрационного профиля', 'открывается сводка, userId сохраняется локально'],
      ['Добавление операции', 'заполнение формы суммы, даты и категории', 'операция сохраняется через REST API'],
      ['Фильтрация', 'выбор периода и типа операции', 'список пересчитывается на клиенте'],
      ['Аналитика', 'переход на экран отчетов', 'отображаются диаграмма и график динамики'],
      ['Настройки', 'смена темы или режима бюджета', 'настройка сохраняется в localStorage'],
    ], [2000, 3600, 3400]),
    h2('2.5 Проектирование логики работы приложения'),
    par('Логика приложения разделена между API-клиентами, Redux-слайсами и расчетными функциями. json-server предоставляет ресурсы для CRUD, Redux хранит состояние клиента, а функции расчетов обрабатывают массивы операций.'),
    cap('Таблица 2.5 — Основные REST endpoints'),
    gridTable(['Метод', 'Endpoint', 'Назначение'], [
      ['GET', '/transactions?_sort=date&_order=desc', 'получение операций'],
      ['POST', '/transactions', 'создание операции'],
      ['PATCH', '/transactions/:id', 'обновление операции'],
      ['DELETE', '/transactions/:id', 'удаление операции'],
      ['GET/POST/PATCH/DELETE', '/categories', 'CRUD категорий'],
      ['GET/POST/PATCH/DELETE', '/goals', 'CRUD целей накопления'],
      ['GET', '/users', 'получение демонстрационных пользователей'],
    ], [1800, 3300, 3900]),
    cap('Таблица 2.6 — Ключи localStorage'),
    gridTable(['Ключ', 'Назначение'], [
      ['budget_app_userId', 'текущий демонстрационный пользователь'],
      ['budget_app_budgetMode', 'режим personal или family'],
      ['budget_app_theme', 'тема интерфейса'],
      ['budget_app_currency', 'код валюты RUB'],
      ['budget_app_lastFilters', 'последние фильтры операций'],
    ], [3300, 5700]),
  ];
}

function chapter3() {
  return [
    h1('Глава 3. Практическая реализация веб-приложения'),
    h2('3.1 Подготовка окружения и создание проекта'),
    par('Проект запускается через npm-скрипты. Команда `npm start` одновременно запускает Vite и json-server, `npm run test:run` выполняет тесты, `npm run lint` проверяет код, `npm run build` формирует production-сборку.'),
    h2('3.2 Реализация интерфейса и функциональности веб-приложения'),
    par('Маршруты приложения реализованы через React Router. Листинг 3.1 показывает конфигурацию публичного входа, защищенного layout и основных страниц.'),
    ...listing('Листинг 3.1 — Конфигурация маршрутов React Router', 'src/app/router/index.tsx', snippet('src/app/router/index.tsx', 'export const router = createBrowserRouter', 'path: \'*\'', 36), 'В начале задается маршрут `/login`, затем корневой маршрут оборачивается в ProtectedRoute. Внутри AppLayout через дочерние маршруты открываются dashboard, список операций, форма, категории, аналитика, цели и настройки. Неизвестный путь перенаправляется на сводку.'),
    par('CRUD-операции транзакций вынесены в API-клиент. Листинг 3.2 показывает работу с endpoint `/transactions`.'),
    ...listing('Листинг 3.2 — CRUD-функции транзакций', 'src/api/transactionsApi.ts', snippet('src/api/transactionsApi.ts', 'export const transactionsApi', 'delete:', 34), 'Метод getAll загружает операции с сортировкой по дате. create добавляет служебные поля id, createdAt и updatedAt и отправляет POST-запрос. update применяет PATCH-запрос для изменения полей, delete удаляет запись по идентификатору.'),
    par('Формы проверяются схемами Zod. Листинг 3.3 показывает схему транзакции.'),
    ...listing('Листинг 3.3 — Zod-схема транзакции', 'src/schemas/index.ts', snippet('src/schemas/index.ts', 'export const transactionSchema', 'export const categorySchema', 28), 'Схема задает допустимые значения типа операции, проверяет положительную сумму, наличие категории, формат даты, длину комментария, режим бюджета и признак повторяемости. Ошибки формулируются на русском языке и показываются пользователю до сохранения.'),
    par('Толстый клиент проявляется в селекторах Redux и функциях расчетов. Листинг 3.4 показывает фильтрацию и расчет итогов на клиенте.'),
    ...listing('Листинг 3.4 — Redux-селекторы фильтрации и итогов', 'src/app/store/selectors.ts', snippet('src/app/store/selectors.ts', 'export const selectFilteredTransactions', 'export const selectFilteredExpenseTotal', 26), 'Сначала выбираются транзакции текущего режима бюджета. Затем к ним последовательно применяются фильтры по дате, типу, категории и поиску. Отдельные селекторы считают баланс режима и итоги отфильтрованного списка без обращения к серверной логике.'),
    par('Расчетные функции вынесены отдельно, чтобы их можно было использовать из разных экранов и тестировать независимо от интерфейса.'),
    ...listing('Листинг 3.5 — Расчет баланса и итогов', 'src/utils/calculations.ts', snippet('src/utils/calculations.ts', 'export function calculateBalance', 'export function calculatePeriodTotals', 26), 'Функция calculateBalance проходит по массиву операций: доходы прибавляются к аккумулятору, расходы вычитаются. calculatePeriodTotals отдельно суммирует доходы и расходы, затем возвращает итоговый баланс периода.'),
    par('Экран операций показывает историю и фильтры. Он приведен на рисунке 3.1.'),
    ...fig('04_transactions.png', 560, 315, 'Рисунок 3.1 — Список операций и фильтры'),
    par('Форма операции используется для создания и редактирования записей. Ее внешний вид приведен на рисунке 3.2.'),
    ...fig('05_transaction_form.png', 560, 315, 'Рисунок 3.2 — Форма добавления операции'),
    par('Категории используются в формах и аналитике. Экран управления категориями приведен на рисунке 3.3.'),
    ...fig('07_categories.png', 560, 315, 'Рисунок 3.3 — Управление категориями'),
    par('Для отчетов используется Chart.js. Листинг 3.6 показывает создание круговой диаграммы расходов.'),
    ...listing('Листинг 3.6 — Компонент диаграммы расходов Chart.js', 'src/components/charts/ExpenseChart.tsx', snippet('src/components/charts/ExpenseChart.tsx', 'export function ExpenseChart', 'chartRef.current = new Chart', 42), 'Компонент получает агрегированные данные, уничтожает предыдущий экземпляр графика, рассчитывает общую сумму расходов, настраивает tooltip и создает диаграмму типа doughnut. Данные для диаграммы предварительно группируются на клиенте.'),
    par('Экран аналитики показывает распределение расходов и динамику доходов/расходов. Он приведен на рисунке 3.4.'),
    ...fig('08_analytics.png', 560, 315, 'Рисунок 3.4 — Аналитика бюджета'),
    par('Экран целей накопления приведен на рисунке 3.5. Он показывает целевые суммы и прогресс накопления.'),
    ...fig('09_goals.png', 560, 315, 'Рисунок 3.5 — Цели накопления'),
    par('Экран настроек приведен на рисунке 3.6. Здесь пользователь меняет режим бюджета и тему оформления.'),
    ...fig('10_settings.png', 560, 315, 'Рисунок 3.6 — Настройки приложения'),
    par('Мобильная адаптация нужна для быстрого ввода операций с телефона. Пример мобильного главного экрана приведен на рисунке 3.7.'),
    ...fig('15_mobile_dashboard_375.png', 230, 410, 'Рисунок 3.7 — Мобильная версия главного экрана'),
    h2('3.3 Тестирование веб-приложения'),
    par('Для проверки расчетной логики и основных сценариев используются Vitest и React Testing Library. Листинг 3.7 показывает фрагмент тестов расчета баланса.'),
    ...listing('Листинг 3.7 — Unit-тест расчета баланса', 'src/tests/calculations.test.ts', snippet('src/tests/calculations.test.ts', 'describe(\'calculateBalance\'', 'describe(\'calculateIncomeTotal\'', 24), 'Первый тест проверяет обычный расчет баланса с доходами и расходами, второй — пустой массив, третий — массив только из расходов. Такие проверки фиксируют базовую финансовую логику приложения.'),
    cap('Таблица 3.1 — Результаты проверки проекта'),
    gridTable(['Проверка', 'Результат'], [
      ['TypeScript', '0 ошибок'],
      ['Unit-тесты', '84/84'],
      ['Lint', '0 ошибок и 0 предупреждений'],
      ['Production build', 'OK'],
      ['npm audit --omit=dev', '0 production-уязвимостей'],
      ['npm audit', '6 moderate только в dev-зависимостях'],
    ], [3300, 5700]),
    h2('3.4 Подготовка проекта к запуску и сборке'),
    par('Инструкция по запуску находится в README.md. Для установки зависимостей используется `npm install`. Для запуска приложения и mock API применяется `npm start`. Для итоговой проверки используются `npm run test:run`, `npm run lint` и `npm run build`.'),
  ];
}

function conclusion() {
  return [
    h1('Заключение'),
    par('В ходе курсовой работы проанализирована предметная область учета личных и семейных финансов, включая доходы, расходы, категории, периоды и режимы личного/семейного бюджета.'),
    par('Рассмотрены существующие решения: финансовые трекеры, банковская аналитика, электронные таблицы и семейные приложения. Для них определены ограничения, влияющие на требования к учебному веб-приложению.'),
    par('Сформулированы функциональные и нефункциональные требования, включая CRUD-операции, фильтрацию, расчет баланса, визуализацию, адаптивную верстку, использование TypeScript и тестирование расчетной логики.'),
    par('Спроектированы структура SPA и навигация, а также основные экраны: вход, сводка, операции, форма операции, категории, аналитика, цели и настройки.'),
    par('Реализованы CRUD-операции для транзакций и категорий через mock REST API на базе json-server. Реализована фильтрация операций по дате и типу, расчет баланса и итогов за период.'),
    par('Реализованы диаграмма расходов по категориям и график динамики на базе Chart.js. Формы проверяются через React Hook Form и Zod, ошибки API обрабатываются и отображаются пользователю.'),
    par('Разработаны unit-тесты для расчетов и основных сценариев, подготовлена инструкция по запуску и сборке приложения. Итоговая проверка показывает: TypeScript — 0 ошибок, тесты — 84/84, lint — 0 ошибок и 0 предупреждений, production build — OK.'),
  ];
}

function sources() {
  return [
    h1('Список использованных источников'),
    ...[
      'ГОСТ 7.32-2017. Система стандартов по информации, библиотечному и издательскому делу. Отчет о научно-исследовательской работе. Структура и правила оформления.',
      'УМП_КР_Фронтенд-разработка_2025.pdf. Методические указания по выполнению курсовой работы.',
      'КР_Меликджанян.docx. Официальное задание на курсовую работу.',
      'React Documentation. URL: https://react.dev/',
      'React Router Documentation. URL: https://reactrouter.com/',
      'Redux Toolkit Documentation. URL: https://redux-toolkit.js.org/',
      'React Hook Form Documentation. URL: https://react-hook-form.com/',
      'Zod Documentation. URL: https://zod.dev/',
      'Chart.js Documentation. URL: https://www.chartjs.org/docs/latest/',
      'json-server Documentation. URL: https://github.com/typicode/json-server',
      'Vite Documentation. URL: https://vite.dev/',
      'TypeScript Documentation. URL: https://www.typescriptlang.org/docs/',
      'MDN Web Docs. Window: localStorage. URL: https://developer.mozilla.org/docs/Web/API/Window/localStorage',
    ].map((s, i) => item(i + 1, s)),
  ];
}

function doc(children) {
  return new Document({
    creator: 'Codex',
    title: 'Исправлено2.0',
    styles: {
      default: {
        document: {
          run: { font: FONT, size: S14 },
          paragraph: { spacing: { line: LINE_15, lineRule: 'auto', before: 0, after: 0 } },
        },
      },
      paragraphStyles: [
        {
          id: 'Heading1',
          name: 'Heading 1',
          basedOn: 'Normal',
          next: 'Normal',
          quickFormat: true,
          run: { font: FONT, size: S14, bold: true },
          paragraph: { alignment: AlignmentType.CENTER, spacing: { line: LINE_15, lineRule: 'auto', before: 0, after: 240 } },
        },
        {
          id: 'Heading2',
          name: 'Heading 2',
          basedOn: 'Normal',
          next: 'Normal',
          quickFormat: true,
          run: { font: FONT, size: S14, bold: true },
          paragraph: { spacing: { line: LINE_15, lineRule: 'auto', before: 240, after: 120 } },
        },
        {
          id: 'Heading3',
          name: 'Heading 3',
          basedOn: 'Normal',
          next: 'Normal',
          quickFormat: true,
          run: { font: FONT, size: S14, bold: true, italics: true },
          paragraph: { spacing: { line: LINE_15, lineRule: 'auto', before: 120, after: 120 } },
        },
      ],
    },
    sections: [{
      properties: {
        page: {
          size: { width: 11906, height: 16838 },
          margin: {
            left: convertMillimetersToTwip(30),
            right: convertMillimetersToTwip(15),
            top: convertMillimetersToTwip(20),
            bottom: convertMillimetersToTwip(20),
          },
          pageNumbers: { start: 1 },
        },
      },
      footers: {
        default: new Footer({
          children: [new Paragraph({ children: [PageNumber.CURRENT], alignment: AlignmentType.CENTER })],
        }),
      },
      children,
    }],
  });
}

function checkText(officialRead, templateRead) {
  return `# Проверка Исправлено2.0

## 1. Использованные источники

- КР_Меликджанян.docx — официальная тема, данные студента, группа, руководитель, задание и стек.
- Шаблоны_документов_для_заполнения_Заявление_на_тему,_лист_задания.docx — проверен как источник front matter.
- Курсовая_Работа_Лугинец_АП_ИКБО1524_Последняя_версия.pdf — использован как ориентир структуры и логики оформления.
- Меликджанян_ИКБО-15-24 (3).doc — проверен как файл body-reference; стили перенесены вручную через ГОСТ-параметры, так как это бинарный DOC, не DOCX.
- УМП_КР_Фронтенд-разработка_2025.pdf — структура и требования курсовой.
- ГОСТ 7.32—2017 — структура отчета, заголовки, таблицы, рисунки, источники.
- README.md, COURSE_NOTES.md, AUDIT_REPORT.md — фактическое описание проекта, стек, тесты, сборка.
- docs/screenshots/ — изображения интерфейса.
- src/ — фактические фрагменты кода для листингов.

## 2. Front matter

- Документ создан без титульных страниц и задания, так как пользователь добавит их самостоятельно.
- Причина: шаблон и официальные бланки прочитаны, но точное сохранение их сложной разметки при генерации новым DOCX рискованно. Некорректный front matter хуже, чем его отсутствие.
- Официальный файл задания прочитан: ${officialRead ? 'да' : 'нет'}.
- Шаблон front matter прочитан: ${templateRead ? 'да' : 'нет'}.

## 3. Структура

- [x] АННОТАЦИЯ
- [x] СОДЕРЖАНИЕ
- [x] ПЕРЕЧЕНЬ СОКРАЩЕНИЙ И ОБОЗНАЧЕНИЙ
- [x] ТЕРМИНЫ И ОПРЕДЕЛЕНИЯ
- [x] ВВЕДЕНИЕ
- [x] ГЛАВА 1. АНАЛИЗ ПРЕДМЕТНОЙ ОБЛАСТИ
- [x] ГЛАВА 2. ТЕХНОЛОГИЧЕСКИЙ ЭТАП
- [x] ГЛАВА 3. ПРАКТИЧЕСКАЯ РЕАЛИЗАЦИЯ ВЕБ-ПРИЛОЖЕНИЯ
- [x] ЗАКЛЮЧЕНИЕ
- [x] СПИСОК ИСПОЛЬЗОВАННЫХ ИСТОЧНИКОВ

## 4. Критические проверки

- Глава 2 названа точно: “ГЛАВА 2. ТЕХНОЛОГИЧЕСКИЙ ЭТАП”.
- Сокращения оформлены borderless-таблицей без видимой сетки.
- Термины оформлены borderless-таблицей без видимой сетки.
- TOC использует Word heading styles и реальное поле TableOfContents.
- Нумерация страниц начинается с аннотации как page 1, так как front matter отсутствует.

## 5. Форматирование

- [x] Times New Roman
- [x] 14 pt основной текст
- [x] 1.5 межстрочный интервал
- [x] выравнивание по ширине
- [x] первая строка 1.25 см
- [x] A4
- [x] поля: левое 3 см, правое 1.5 см, верхнее 2 см, нижнее 2 см
- [x] Heading 1 для крупных разделов и глав
- [x] Heading 2 для подразделов

## 6. Правки Беляева

- [x] введение не ретроспективное
- [x] заключение зеркалирует задачи
- [x] глава 1 без кода
- [x] есть конкретный анализ аналогов
- [x] есть функциональные и нефункциональные требования
- [x] глава 2 содержит технологический этап, толстый клиент, json-server, localStorage, React Router, Redux Toolkit
- [x] глава 3 содержит короткие фактические листинги с пояснениями
- [x] нет заявлений о реальном AI, банковских интеграциях и production-аутентификации

## 7. Вставленные рисунки

- Рисунок 2.1 — экран выбора демонстрационного пользователя.
- Рисунок 2.2 — главный экран личного бюджета.
- Рисунок 3.1 — список операций и фильтры.
- Рисунок 3.2 — форма добавления операции.
- Рисунок 3.3 — управление категориями.
- Рисунок 3.4 — аналитика бюджета.
- Рисунок 3.5 — цели накопления.
- Рисунок 3.6 — настройки приложения.
- Рисунок 3.7 — мобильная версия главного экрана.

## 8. Вставленные таблицы

- Таблица 1.1 — сравнение существующих решений.
- Таблица 1.2 — функциональные требования.
- Таблица 1.3 — нефункциональные требования.
- Таблица 2.1 — архитектурные уровни.
- Таблица 2.2 — технологии и их роль.
- Таблица 2.3 — каталоги проекта.
- Таблица 2.4 — пользовательские сценарии.
- Таблица 2.5 — REST endpoints.
- Таблица 2.6 — localStorage.
- Таблица 3.1 — результаты проверки проекта.

## 9. Вставленные листинги

- Листинг 3.1 — конфигурация маршрутов React Router.
- Листинг 3.2 — CRUD-функции транзакций.
- Листинг 3.3 — Zod-схема транзакции.
- Листинг 3.4 — Redux-селекторы фильтрации и итогов.
- Листинг 3.5 — расчет баланса и итогов.
- Листинг 3.6 — компонент диаграммы расходов Chart.js.
- Листинг 3.7 — unit-тест расчета баланса.

## 10. Ручные действия в Word

- Обновить содержание: ПКМ по содержанию → Обновить поле → Обновить целиком.
- Проверить, что Word показывает аннотацию как страницу 1.
- При необходимости вставить перед аннотацией официальные титульные/front matter страницы из шаблона и официального файла задания.
- После вставки front matter снова обновить содержание и проверить нумерацию.
`;
}

async function main() {
  const officialText = await extractDocxTextBySize(73185).catch(() => '');
  const templateText = await extractDocxTextBySize(64119).catch(() => '');
  const children = [
    ...annotation(),
    ...toc(),
    ...abbreviations(),
    ...terms(),
    ...introduction(),
    ...chapter1(),
    ...chapter2(),
    ...chapter3(),
    ...conclusion(),
    ...sources(),
  ];
  fs.writeFileSync(OUT_DOCX, await Packer.toBuffer(doc(children)));
  fs.writeFileSync(OUT_CHECK, checkText(Boolean(officialText), Boolean(templateText)), 'utf8');
  console.log(OUT_DOCX);
  console.log(OUT_CHECK);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
