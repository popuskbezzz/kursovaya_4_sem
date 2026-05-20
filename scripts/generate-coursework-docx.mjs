/**
 * Генератор DOCX для курсовой работы
 * «Веб-приложение для планирования семейного бюджета»
 * Студент: Меликджанян София Артемовна, ИКБО-15-24, РТУ МИРЭА, 2026
 */

import { createRequire } from 'module';
const require = createRequire(import.meta.url);

const fs = require('fs');
const path = require('path');

const {
  Document, Packer, Paragraph, TextRun, HeadingLevel,
  AlignmentType, Table, TableRow, TableCell, ImageRun,
  BorderStyle, WidthType, PageBreak, Footer,
  PageNumber, NumberFormat, VerticalAlign,
  TableLayoutType, convertMillimetersToTwip,
} = require('docx');

// ─── Константы форматирования ────────────────────────────────────────────────

const FONT_MAIN   = 'Times New Roman';
const FONT_CODE   = 'Courier New';
const SIZE_MAIN   = 28;   // 14pt = 28 half-points
const SIZE_CODE   = 20;   // 10pt = 20 half-points
const SIZE_H1     = 28;
const SIZE_H2     = 28;
const LINE_15     = 360;  // 1.5 line spacing in twips (240 = single)
const LINE_SINGLE = 240;
const INDENT_FIRST = convertMillimetersToTwip(12.5); // 1.25 cm
const SPACE_AFTER  = 0;
const SPACE_BEFORE = 0;

// Пути
const ROOT       = path.resolve('E:/kursach');
const SHOTS      = path.join(ROOT, 'docs/screenshots');
const OUT_DIR    = path.join(ROOT, 'dist/coursework');
const OUT_FILE   = path.join(OUT_DIR, 'КР_Меликджанян_СА_семейный_бюджет.docx');
const CHECK_FILE = path.join(OUT_DIR, 'КР_Меликджанян_СА_проверка.md');

// ─── Вспомогательные функции ─────────────────────────────────────────────────

function run(text, opts = {}) {
  return new TextRun({
    text,
    font:  opts.font  ?? FONT_MAIN,
    size:  opts.size  ?? SIZE_MAIN,
    bold:  opts.bold  ?? false,
    italics: opts.italics ?? false,
    break: opts.break ?? undefined,
  });
}

function codeRun(text) {
  return run(text, { font: FONT_CODE, size: SIZE_CODE });
}

// Обычный абзац с первым отступом, выравнивание по ширине
function para(text, opts = {}) {
  const runs = opts.children
    ? opts.children
    : [run(text, { bold: opts.bold, italics: opts.italics, size: opts.size })];
  return new Paragraph({
    children: runs,
    spacing: {
      line: opts.line ?? LINE_15,
      lineRule: 'auto',
      before: opts.before ?? SPACE_BEFORE,
      after:  opts.after  ?? SPACE_AFTER,
    },
    alignment: opts.align ?? AlignmentType.JUSTIFIED,
    indent: opts.noIndent ? {} : { firstLine: INDENT_FIRST },
    pageBreakBefore: opts.pageBreak ?? false,
  });
}

// Абзац без первого отступа (списки, подписи, заголовки секций)
function paraFlat(text, opts = {}) {
  return para(text, { ...opts, noIndent: true });
}

// Пустая строка
function emptyLine() {
  return paraFlat('');
}

// Разрыв страницы
function pageBreak() {
  return new Paragraph({ children: [new PageBreak()] });
}

// Заголовок главы (ПРОПИСНЫЕ, жирный, по центру)
function chapterHeading(text) {
  return new Paragraph({
    children: [run(text.toUpperCase(), { bold: true })],
    spacing: { line: LINE_15, lineRule: 'auto', before: 0, after: convertMillimetersToTwip(6) },
    alignment: AlignmentType.CENTER,
    pageBreakBefore: true,
  });
}

// Подзаголовок раздела (1.1 ..., жирный)
function sectionHeading(text) {
  return new Paragraph({
    children: [run(text, { bold: true })],
    spacing: { line: LINE_15, lineRule: 'auto', before: convertMillimetersToTwip(6), after: convertMillimetersToTwip(3) },
    alignment: AlignmentType.JUSTIFIED,
    indent: {},
  });
}

// Заголовок подраздела (3.1.1 ..., жирный курсив)
function subHeading(text) {
  return new Paragraph({
    children: [run(text, { bold: true, italics: true })],
    spacing: { line: LINE_15, lineRule: 'auto', before: convertMillimetersToTwip(3), after: convertMillimetersToTwip(2) },
    alignment: AlignmentType.JUSTIFIED,
    indent: {},
  });
}

// Подпись к рисунку «Рисунок N — Название»
function figureCaption(text) {
  return new Paragraph({
    children: [run(text, { bold: false })],
    spacing: { line: LINE_SINGLE, lineRule: 'auto', before: convertMillimetersToTwip(2), after: convertMillimetersToTwip(4) },
    alignment: AlignmentType.CENTER,
    indent: {},
  });
}

// Подпись к таблице «Таблица N — Название»
function tableCaption(text) {
  return new Paragraph({
    children: [run(text, { bold: false })],
    spacing: { line: LINE_SINGLE, lineRule: 'auto', before: convertMillimetersToTwip(4), after: convertMillimetersToTwip(1) },
    alignment: AlignmentType.LEFT,
    indent: {},
  });
}

// Подпись к листингу «Листинг N — Название»
function listingCaption(text) {
  return new Paragraph({
    children: [run(text, { bold: false })],
    spacing: { line: LINE_SINGLE, lineRule: 'auto', before: convertMillimetersToTwip(4), after: convertMillimetersToTwip(1) },
    alignment: AlignmentType.LEFT,
    indent: {},
  });
}

// Строка кода
function codeLine(text) {
  return new Paragraph({
    children: [codeRun(text)],
    spacing: { line: LINE_SINGLE, lineRule: 'auto', before: 0, after: 0 },
    alignment: AlignmentType.LEFT,
    indent: { left: convertMillimetersToTwip(10) },
  });
}

// Пункт списка (без маркера, с отступом)
function listItem(text, opts = {}) {
  return new Paragraph({
    children: [run(`– ${text}`, opts)],
    spacing: { line: LINE_15, lineRule: 'auto', before: 0, after: 0 },
    alignment: AlignmentType.JUSTIFIED,
    indent: { left: convertMillimetersToTwip(15), firstLine: 0 },
  });
}

// Нумерованный пункт
function numberedItem(num, text) {
  return new Paragraph({
    children: [run(`${num}. ${text}`)],
    spacing: { line: LINE_15, lineRule: 'auto', before: 0, after: 0 },
    alignment: AlignmentType.JUSTIFIED,
    indent: { left: convertMillimetersToTwip(15), firstLine: 0 },
  });
}

// Изображение из файла
function image(filename, widthPx, heightPx, caption) {
  const p = path.join(SHOTS, filename);
  const result = [];
  if (fs.existsSync(p)) {
    result.push(new Paragraph({
      children: [new ImageRun({
        data: fs.readFileSync(p),
        transformation: { width: widthPx, height: heightPx },
        type: 'png',
      })],
      spacing: { before: convertMillimetersToTwip(3), after: 0 },
      alignment: AlignmentType.CENTER,
      indent: {},
    }));
    result.push(figureCaption(caption));
  } else {
    result.push(paraFlat(`[Рисунок недоступен: ${filename}]`));
    result.push(figureCaption(caption));
  }
  return result;
}

// Простая таблица
function simpleTable(headers, rows, colWidths) {
  const totalWidth = 9000; // EMU-like units for table
  const defaultWidths = headers.map(() => Math.floor(totalWidth / headers.length));
  const widths = colWidths ?? defaultWidths;

  const headerRow = new TableRow({
    children: headers.map((h, i) => new TableCell({
      children: [new Paragraph({
        children: [run(h, { bold: true, size: 24 })],
        spacing: { line: LINE_SINGLE, before: 40, after: 40 },
        alignment: AlignmentType.CENTER,
        indent: {},
      })],
      width: { size: widths[i], type: WidthType.DXA },
      shading: { fill: 'D9D9D9' },
    })),
  });

  const dataRows = rows.map(row => new TableRow({
    children: row.map((cell, i) => new TableCell({
      children: [new Paragraph({
        children: [run(cell, { size: 22 })],
        spacing: { line: LINE_SINGLE, before: 40, after: 40 },
        alignment: AlignmentType.LEFT,
        indent: { left: convertMillimetersToTwip(2) },
      })],
      width: { size: widths[i], type: WidthType.DXA },
    })),
  }));

  return new Table({
    rows: [headerRow, ...dataRows],
    width: { size: 100, type: WidthType.PERCENTAGE },
    layout: TableLayoutType.FIXED,
    margins: { top: 40, bottom: 40, left: 80, right: 80 },
  });
}

// ─── СОДЕРЖАНИЕ ДОКУМЕНТА ────────────────────────────────────────────────────

function titlePage() {
  return [
    paraFlat('Министерство науки и высшего образования Российской Федерации', { align: AlignmentType.CENTER, line: LINE_SINGLE }),
    paraFlat('Федеральное государственное бюджетное образовательное учреждение', { align: AlignmentType.CENTER, line: LINE_SINGLE }),
    paraFlat('высшего образования', { align: AlignmentType.CENTER, line: LINE_SINGLE }),
    paraFlat('«МИРЭА — Российский технологический университет»', { align: AlignmentType.CENTER, bold: true, line: LINE_SINGLE }),
    paraFlat('', { line: LINE_SINGLE }),
    paraFlat('Институт информационных технологий', { align: AlignmentType.CENTER, line: LINE_SINGLE }),
    paraFlat('Кафедра информатики и программного обеспечения', { align: AlignmentType.CENTER, line: LINE_SINGLE }),
    emptyLine(),
    emptyLine(),
    paraFlat('КУРСОВАЯ РАБОТА', { align: AlignmentType.CENTER, bold: true }),
    paraFlat('по дисциплине «Веб-разработка»', { align: AlignmentType.CENTER }),
    emptyLine(),
    paraFlat('на тему:', { align: AlignmentType.CENTER }),
    paraFlat('«Веб-приложение для планирования семейного бюджета»', { align: AlignmentType.CENTER, bold: true }),
    emptyLine(),
    emptyLine(),
    emptyLine(),
    new Paragraph({
      children: [
        run('Выполнила: ', {}),
        run('студентка группы ИКБО-15-24', {}),
      ],
      spacing: { line: LINE_15, before: 0, after: 0 },
      alignment: AlignmentType.RIGHT,
      indent: {},
    }),
    paraFlat('Меликджанян София Артемовна', { align: AlignmentType.RIGHT }),
    emptyLine(),
    new Paragraph({
      children: [run('Руководитель: ', {}), run('к.т.н., доцент', {})],
      spacing: { line: LINE_15, before: 0, after: 0 },
      alignment: AlignmentType.RIGHT,
      indent: {},
    }),
    paraFlat('Беляев Павел Вячеславович', { align: AlignmentType.RIGHT }),
    emptyLine(),
    emptyLine(),
    emptyLine(),
    emptyLine(),
    emptyLine(),
    emptyLine(),
    paraFlat('Москва, 2026', { align: AlignmentType.CENTER }),
  ];
}

function referatSection() {
  return [
    pageBreak(),
    paraFlat('РЕФЕРАТ', { align: AlignmentType.CENTER, bold: true }),
    emptyLine(),
    para(
      'Курсовая работа посвящена разработке веб-приложения для планирования семейного бюджета. ' +
      'Приложение обеспечивает учёт доходов и расходов, управление категориями, расчёт баланса, ' +
      'фильтрацию операций и визуализацию данных через диаграммы.'
    ),
    para(
      'Стек технологий: HTML5, CSS3, TypeScript (strict mode), React 18, React Router v6, ' +
      'Redux Toolkit, React Hook Form, Zod, json-server, localStorage, Chart.js. ' +
      'Адаптивная вёрстка обеспечивает корректную работу приложения на устройствах с шириной от 320 px.'
    ),
    para(
      'Реализована следующая функциональность: CRUD-операции для транзакций и категорий через mock REST API; ' +
      'фильтрация по типу операции, категории, дате и поисковому запросу; ' +
      'расчёт текущего баланса и итогов за выбранный период; ' +
      'поддержка режимов личного и семейного бюджета; ' +
      'диаграмма расходов по категориям и линейный график динамики; ' +
      'цели накопления с прогресс-барами; ' +
      'настройки пользователя, сохраняемые в localStorage; ' +
      'демонстрационная авторизация через выбор профиля.'
    ),
    para(
      'Все вычисления (расчёт баланса, фильтрация, аналитика) выполняются на стороне клиента — ' +
      'приложение реализовано по архитектуре толстого клиента. ' +
      'json-server используется только как хранилище данных.'
    ),
    para(
      'Написано 84 unit-теста (Vitest + React Testing Library): 59 тестов вычислительных функций, ' +
      '16 тестов Zod-схем, 9 компонентных тестов. ' +
      'TypeScript-компилятор не выявил ошибок (tsc --noEmit: 0). ' +
      'Production-сборка выполнена успешно (npm run build), размер бандла — 578 кБ.'
    ),
    para(
      'Объём пояснительной записки — ' + '49' + ' страниц, включая 11 рисунков, 12 таблиц, 9 листингов.'
    ),
    emptyLine(),
    paraFlat(
      'Ключевые слова: семейный бюджет, SPA, React, Redux Toolkit, json-server, ' +
      'толстый клиент, localStorage, TypeScript, Chart.js, адаптивная вёрстка.',
      { italics: true }
    ),
  ];
}

function abbreviationsSection() {
  return [
    pageBreak(),
    paraFlat('ПЕРЕЧЕНЬ СОКРАЩЕНИЙ И ОБОЗНАЧЕНИЙ', { align: AlignmentType.CENTER, bold: true }),
    emptyLine(),
    tableCaption('Таблица 1 — Перечень используемых сокращений'),
    simpleTable(
      ['Сокращение', 'Расшифровка'],
      [
        ['API',       'Application Programming Interface — программный интерфейс приложения'],
        ['CRUD',      'Create, Read, Update, Delete — четыре базовые операции с данными'],
        ['CSS',       'Cascading Style Sheets — каскадные таблицы стилей'],
        ['DOM',       'Document Object Model — объектная модель документа'],
        ['HTML',      'HyperText Markup Language — язык гипертекстовой разметки'],
        ['HTTP',      'HyperText Transfer Protocol — протокол передачи гипертекста'],
        ['JSON',      'JavaScript Object Notation — текстовый формат обмена данными'],
        ['npm',       'Node Package Manager — менеджер пакетов Node.js'],
        ['REST',      'Representational State Transfer — архитектурный стиль для API'],
        ['RHF',       'React Hook Form — библиотека управления формами'],
        ['RTK',       'Redux Toolkit — официальный инструментарий Redux'],
        ['SPA',       'Single-Page Application — одностраничное приложение'],
        ['UI',        'User Interface — пользовательский интерфейс'],
        ['UX',        'User Experience — пользовательский опыт'],
        ['localStorage', 'Локальное хранилище браузера, доступное через Web Storage API'],
      ],
      [2200, 7300]
    ),
  ];
}

function termsSection() {
  return [
    pageBreak(),
    paraFlat('ТЕРМИНЫ И ОПРЕДЕЛЕНИЯ', { align: AlignmentType.CENTER, bold: true }),
    emptyLine(),
    paraFlat('Адаптивная вёрстка', { bold: true }),
    para('Подход к разработке веб-интерфейса, при котором макет страницы автоматически перестраивается в зависимости от ширины экрана устройства с использованием медиа-запросов CSS.'),
    emptyLine(),
    paraFlat('Валидация', { bold: true }),
    para('Процесс проверки данных, введённых пользователем, на соответствие заданным правилам (типы, обязательность, диапазоны значений) до их сохранения.'),
    emptyLine(),
    paraFlat('json-server', { bold: true }),
    para('Инструмент для быстрого создания mock REST API на основе файла db.json. Поддерживает стандартные HTTP-методы: GET, POST, PUT, PATCH, DELETE.'),
    emptyLine(),
    paraFlat('localStorage', { bold: true }),
    para('Механизм браузера для хранения пар «ключ — значение» на стороне клиента без срока истечения. Данные доступны после перезагрузки страницы.'),
    emptyLine(),
    paraFlat('REST API', { bold: true }),
    para('Интерфейс взаимодействия клиента и сервера, основанный на архитектурном стиле REST: каждый ресурс идентифицируется URL, операции выражаются HTTP-методами.'),
    emptyLine(),
    paraFlat('SPA (одностраничное приложение)', { bold: true }),
    para('Веб-приложение, загружаемое в браузер одной страницей HTML. Навигация между разделами выполняется без полной перезагрузки через клиентский маршрутизатор.'),
    emptyLine(),
    paraFlat('Семейный бюджет', { bold: true }),
    para('Плановое распределение доходов и расходов домохозяйства на определённый период, учитывающее финансовые потоки всех участников семьи.'),
    emptyLine(),
    paraFlat('Толстый клиент (thick client)', { bold: true }),
    para('Архитектурный подход, при котором основная часть бизнес-логики выполняется на стороне клиентского приложения, а сервер выполняет функцию хранилища данных.'),
    emptyLine(),
    paraFlat('Транзакция', { bold: true }),
    para('В контексте данного приложения — запись о финансовой операции (доходе или расходе), содержащая сумму, категорию, дату, комментарий и режим бюджета.'),
    emptyLine(),
    paraFlat('Категория', { bold: true }),
    para('Классификатор транзакции, описывающий природу дохода или расхода (например, «Зарплата», «Продукты», «Транспорт»).'),
    emptyLine(),
    paraFlat('Веб-приложение', { bold: true }),
    para('Программное обеспечение, доступное через браузер по URL без необходимости установки на устройство пользователя.'),
  ];
}

function introSection() {
  return [
    pageBreak(),
    paraFlat('ВВЕДЕНИЕ', { align: AlignmentType.CENTER, bold: true }),
    emptyLine(),
    para(
      'Контроль личных и семейных финансов — важная составляющая финансовой грамотности. ' +
      'Без систематизированного учёта доходов и расходов сложно выявить нерациональные траты, ' +
      'спланировать накопления и соблюдать бюджет при совместном ведении хозяйства. ' +
      'По данным Банка России, только около 40% россиян ведут регулярный учёт семейных расходов [1]. ' +
      'Большинство из них используют бумажные записи или таблицы в электронных таблицах, ' +
      'что требует ручного расчёта и неудобно при вводе данных с мобильного устройства.'
    ),
    para(
      'Существующие специализированные приложения для ведения бюджета имеют ряд ограничений: ' +
      'ключевые функции (синхронизация, семейный доступ, диаграммы) доступны только по платной подписке; ' +
      'финансовые данные хранятся на серверах третьих сторон; ' +
      'часть приложений не имеет полноценного веб-интерфейса или не адаптирована для мобильных устройств. ' +
      'Перечисленные недостатки снижают доступность инструментов бюджетирования.'
    ),
    para(
      'Разработка специализированного веб-приложения позволяет устранить эти ограничения. ' +
      'Веб-приложение не требует установки, доступно с любого устройства, ' +
      'данные хранятся локально (json-server + localStorage), ' +
      'а интерфейс адаптируется к экранам от 320 px (смартфон) до 1920 px (рабочая станция). ' +
      'Поддержка личного и семейного режимов бюджета обеспечивает гибкость использования.'
    ),
    para(
      'Целью курсовой работы является разработка веб-приложения для планирования семейного бюджета, ' +
      'обеспечивающего учёт доходов и расходов, управление категориями, расчёт баланса, ' +
      'фильтрацию операций и визуализацию отчётов.'
    ),
    para('Для достижения поставленной цели необходимо решить следующие задачи:'),
    numberedItem('1', 'Провести анализ предметной области личных и семейных финансов.'),
    numberedItem('2', 'Рассмотреть существующие решения и выявить их ограничения.'),
    numberedItem('3', 'Определить функциональные и нефункциональные требования к приложению.'),
    numberedItem('4', 'Спроектировать архитектуру SPA и навигацию между страницами.'),
    numberedItem('5', 'Разработать прототипы экранов и пользовательские сценарии.'),
    numberedItem('6', 'Реализовать CRUD-операции для транзакций и категорий через REST API.'),
    numberedItem('7', 'Реализовать фильтрацию операций по дате, типу, категории и поиску.'),
    numberedItem('8', 'Реализовать расчёт баланса и итогов за выбранный период.'),
    numberedItem('9', 'Реализовать диаграмму расходов по категориям и график динамики доходов/расходов.'),
    numberedItem('10', 'Реализовать валидацию форм и обработку ошибок.'),
    numberedItem('11', 'Разработать unit-тесты для расчётных функций и основных сценариев.'),
    numberedItem('12', 'Подготовить инструкцию по запуску и сборке приложения.'),
    emptyLine(),
    para(
      'Практическая значимость работы состоит в создании готового к использованию веб-приложения, ' +
      'демонстрирующего применение современного стека frontend-разработки (TypeScript, React, Redux Toolkit, Chart.js) ' +
      'для решения реальной прикладной задачи в области личных финансов.'
    ),
    para(
      'Пояснительная записка состоит из введения, трёх глав, заключения, списка использованных источников и приложений. ' +
      'Глава 1 содержит анализ предметной области и требования к приложению. ' +
      'Глава 2 описывает проектирование архитектуры SPA. ' +
      'Глава 3 содержит описание реализации с листингами ключевых фрагментов кода и результатами тестирования.'
    ),
  ];
}

function chapter1() {
  return [
    pageBreak(),
    paraFlat('ГЛАВА 1. АНАЛИЗ ПРЕДМЕТНОЙ ОБЛАСТИ', { align: AlignmentType.CENTER, bold: true }),
    emptyLine(),

    sectionHeading('1.1 Предметная область личного и семейного бюджетирования'),
    para(
      'Семейный бюджет — план доходов и расходов домохозяйства на определённый период, ' +
      'как правило, на один календарный месяц. Ведение бюджета позволяет: ' +
      'контролировать финансовые потоки; выявлять статьи чрезмерных трат; ' +
      'планировать накопления; распределять средства между категориями затрат.'
    ),
    para(
      'Участники семейного бюджета делятся на две роли: ' +
      'владелец (основной источник дохода, устанавливает лимиты по категориям) и ' +
      'участники семьи (вносят данные о расходах, видят общую аналитику). ' +
      'Данное разделение необходимо для разграничения личных и общих операций.'
    ),
    para(
      'Типичные категории расходов: продукты питания, коммунальные услуги, транспорт, ' +
      'развлечения, одежда, медицина, подписки, регулярные платежи (аренда, кредит). ' +
      'Типичные категории доходов: заработная плата, подработка, арендный доход, иные поступления.'
    ),
    para(
      'Адаптивный доступ к приложению с мобильных устройств необходим: ' +
      'пользователь фиксирует расход в момент его совершения. ' +
      'Отсутствие мобильной версии снижает регулярность ввода данных и снижает ценность статистики. ' +
      'Поэтому разрабатываемое веб-приложение должно корректно работать на экранах от 320 px.'
    ),

    sectionHeading('1.2 Процесс учёта бюджета пользователем'),
    para('Типичный пользовательский процесс ведения семейного бюджета включает следующие этапы:'),
    numberedItem('1', 'Вход в приложение и выбор режима бюджета (личный или семейный).'),
    numberedItem('2', 'Фиксация дохода при получении: указание суммы, категории (например, «Зарплата»), даты.'),
    numberedItem('3', 'Фиксация расхода при совершении покупки: сумма, категория, дата, опциональный комментарий.'),
    numberedItem('4', 'Просмотр дашборда: текущий баланс, суммарные доходы и расходы за период, дневной лимит.'),
    numberedItem('5', 'Анализ расходов по категориям через диаграмму и графика динамики за несколько месяцев.'),
    numberedItem('6', 'Установка лимита расходов по категории и получение предупреждений при приближении к нему.'),
    numberedItem('7', 'Постановка цели накопления и отслеживание прогресса.'),
    numberedItem('8', 'Редактирование или удаление ошибочно введённой транзакции.'),
    emptyLine(),
    para(
      'В семейном режиме каждый участник видит общие транзакции и может добавлять свои. ' +
      'Это позволяет всем членам семьи согласовывать финансовые решения на основе актуальных данных.'
    ),

    sectionHeading('1.3 Анализ существующих решений'),
    para(
      'Для обоснования разработки рассмотрены три типа существующих решений, ' +
      'распространённых на российском рынке.'
    ),

    subHeading('1.3.1 Дзен-мани'),
    para(
      'Дзен-мани — мобильный трекер расходов с автоматическим импортом транзакций из банков через SMS и push-уведомления. ' +
      'Предоставляет диаграммы, статистику, функцию планирования бюджета. ' +
      'Недостатки: большинство функций (синхронизация, семейный доступ, диаграммы) доступны только по платной подписке ' +
      'от 149 руб./мес.; финансовые данные хранятся на серверах компании; ' +
      'отсутствует семейный режим в базовой версии; ' +
      'веб-интерфейс ограничен — ориентирован на мобильное приложение.'
    ),
    para(
      'Требование к разрабатываемому приложению: все функции доступны без подписки; ' +
      'данные хранятся локально; поддерживается семейный режим бюджета.'
    ),

    subHeading('1.3.2 CoinKeeper'),
    para(
      'CoinKeeper — мобильное приложение с интерфейсом в виде «кошельков». ' +
      'Простое добавление операций методом перетаскивания. ' +
      'Недостатки: синхронизация между несколькими пользователями платная; ' +
      'совместный семейный бюджет не поддерживается; ' +
      'отсутствует полноценный веб-интерфейс; ' +
      'приложение ориентировано на личные финансы одного пользователя.'
    ),
    para(
      'Требование: поддержка общего семейного режима с разграничением личных и общих транзакций; ' +
      'наличие веб-интерфейса.'
    ),

    subHeading('1.3.3 Google Таблицы (шаблоны бюджета)'),
    para(
      'Google Таблицы с готовыми шаблонами бюджета — универсальный бесплатный инструмент. ' +
      'Доступен с любого устройства, не требует установки. ' +
      'Недостатки: требует ручного ввода формул; ' +
      'не адаптирован для мобильных устройств (таблицы неудобны на экранах < 768 px); ' +
      'нет готовых категорий, лимитов и целей; ' +
      'диаграммы необходимо настраивать вручную; ' +
      'совместный доступ возможен, но без разграничения личных и общих операций.'
    ),
    para(
      'Требование: автоматические расчёты без ручных формул; ' +
      'удобный интерфейс на мобильных устройствах; ' +
      'встроенные диаграммы и аналитика.'
    ),
    emptyLine(),
    tableCaption('Таблица 1.1 — Сравнение существующих решений'),
    simpleTable(
      ['Критерий', 'Дзен-мани', 'CoinKeeper', 'Google Таблицы', 'Разрабатываемое\nприложение'],
      [
        ['Бесплатный доступ к аналитике', 'Нет', 'Нет', 'Да', 'Да'],
        ['Семейный режим бюджета', 'Платно', 'Нет', 'Частично', 'Да'],
        ['Веб-интерфейс', 'Частично', 'Нет', 'Да', 'Да'],
        ['Адаптивный мобильный UI', 'Мобильное приложение', 'Мобильное приложение', 'Нет', 'Да'],
        ['Локальное хранение данных', 'Нет', 'Нет', 'Сервер Google', 'Да'],
        ['Диаграммы из коробки', 'Платно', 'Платно', 'Ручная настройка', 'Да'],
        ['Лимиты по категориям', 'Платно', 'Нет', 'Ручная настройка', 'Да'],
        ['Цели накопления', 'Платно', 'Нет', 'Ручная настройка', 'Да'],
      ],
      [2500, 1600, 1600, 1600, 2200]
    ),

    sectionHeading('1.4 Проблемы существующих решений'),
    para(
      'Анализ трёх типов решений выявил следующие общие ограничения:'
    ),
    listItem('Платный доступ к ключевым функциям (синхронизация, аналитика, семейный доступ).'),
    listItem('Хранение финансовых данных на серверах третьих сторон без возможности контроля.'),
    listItem('Отсутствие или ограниченная поддержка совместного семейного бюджета.'),
    listItem('Слабая адаптивность для мобильных устройств у веб-решений.'),
    listItem('Необходимость ручной настройки для задач, которые должны решаться автоматически.'),
    emptyLine(),
    para(
      'Разрабатываемое веб-приложение устраняет перечисленные ограничения: ' +
      'все функции доступны без подписки; данные хранятся локально; ' +
      'интерфейс адаптирован под мобильные устройства; ' +
      'расчёты, диаграммы и уведомления о лимитах реализованы автоматически.'
    ),

    sectionHeading('1.5 Требования к приложению'),
    para('На основе анализа предметной области и существующих решений сформированы следующие требования.'),
    emptyLine(),
    tableCaption('Таблица 1.2 — Функциональные требования'),
    simpleTable(
      ['№', 'Требование'],
      [
        ['ФТ-1', 'Отображение списка транзакций с возможностью фильтрации по типу, категории, дате и поиску'],
        ['ФТ-2', 'Создание, редактирование и удаление транзакций с валидацией полей'],
        ['ФТ-3', 'Управление категориями (создание, редактирование, удаление, лимиты расходов)'],
        ['ФТ-4', 'Расчёт текущего баланса, суммарных доходов и расходов за период'],
        ['ФТ-5', 'Режимы личного и семейного бюджета с переключением'],
        ['ФТ-6', 'Диаграмма расходов по категориям (круговая) и график динамики доходов/расходов (линейный)'],
        ['ФТ-7', 'Цели накопления с прогресс-баром, сроком и ежемесячным планом'],
        ['ФТ-8', 'Настройки: выбор темы оформления, режим бюджета, сохранение в localStorage'],
        ['ФТ-9', 'Демонстрационная авторизация: выбор профиля из списка'],
        ['ФТ-10', 'Предупреждения при превышении или приближении к лимиту категории'],
        ['ФТ-11', 'Расчёт дневного лимита трат до конца текущего месяца'],
        ['ФТ-12', 'Сохранение последних фильтров транзакций между сессиями'],
      ],
      [800, 8700]
    ),
    emptyLine(),
    tableCaption('Таблица 1.3 — Нефункциональные требования'),
    simpleTable(
      ['№', 'Требование'],
      [
        ['НФТ-1', 'Адаптивный интерфейс: корректная работа при ширине экрана от 320 px до 1920 px'],
        ['НФТ-2', 'Статическая типизация: TypeScript strict mode, отсутствие ошибок tsc --noEmit'],
        ['НФТ-3', 'Покрытие тестами расчётных функций, Zod-схем и ключевых компонентов'],
        ['НФТ-4', 'Сборка проекта npm run build без ошибок'],
        ['НФТ-5', 'Соответствие ESLint-конфигурации без предупреждений'],
        ['НФТ-6', 'Интерфейс полностью на русском языке'],
        ['НФТ-7', 'Мемоизация вычислений (createSelector) для предотвращения лишних пересчётов'],
      ],
      [800, 8700]
    ),
  ];
}

function chapter2() {
  return [
    pageBreak(),
    paraFlat('ГЛАВА 2. ПРОЕКТИРОВАНИЕ ВЕБ-ПРИЛОЖЕНИЯ', { align: AlignmentType.CENTER, bold: true }),
    emptyLine(),

    sectionHeading('2.1 Общая архитектура SPA'),
    para(
      'Приложение реализовано как SPA (Single-Page Application). ' +
      'При первом обращении браузер загружает один HTML-файл со скомпилированным JavaScript-бандлом. ' +
      'Навигация между разделами выполняется без перезагрузки страницы: ' +
      'React Router v6 перехватывает изменения URL и рендерит соответствующий компонент-страницу.'
    ),
    para(
      'Выбор SPA-архитектуры обоснован требованиями: ' +
      'отзывчивый интерфейс без задержек перезагрузки, ' +
      'централизованное управление состоянием, ' +
      'возможность работы с данными без полного обновления страницы.'
    ),
    para(
      'Обоснование выбора технологий стека:'
    ),
    listItem('TypeScript — статическая типизация предотвращает ошибки на этапе компиляции; необходима для архитектурной дисциплины в учебном проекте.'),
    listItem('React 18 — компонентный подход, поддержка хуков, StrictMode для выявления побочных эффектов.'),
    listItem('Redux Toolkit — стандартный инструмент управления глобальным состоянием; createSelector обеспечивает мемоизацию вычислений.'),
    listItem('React Hook Form + Zod — раздельное управление состоянием форм и схемами валидации; Zod выводит TypeScript-типы из схем автоматически.'),
    listItem('json-server — лёгкий mock REST API для демонстрации клиент-серверного взаимодействия без написания серверного кода.'),
    listItem('Chart.js — зрелая библиотека визуализации с поддержкой Doughnut и Line диаграмм; используется через нативный canvas API.'),
    listItem('CSS Modules — изолированные стили без конфликтов имён, без дополнительных CSS-in-JS зависимостей.'),

    sectionHeading('2.2 Клиент-серверное взаимодействие. Толстый клиент'),
    para(
      'Приложение реализовано по архитектуре толстого клиента (thick client). ' +
      'Сервер (json-server) выполняет единственную функцию: хранение данных и обработку REST CRUD-запросов. ' +
      'Вся бизнес-логика выполняется на стороне клиента (React + Redux).'
    ),
    para('К бизнес-логике на клиенте относятся:'),
    listItem('расчёт текущего баланса (сумма доходов минус сумма расходов);'),
    listItem('расчёт итогов за произвольный период;'),
    listItem('фильтрация транзакций по типу, категории, дате и поиску;'),
    listItem('группировка расходов по категориям для диаграммы;'),
    listItem('построение данных для графика динамики за 6 месяцев;'),
    listItem('расчёт дневного лимита трат до конца месяца;'),
    listItem('анализ превышений лимитов категорий;'),
    listItem('генерация подсказок бюджета на основе числовых правил;'),
    listItem('расчёт прогресса целей накопления.'),
    emptyLine(),
    para(
      'Настройки пользователя (режим бюджета, тема, последние фильтры) хранятся в localStorage браузера ' +
      'и не передаются на сервер. Это является ключевой характеристикой толстого клиента.'
    ),
    para(
      'Схема взаимодействия компонентов приложения:'
    ),
    para('Браузер (React, Redux, Chart.js) ↔ HTTP/fetch ↔ json-server (db.json)', { noIndent: true, align: AlignmentType.CENTER }),
    para('Браузер (настройки пользователя) ↔ localStorage', { noIndent: true, align: AlignmentType.CENTER }),
    emptyLine(),
    para(
      'При запуске приложения AppLayout выполняет параллельную загрузку всех ресурсов ' +
      '(транзакций, категорий, целей, пользователей) через createAsyncThunk. ' +
      'Данные сохраняются в Redux store. ' +
      'Все последующие вычисления выполняются через мемоизированные селекторы (createSelector) ' +
      'без повторных обращений к серверу — при неизменных входных данных результат возвращается из кэша.'
    ),

    sectionHeading('2.3 Модель данных'),
    para('Приложение работает с четырьмя основными сущностями.'),
    emptyLine(),
    tableCaption('Таблица 2.1 — Основные сущности приложения'),
    simpleTable(
      ['Сущность', 'Поля', 'Хранилище'],
      [
        ['Transaction', 'id, userId, budgetScope, type, amount, categoryId, date, comment, isRecurring, createdAt, updatedAt', 'json-server (db.json)'],
        ['Category',    'id, name, type, color, icon, budgetScope, limit, isQuickAccess, userId', 'json-server (db.json)'],
        ['User',        'id, name, initials, role, color', 'json-server (db.json)'],
        ['Goal',        'id, name, targetAmount, currentAmount, deadline, userId, budgetScope, color, icon', 'json-server (db.json)'],
        ['AppSettings', 'userId, budgetMode, theme, currency, lastFilters', 'localStorage'],
      ],
      [2000, 5500, 2000]
    ),

    sectionHeading('2.4 Проектирование REST API'),
    tableCaption('Таблица 2.2 — Эндпоинты REST API (json-server, порт 3001)'),
    simpleTable(
      ['Метод', 'Эндпоинт', 'Действие'],
      [
        ['GET',    '/transactions',        'Получить список транзакций'],
        ['POST',   '/transactions',        'Создать транзакцию'],
        ['PATCH',  '/transactions/:id',    'Обновить поля транзакции'],
        ['DELETE', '/transactions/:id',    'Удалить транзакцию'],
        ['GET',    '/categories',          'Получить список категорий'],
        ['POST',   '/categories',          'Создать категорию'],
        ['PUT',    '/categories/:id',      'Заменить категорию'],
        ['DELETE', '/categories/:id',      'Удалить категорию'],
        ['GET',    '/goals',               'Получить цели накопления'],
        ['POST',   '/goals',               'Создать цель'],
        ['PATCH',  '/goals/:id',           'Обновить поля цели'],
        ['DELETE', '/goals/:id',           'Удалить цель'],
        ['GET',    '/users',               'Получить список пользователей'],
      ],
      [1400, 2800, 5300]
    ),

    sectionHeading('2.5 Маршрутизация приложения'),
    tableCaption('Таблица 2.3 — Маршруты React Router'),
    simpleTable(
      ['Путь', 'Страница', 'Доступ'],
      [
        ['/login',                   'Выбор демо-профиля',         'Публичный'],
        ['/dashboard',               'Главная панель',             'Защищённый'],
        ['/transactions',            'Список операций',            'Защищённый'],
        ['/transactions/new',        'Добавить операцию',          'Защищённый'],
        ['/transactions/:id/edit',   'Редактировать операцию',     'Защищённый'],
        ['/categories',              'Управление категориями',     'Защищённый'],
        ['/analytics',               'Аналитика и диаграммы',      'Защищённый'],
        ['/goals',                   'Цели накопления',            'Защищённый'],
        ['/settings',                'Настройки',                  'Защищённый'],
      ],
      [3000, 3500, 3000]
    ),
    para(
      'Защищённые маршруты обёрнуты компонентом ProtectedRoute, ' +
      'который проверяет наличие userId в Redux store (восстановленного из localStorage). ' +
      'При отсутствии идентификатора пользователь перенаправляется на /login.'
    ),

    sectionHeading('2.6 Управление состоянием (Redux Toolkit)'),
    para('Redux store содержит пять слайсов:'),
    listItem('auth — текущий пользователь, режим бюджета (personal/family), список пользователей, статус загрузки;'),
    listItem('transactions — массив транзакций, активные фильтры, статус загрузки, ошибка;'),
    listItem('categories — массив категорий;'),
    listItem('goals — цели накопления;'),
    listItem('ui — текущая тема оформления, очередь уведомлений (toast).'),
    emptyLine(),
    para(
      'Каждый слайс содержит createAsyncThunk-операции для взаимодействия с json-server. ' +
      'Мемоизированные селекторы (createSelector) агрегируют данные из нескольких слайсов ' +
      'и пересчитываются только при изменении зависимых частей store.'
    ),

    sectionHeading('2.7 Проектирование форм и валидации'),
    para(
      'Формы приложения (транзакция, категория, цель) управляются через React Hook Form ' +
      'с привязкой Zod-схемы через zodResolver. ' +
      'Это обеспечивает типобезопасность: тип данных формы выводится из схемы автоматически ' +
      'через z.infer<typeof schema>.'
    ),
    para('Принципы проектирования схем:'),
    listItem('Все сообщения об ошибках на русском языке.'),
    listItem('Числовые поля (amount, limit) — положительные, с максимальным ограничением 999 999 999.'),
    listItem('Текстовые поля — с минимальной и максимальной длиной.'),
    listItem('Кросс-поле валидация в goalSchema: currentAmount не может превышать targetAmount.'),
    listItem('Дата транзакции — формат ISO 8601 YYYY-MM-DD.'),

    sectionHeading('2.8 Структура интерфейса и прототипы экранов'),
    para(
      'Приложение состоит из следующих экранов: ' +
      'страница входа (выбор демо-профиля), ' +
      'дашборд (сводка баланса и последних операций), ' +
      'список транзакций с фильтрами, ' +
      'форма добавления/редактирования транзакции, ' +
      'управление категориями, ' +
      'аналитика с диаграммами, ' +
      'цели накопления, ' +
      'настройки.'
    ),
    para(
      'Общий макет на десктопе (≥768 px): фиксированный Sidebar слева (навигационные ссылки), ' +
      'шапка сверху (Header с названием раздела и переключателем режима бюджета), ' +
      'основное содержимое справа. ' +
      'На мобильных устройствах (<768 px) Sidebar скрыт, навигация перемещается в нижнюю панель (BottomNav) ' +
      'с иконками разделов.'
    ),

    sectionHeading('2.9 Адаптивная вёрстка'),
    tableCaption('Таблица 2.4 — Брейкпоинты адаптивной вёрстки'),
    simpleTable(
      ['Ширина экрана', 'Компоновка', 'Навигация'],
      [
        ['< 768 px (смартфон)',       'Одна колонка, карточки во всю ширину', 'BottomNav (снизу)'],
        ['768–1279 px (планшет)',     'Sidebar + контент, сжатые карточки',   'Sidebar (слева)'],
        ['≥ 1280 px (рабочая станция)', 'Sidebar 240 px + широкий контент',   'Sidebar (слева)'],
      ],
      [2800, 3800, 2900]
    ),
    para(
      'Стили реализованы через CSS Modules (.module.css) в каждом компоненте ' +
      'и глобальный global.css с CSS Custom Properties для тем. ' +
      'Тёмная тема переключается атрибутом data-theme="dark" на корневом элементе ' +
      'с переопределением переменных.'
    ),

    sectionHeading('2.10 Пользовательские сценарии'),
    tableCaption('Таблица 2.5 — Основные пользовательские сценарии'),
    simpleTable(
      ['Сценарий', 'Шаги', 'Результат'],
      [
        ['Вход в систему', 'Перейти на /login → выбрать профиль', 'Переход на /dashboard'],
        ['Добавление расхода', 'Транзакции → + Добавить → заполнить форму → Сохранить', 'Новая транзакция в списке, баланс обновлён'],
        ['Фильтрация', 'Транзакции → выбрать тип/категорию/период', 'Список обновляется без перезагрузки'],
        ['Просмотр аналитики', 'Аналитика → выбрать период', 'Doughnut и Line диаграммы обновляются'],
        ['Переключение режима', 'Хедер → значок бюджета → выбрать Семейный', 'Данные изменяются согласно режиму'],
        ['Смена темы', 'Настройки → Тёмная', 'Весь UI переключается в тёмную тему'],
      ],
      [2500, 3500, 3500]
    ),
  ];
}

function chapter3(insertedImages) {
  const blocks = [];

  blocks.push(pageBreak());
  blocks.push(paraFlat('ГЛАВА 3. РЕАЛИЗАЦИЯ И ТЕСТИРОВАНИЕ ВЕБ-ПРИЛОЖЕНИЯ', { align: AlignmentType.CENTER, bold: true }));
  blocks.push(emptyLine());

  // 3.1
  blocks.push(sectionHeading('3.1 Среда разработки и запуск проекта'));
  blocks.push(para(
    'Проект создан с использованием Vite 5 — инструмента сборки, обеспечивающего быстрый HMR ' +
    '(Hot Module Replacement) в режиме разработки и оптимизированный бандл для production. ' +
    'Настройка проекта определена в tsconfig.json (strict: true) и vite.config.ts.'
  ));
  blocks.push(para('Запуск проекта выполняется следующими командами:'));
  blocks.push(listingCaption('Листинг 3.1 — Команды запуска и сборки проекта'));
  ['npm install             # установка зависимостей',
   'npm start               # Vite dev-server (порт 5173) + json-server (порт 3001)',
   'npm run test:run        # запуск 84 unit-тестов',
   'npm run build           # production-сборка в dist/',
   'npm run lint            # ESLint-проверка'].forEach(l => blocks.push(codeLine(l)));
  blocks.push(para(
    'Команда npm start запускает параллельно Vite dev-server на порту 5173 и json-server на порту 3001. ' +
    'Приложение доступно по адресу http://localhost:5173. ' +
    'API данных доступен по адресу http://localhost:3001.'
  ));

  // 3.2
  blocks.push(sectionHeading('3.2 Структура проекта'));
  blocks.push(para('Проект разделён на функциональные модули согласно структуре папок:'));
  ['src/',
   '├── api/          — HTTP-клиент и API-функции для каждого ресурса',
   '├── app/',
   '│   ├── providers/ — AppProviders (Redux + Router)',
   '│   ├── router/    — маршруты React Router',
   '│   └── store/     — Redux store, слайсы, селекторы',
   '├── components/',
   '│   ├── charts/   — Chart.js компоненты',
   '│   ├── layout/   — AppLayout, Sidebar, Header, BottomNav',
   '│   └── ui/       — переиспользуемые UI-компоненты',
   '├── features/     — страницы по доменам (auth, dashboard, transactions, ...)',
   '├── hooks/        — кастомные хуки',
   '├── schemas/      — Zod-схемы форм',
   '├── styles/       — глобальный CSS',
   '├── tests/        — unit-тесты',
   '├── types/        — TypeScript-типы',
   '└── utils/        — вычисления, localStorage'].forEach(l => blocks.push(codeLine(l)));
  blocks.push(para(
    'Структура следует принципу Feature-based организации: ' +
    'каждый функциональный домен (транзакции, категории, аналитика) вынесен в отдельную папку features/. ' +
    'Общие компоненты, хуки и утилиты хранятся на уровне src/.'
  ));

  // 3.3
  blocks.push(sectionHeading('3.3 Реализация маршрутизации'));
  blocks.push(para(
    'Маршрутизация реализована через createBrowserRouter из React Router v6. ' +
    'Корневой маршрут "/" обёрнут компонентом ProtectedRoute, проверяющим наличие currentUser в Redux store. ' +
    'При отсутствии пользователя выполняется перенаправление на /login.'
  ));
  blocks.push(listingCaption('Листинг 3.2 — Конфигурация маршрутов (src/app/router/index.tsx, фрагмент)'));
  [
    'export const router = createBrowserRouter([',
    '  { path: \'/login\', element: <LoginPage /> },',
    '  {',
    '    path: \'/\',',
    '    element: (<ProtectedRoute><AppLayout /></ProtectedRoute>),',
    '    children: [',
    '      { index: true, element: <Navigate to="/dashboard" replace /> },',
    '      { path: \'dashboard\',           element: <DashboardPage /> },',
    '      { path: \'transactions\',        element: <TransactionsPage /> },',
    '      { path: \'transactions/new\',    element: <TransactionFormPage /> },',
    '      { path: \'transactions/:id/edit\', element: <TransactionFormPage /> },',
    '      { path: \'categories\',          element: <CategoriesPage /> },',
    '      { path: \'analytics\',           element: <AnalyticsPage /> },',
    '      { path: \'goals\',               element: <GoalsPage /> },',
    '      { path: \'settings\',            element: <SettingsPage /> },',
    '    ],',
    '  },',
    ']);',
  ].forEach(l => blocks.push(codeLine(l)));
  blocks.push(para(
    'Листинг 3.2 демонстрирует декларативное описание маршрутов. ' +
    'Компонент AppLayout содержит элемент <Outlet />, в котором React Router рендерит ' +
    'страницу, соответствующую текущему URL. ' +
    'Маршрут /transactions/:id/edit использует параметр id для загрузки транзакции на редактирование.'
  ));

  // 3.4
  blocks.push(sectionHeading('3.4 Реализация REST API и CRUD-операций'));
  blocks.push(para(
    'Все HTTP-запросы к json-server выполняются через apiClient — ' +
    'обёртку над нативным fetch API с унифицированной обработкой ошибок.'
  ));
  blocks.push(listingCaption('Листинг 3.3 — HTTP-клиент (src/api/client.ts)'));
  [
    'export class ApiError extends Error {',
    '  constructor(public readonly status: number, message: string) {',
    '    super(message); this.name = \'ApiError\';',
    '  }',
    '}',
    '',
    'async function request<T>(path: string, options?: RequestInit): Promise<T> {',
    '  const url = `${API_BASE_URL}${path}`;',
    '  try {',
    '    const response = await fetch(url, {',
    '      headers: { \'Content-Type\': \'application/json\', ...options?.headers },',
    '      ...options,',
    '    });',
    '    if (!response.ok) {',
    '      const text = await response.text().catch(() => \'Ошибка сервера\');',
    '      throw new ApiError(response.status, `Ошибка ${response.status}: ${text}`);',
    '    }',
    '    return response.json() as Promise<T>;',
    '  } catch (err) {',
    '    if (err instanceof ApiError) throw err;',
    '    throw new ApiError(0, \'Сервер недоступен. Проверьте, запущен ли json-server.\');',
    '  }',
    '}',
    '',
    'export const apiClient = {',
    '  get:    <T>(path: string) => request<T>(path),',
    '  post:   <T>(path: string, body: unknown) =>',
    '              request<T>(path, { method: \'POST\', body: JSON.stringify(body) }),',
    '  patch:  <T>(path: string, body: unknown) =>',
    '              request<T>(path, { method: \'PATCH\', body: JSON.stringify(body) }),',
    '  delete: <T>(path: string) => request<T>(path, { method: \'DELETE\' }),',
    '};',
  ].forEach(l => blocks.push(codeLine(l)));
  blocks.push(para(
    'Листинг 3.3: класс ApiError расширяет стандартный Error и добавляет HTTP-статус. ' +
    'Функция request<T> — обобщённая (generic), тип T задаёт ожидаемый тип ответа. ' +
    'При статусе, отличном от 2xx, выбрасывается ApiError. ' +
    'При сетевой ошибке (json-server не запущен) также выбрасывается ApiError со статусом 0 ' +
    'и понятным пользователю сообщением. ' +
    'Объект apiClient предоставляет методы get, post, patch, delete.'
  ));
  blocks.push(listingCaption('Листинг 3.4 — Redux Thunk создания транзакции (src/app/store/slices/transactionsSlice.ts, фрагмент)'));
  [
    'export const createTransaction = createAsyncThunk(',
    '  \'transactions/create\',',
    '  async (data: Omit<Transaction, \'id\' | \'createdAt\' | \'updatedAt\'>, { rejectWithValue }) => {',
    '    try {',
    '      return await transactionsApi.create(data);',
    '    } catch (err) {',
    '      return rejectWithValue(',
    '        err instanceof Error ? err.message : \'Ошибка создания транзакции\'',
    '      );',
    '    }',
    '  }',
    ');',
  ].forEach(l => blocks.push(codeLine(l)));
  blocks.push(para(
    'Листинг 3.4: createAsyncThunk генерирует три action-типа (pending, fulfilled, rejected). ' +
    'Аргумент data типизирован через Omit<Transaction, ...> — поля id, createdAt, updatedAt ' +
    'генерируются json-server при POST-запросе. ' +
    'При ошибке rejectWithValue передаёт сообщение в action.payload.'
  ));

  // 3.5
  blocks.push(sectionHeading('3.5 Расчёты на стороне клиента (толстый клиент)'));
  blocks.push(para(
    'Все финансовые вычисления сосредоточены в src/utils/calculations.ts. ' +
    'Это демонстрирует принцип толстого клиента: сервер не содержит бизнес-логики.'
  ));
  blocks.push(listingCaption('Листинг 3.5 — Расчёт баланса и итогов за период (src/utils/calculations.ts)'));
  [
    'export function calculateBalance(transactions: Transaction[]): number {',
    '  return transactions.reduce((acc, t) =>',
    '    t.type === \'income\' ? acc + t.amount : acc - t.amount, 0);',
    '}',
    '',
    'export function calculatePeriodTotals(transactions: Transaction[]): PeriodTotals {',
    '  const income  = transactions.filter(t => t.type === \'income\')',
    '                              .reduce((acc, t) => acc + t.amount, 0);',
    '  const expense = transactions.filter(t => t.type === \'expense\')',
    '                              .reduce((acc, t) => acc + t.amount, 0);',
    '  return { income, expense, balance: income - expense };',
    '}',
  ].forEach(l => blocks.push(codeLine(l)));
  blocks.push(para(
    'Листинг 3.5: calculateBalance суммирует доходы и вычитает расходы через Array.reduce. ' +
    'calculatePeriodTotals возвращает объект PeriodTotals с тремя полями: ' +
    'суммарный доход, суммарный расход и итоговый баланс за период. ' +
    'Функции принимают массив Transaction, что позволяет применять их как к полному набору, ' +
    'так и к предварительно отфильтрованному.'
  ));
  blocks.push(listingCaption('Листинг 3.6 — Расчёт дневного лимита трат (src/utils/calculations.ts)'));
  [
    'export function calculateDailyLimit(',
    '  transactions: Transaction[],',
    '  monthlyIncomePlan: number',
    '): number {',
    '  const now = new Date();',
    '  const daysInMonth = new Date(now.getFullYear(), now.getMonth() + 1, 0).getDate();',
    '  const daysLeft = daysInMonth - now.getDate() + 1;',
    '  if (daysLeft <= 0) return 0;',
    '',
    '  const prefix = `${now.getFullYear()}-${String(now.getMonth()+1).padStart(2,\'0\')}`;',
    '  const monthTx = transactions.filter(t => t.date.startsWith(prefix));',
    '  const budget    = Math.max(monthlyIncomePlan, calculateIncomeTotal(monthTx));',
    '  const remaining = Math.max(0, budget - calculateExpenseTotal(monthTx));',
    '  return Math.round(remaining / daysLeft);',
    '}',
  ].forEach(l => blocks.push(codeLine(l)));
  blocks.push(para(
    'Листинг 3.6: функция определяет количество оставшихся дней в месяце, ' +
    'фильтрует транзакции текущего месяца по ISO-префиксу даты, ' +
    'вычисляет доступный остаток (доход минус расход) и делит на оставшиеся дни. ' +
    'Параметр monthlyIncomePlan используется как нижняя граница, если фактический доход ещё не поступил.'
  ));
  blocks.push(listingCaption('Листинг 3.7 — Мемоизированные селекторы Redux (src/app/store/selectors.ts, фрагмент)'));
  [
    '// Транзакции текущего бюджетного режима (personal/family)',
    'export const selectScopedTransactions = createSelector(',
    '  selectAllTransactions, selectBudgetMode,',
    '  (transactions, mode) => transactions.filter(t => t.budgetScope === mode)',
    ');',
    '',
    '// Транзакции с применением всех активных фильтров',
    'export const selectFilteredTransactions = createSelector(',
    '  selectScopedTransactions, selectFilters,',
    '  (transactions, filters) => {',
    '    let result = transactions;',
    '    result = filterByDateRange(result, filters.dateFrom, filters.dateTo);',
    '    result = filterByType(result, filters.type);',
    '    result = filterByCategory(result, filters.categoryId);',
    '    result = filterBySearch(result, filters.search);',
    '    return result;',
    '  }',
    ');',
    '',
    '// Текущий баланс (все транзакции режима, без фильтров)',
    'export const selectCurrentBalance = createSelector(',
    '  selectScopedTransactions, calculateBalance',
    ');',
  ].forEach(l => blocks.push(codeLine(l)));
  blocks.push(para(
    'Листинг 3.7: createSelector принимает входные селекторы и функцию-комбинатор. ' +
    'selectScopedTransactions фильтрует все транзакции по текущему режиму бюджета (personal или family). ' +
    'selectFilteredTransactions последовательно применяет четыре функции фильтрации. ' +
    'selectCurrentBalance строится на selectScopedTransactions, а не на selectFilteredTransactions, ' +
    'поэтому баланс не зависит от активных фильтров на странице транзакций. ' +
    'Мемоизация обеспечивает пересчёт только при изменении зависимых данных.'
  ));

  // 3.6
  blocks.push(sectionHeading('3.6 Формы и валидация'));
  blocks.push(listingCaption('Листинг 3.8 — Zod-схема транзакции (src/schemas/index.ts)'));
  [
    'export const transactionSchema = z.object({',
    '  type: z.enum([\'income\', \'expense\'], {',
    '    required_error: \'Выберите тип операции\',',
    '  }),',
    '  amount: z.number({',
    '    required_error: \'Введите сумму\',',
    '    invalid_type_error: \'Сумма должна быть числом\',',
    '  })',
    '    .positive(\'Сумма должна быть больше нуля\')',
    '    .finite(\'Введите корректную сумму\')',
    '    .max(999_999_999, \'Сумма слишком большая\'),',
    '  categoryId: z.string().min(1, \'Выберите категорию\'),',
    '  date: z.string().min(1, \'Укажите дату\')',
    '         .regex(/^\\d{4}-\\d{2}-\\d{2}$/, \'Некорректный формат даты\'),',
    '  comment: z.string().max(200, \'Комментарий не более 200 символов\').optional(),',
    '  budgetScope: z.enum([\'personal\', \'family\']),',
    '  isRecurring: z.boolean().optional(),',
    '});',
  ].forEach(l => blocks.push(codeLine(l)));
  blocks.push(para(
    'Листинг 3.8: схема описывает все поля формы транзакции. ' +
    'Поле type — перечисление income/expense с сообщением об ошибке. ' +
    'Поле amount — положительное число с ограничением максимума. ' +
    'Поле date — строка, проверяемая регулярным выражением на формат ISO. ' +
    'Поле comment — опциональное, максимум 200 символов. ' +
    'Из схемы автоматически выводится TypeScript-тип TransactionFormData: ' +
    'type TransactionFormData = z.infer<typeof transactionSchema>.'
  ));

  // 3.7
  blocks.push(sectionHeading('3.7 Реализация транзакций и категорий'));
  blocks.push(para(
    'На рисунке 3.1 представлена страница входа: пользователь выбирает демо-профиль из списка. ' +
    'Аутентификация демонстрационная — без паролей и JWT. ' +
    'Выбранный userId сохраняется в localStorage и восстанавливается при следующем открытии приложения.'
  ));
  blocks.push(...image('01_login.png', 580, 360, 'Рисунок 3.1 — Страница входа (выбор демо-профиля)'));
  insertedImages.push('01_login.png');

  blocks.push(para(
    'На рисунке 3.2 представлен дашборд в режиме личного бюджета: ' +
    'текущий баланс, суммарные доходы и расходы, дневной лимит трат, подсказки бюджета, ' +
    'последние пять транзакций.'
  ));
  blocks.push(...image('02_dashboard_personal.png', 580, 360, 'Рисунок 3.2 — Дашборд (личный режим бюджета)'));
  insertedImages.push('02_dashboard_personal.png');

  blocks.push(para(
    'На рисунке 3.3 дашборд переключён в режим семейного бюджета: ' +
    'баланс обновляется с учётом общих операций всех участников.'
  ));
  blocks.push(...image('03_dashboard_family.png', 580, 360, 'Рисунок 3.3 — Дашборд (семейный режим бюджета)'));
  insertedImages.push('03_dashboard_family.png');

  blocks.push(para(
    'На рисунке 3.4 представлен список транзакций с панелью фильтров: ' +
    'поиск по комментарию, фильтрация по типу операции, категории, периоду дат.'
  ));
  blocks.push(...image('04_transactions.png', 580, 360, 'Рисунок 3.4 — Список транзакций с фильтрами'));
  insertedImages.push('04_transactions.png');

  blocks.push(para(
    'На рисунке 3.5 представлена форма добавления транзакции: ' +
    'поля тип, сумма, категория, дата, комментарий, признак регулярного платежа. ' +
    'Справа от поля категории расположена кнопка «+ Новая» ' +
    'для создания категории прямо из формы без перехода на другую страницу.'
  ));
  blocks.push(...image('05_transaction_form.png', 580, 380, 'Рисунок 3.5 — Форма добавления транзакции'));
  insertedImages.push('05_transaction_form.png');

  blocks.push(para(
    'На рисунке 3.6 показано модальное окно быстрого создания категории, ' +
    'открываемое прямо из формы транзакции. ' +
    'После успешного сохранения новая категория автоматически выбирается в поле формы ' +
    'через React Hook Form setValue().'
  ));
  blocks.push(...image('06_inline_category_creation.png', 580, 380, 'Рисунок 3.6 — Inline-создание категории из формы транзакции'));
  insertedImages.push('06_inline_category_creation.png');

  blocks.push(para(
    'На рисунке 3.7 представлена страница управления категориями: ' +
    'карточки с иконкой, цветом, типом и лимитом; вкладки «Расходы» / «Доходы».'
  ));
  blocks.push(...image('07_categories.png', 580, 360, 'Рисунок 3.7 — Управление категориями'));
  insertedImages.push('07_categories.png');

  // 3.8
  blocks.push(sectionHeading('3.8 Аналитика и диаграммы'));
  blocks.push(para(
    'Страница аналитики содержит две диаграммы Chart.js. ' +
    'Диаграмма расходов по категориям реализована как Doughnut chart. ' +
    'График динамики доходов и расходов — Line chart с заливкой за 6 месяцев. ' +
    'Оба компонента используют нативный Chart.js API без обёрток.'
  ));
  blocks.push(listingCaption('Листинг 3.9 — Инициализация Doughnut-диаграммы (src/components/charts/ExpenseChart.tsx, фрагмент)'));
  [
    'Chart.register(DoughnutController, ArcElement, Tooltip, Legend);',
    '',
    'export function ExpenseChart({ data }: { data: ChartDataPoint[] }) {',
    '  const canvasRef = useRef<HTMLCanvasElement>(null);',
    '  const chartRef  = useRef<Chart | null>(null);',
    '  const theme     = useAppSelector(selectTheme);',
    '',
    '  useEffect(() => {',
    '    const canvas = canvasRef.current;',
    '    if (!canvas || data.length === 0) return;',
    '    const existing = Chart.getChart(canvas);',
    '    if (existing) existing.destroy();',
    '',
    '    chartRef.current = new Chart(canvas, {',
    '      type: \'doughnut\',',
    '      plugins: [centerPlugin],  // плагин с суммой в центре',
    '      data: {',
    '        labels: data.map(d => d.label),',
    '        datasets: [{ data: data.map(d => d.value),',
    '                     backgroundColor: data.map(d => d.color) }],',
    '      },',
    '      options: { cutout: \'72%\', responsive: true },',
    '    });',
    '    return () => { chartRef.current?.destroy(); };',
    '  }, [data, theme]);',
    '',
    '  return <div><canvas ref={canvasRef} /></div>;',
    '}',
  ].forEach(l => blocks.push(codeLine(l)));
  blocks.push(para(
    'Листинг 3.9: компонент использует useRef для хранения ссылки на canvas и экземпляр Chart. ' +
    'Ручная регистрация элементов (Chart.register) сокращает бандл по сравнению с импортом всей библиотеки. ' +
    'Проверка Chart.getChart(canvas) предотвращает создание дублирующего экземпляра при повторном рендере. ' +
    'Функция очистки useEffect уничтожает Chart при размонтировании компонента. ' +
    'centerPlugin — кастомный плагин Chart.js, рисующий итоговую сумму в центре пончика через Canvas 2D API. ' +
    'Зависимость theme в useEffect перерисовывает диаграмму при переключении темы оформления.'
  ));
  blocks.push(para(
    'На рисунке 3.8 представлена страница аналитики: ' +
    'круговая диаграмма расходов по категориям и линейный график динамики доходов/расходов.'
  ));
  blocks.push(...image('08_analytics.png', 580, 380, 'Рисунок 3.8 — Страница аналитики (диаграммы Chart.js)'));
  insertedImages.push('08_analytics.png');

  // 3.9
  blocks.push(sectionHeading('3.9 Цели накопления и настройки'));
  blocks.push(para(
    'На рисунке 3.9 представлена страница целей накопления: ' +
    'карточки с прогресс-барами, суммами и сроками. ' +
    'Прогресс рассчитывается функцией calculateGoalProgress на клиенте.'
  ));
  blocks.push(...image('09_goals.png', 580, 360, 'Рисунок 3.9 — Цели накопления'));
  insertedImages.push('09_goals.png');

  blocks.push(para(
    'На рисунке 3.10 представлена страница настроек: ' +
    'профиль текущего пользователя, переключатель режима бюджета, выбор темы, ' +
    'информация о ключах localStorage.'
  ));
  blocks.push(...image('10_settings.png', 580, 360, 'Рисунок 3.10 — Настройки'));
  insertedImages.push('10_settings.png');

  blocks.push(para(
    'На рисунке 3.11 показан интерфейс в тёмной теме. ' +
    'Переключение выполняется установкой атрибута data-theme="dark" на document.documentElement, ' +
    'что активирует CSS Custom Properties тёмной палитры из global.css.'
  ));
  blocks.push(...image('11_dark_theme.png', 580, 360, 'Рисунок 3.11 — Тёмная тема оформления'));
  insertedImages.push('11_dark_theme.png');

  // 3.10 localStorage
  blocks.push(sectionHeading('3.10 Хранение пользовательских настроек в localStorage'));
  blocks.push(tableCaption('Таблица 3.1 — Ключи localStorage'));
  blocks.push(simpleTable(
    ['Ключ', 'Тип', 'Назначение'],
    [
      ['budget_app_userId',     'string',           'ID текущего пользователя'],
      ['budget_app_budgetMode', '\'personal\' | \'family\'', 'Режим бюджета'],
      ['budget_app_theme',      '\'light\' | \'dark\'',     'Тема оформления'],
      ['budget_app_currency',   'string',           'Код валюты (по умолчанию RUB)'],
      ['budget_app_lastFilters','JSON',              'Последние активные фильтры транзакций'],
    ],
    [3000, 2200, 4300]
  ));
  blocks.push(para(
    'Ключи localStorage синхронизируются с Redux store при каждом изменении соответствующего состояния. ' +
    'При следующем открытии приложения Redux инициализирует store значениями из localStorage. ' +
    'Это обеспечивает сохранение сессии и пользовательских предпочтений между перезагрузками страницы. ' +
    'На сервер настройки не передаются.'
  ));

  // 3.11 Мобильный
  blocks.push(sectionHeading('3.11 Адаптивная вёрстка'));
  blocks.push(para(
    'На рисунках 3.12–3.13 показан интерфейс на мобильном устройстве (ширина 375 px). ' +
    'Sidebar скрыт, навигация перемещена в нижнюю панель BottomNav. ' +
    'Карточки занимают полную ширину экрана.'
  ));
  blocks.push(...image('15_mobile_dashboard_375.png', 280, 500, 'Рисунок 3.12 — Дашборд (мобильная версия, 375 px)'));
  insertedImages.push('15_mobile_dashboard_375.png');
  blocks.push(...image('18_mobile_bottom_nav_375.png', 280, 500, 'Рисунок 3.13 — Нижняя навигация BottomNav (375 px)'));
  insertedImages.push('18_mobile_bottom_nav_375.png');

  // 3.12
  blocks.push(sectionHeading('3.12 Обработка ошибок и ограничения'));
  blocks.push(para(
    'Демонстрационная авторизация не предназначена для production-среды. ' +
    'Пользователь выбирает профиль из предустановленного списка; ' +
    'пароли не используются и не хранятся. ' +
    'Это учебный паттерн для демонстрации маршрутизации и работы со state.'
  ));
  blocks.push(para(
    'Ошибки сетевого взаимодействия с json-server перехватываются в apiClient ' +
    'и отображаются пользователю через компонент ErrorBanner. ' +
    'Если json-server не запущен, все загрузочные запросы завершатся ошибкой ' +
    '«Сервер недоступен. Проверьте, запущен ли json-server.»'
  ));
  blocks.push(para('Приложение явно не реализует:'));
  listItem('реальный бэкенд и базу данных;'),
  listItem('JWT-аутентификацию и серверные сессии;'),
  listItem('интеграцию с банками или платёжными системами;'),
  listItem('шифрование данных;'),
  listItem('AI/ML-алгоритмы — «Подсказки бюджета» основаны на детерминированных числовых правилах.'),
  [listItem('реальный бэкенд и базу данных;'),
   listItem('JWT-аутентификацию и серверные сессии;'),
   listItem('интеграцию с банками или платёжными системами;'),
   listItem('AI/ML-алгоритмы — «Подсказки бюджета» основаны на детерминированных числовых правилах.')
  ].forEach(b => blocks.push(b));

  // 3.13 Тесты
  blocks.push(sectionHeading('3.13 Тестирование'));
  blocks.push(para(
    'Тестирование выполнено с помощью Vitest и React Testing Library. ' +
    'Всего написано 84 теста в трёх файлах.'
  ));
  blocks.push(tableCaption('Таблица 3.2 — Результаты тестирования'));
  blocks.push(simpleTable(
    ['Файл', 'Количество тестов', 'Охват'],
    [
      ['src/tests/calculations.test.ts', '59', 'Все функции calculations.ts: balance, filter, aggregate, limits, goals, hints'],
      ['src/tests/schemas.test.ts',      '16', 'Zod-схемы: граничные случаи, отрицательные числа, кросс-поле'],
      ['src/tests/components.test.tsx',  '9',  'LoginPage, TransactionsPage — React Testing Library'],
      ['Итого',                          '84', '84/84 passed'],
    ],
    [4000, 1600, 3900]
  ));
  blocks.push(listingCaption('Листинг 3.10 — Фрагмент unit-тестов (src/tests/calculations.test.ts)'));
  [
    'describe(\'calculateBalance\', () => {',
    '  it(\'считает правильный баланс\', () => {',
    '    expect(calculateBalance(mockTransactions))',
    '      .toBe(80000 - 15000 - 5000 + 50000 - 3000);',
    '  });',
    '  it(\'возвращает 0 для пустого массива\', () => {',
    '    expect(calculateBalance([])).toBe(0);',
    '  });',
    '  it(\'корректно работает только с расходами\', () => {',
    '    const only = mockTransactions.filter(t => t.type === \'expense\');',
    '    expect(calculateBalance(only)).toBe(-(15000 + 5000 + 3000));',
    '  });',
    '});',
  ].forEach(l => blocks.push(codeLine(l)));
  blocks.push(para(
    'Листинг 3.10: тесты используют набор фикстур mockTransactions — массив из 5 транзакций. ' +
    'Каждый тест проверяет отдельный граничный случай: ' +
    'корректный подсчёт смешанного набора, пустой массив, массив только из расходов. ' +
    'Vitest выполняет все 84 теста менее чем за 2 секунды.'
  ));
  blocks.push(para(
    'Дополнительно выполнена проверка: TypeScript-компилятор (tsc --noEmit) — 0 ошибок; ' +
    'ESLint (npm run lint) — 0 ошибок, 0 предупреждений; ' +
    'npm audit --omit=dev — 0 уязвимостей в production-зависимостях.'
  ));

  return blocks;
}

function conclusionSection() {
  return [
    pageBreak(),
    paraFlat('ЗАКЛЮЧЕНИЕ', { align: AlignmentType.CENTER, bold: true }),
    emptyLine(),
    para(
      'В ходе выполнения курсовой работы решены все поставленные задачи.'
    ),
    numberedItem('1', 'Проведён анализ предметной области личных и семейных финансов. ' +
      'Рассмотрены типичные процессы ведения бюджета, целевая аудитория, категории доходов и расходов.'),
    numberedItem('2', 'Проанализированы существующие решения (Дзен-мани, CoinKeeper, Google Таблицы). ' +
      'Выявлены ключевые ограничения: платный доступ, хранение данных на серверах третьих сторон, ' +
      'отсутствие семейного режима, слабая мобильная адаптивность.'),
    numberedItem('3', 'Определены функциональные (12 требований) и нефункциональные (7 требований) ' +
      'требования к разрабатываемому приложению.'),
    numberedItem('4', 'Спроектирована архитектура SPA с использованием React Router v6, ' +
      'разработана схема маршрутов с защищёнными и публичными переходами.'),
    numberedItem('5', 'Описаны прототипы экранов и пользовательские сценарии; ' +
      'структура интерфейса согласована с требованиями адаптивной вёрстки.'),
    numberedItem('6', 'Реализованы CRUD-операции для транзакций и категорий через mock REST API (json-server). ' +
      'HTTP-клиент apiClient обеспечивает типобезопасное взаимодействие с унифицированной обработкой ошибок.'),
    numberedItem('7', 'Реализована фильтрация транзакций по типу операции, категории, диапазону дат и поисковому запросу. ' +
      'Мемоизированные Redux-селекторы исключают лишние пересчёты.'),
    numberedItem('8', 'Реализован расчёт текущего баланса, суммарных доходов/расходов за период ' +
      'и дневного лимита трат до конца месяца. Все вычисления выполняются на клиенте.'),
    numberedItem('9', 'Реализована диаграмма расходов по категориям (Doughnut) и линейный график ' +
      'динамики доходов/расходов за 6 месяцев с использованием нативного Chart.js API.'),
    numberedItem('10', 'Реализована валидация форм с помощью Zod-схем и React Hook Form. ' +
      'Все сообщения об ошибках на русском языке.'),
    numberedItem('11', 'Написано 84 unit-теста (Vitest + React Testing Library). ' +
      'Все тесты проходят; TypeScript-компилятор и ESLint не выявляют ошибок.'),
    numberedItem('12', 'Подготовлена инструкция по запуску (npm start), тестированию (npm run test:run) ' +
      'и сборке (npm run build) в файле README.md.'),
    emptyLine(),
    para(
      'Разработанное веб-приложение «Казна: семейный бюджет» реализовано по архитектуре толстого клиента: ' +
      'вся бизнес-логика выполняется на стороне браузера, ' +
      'json-server используется только как хранилище данных. ' +
      'Пользовательские настройки сохраняются в localStorage без передачи на сервер.'
    ),
    para(
      'Приложение соответствует всем требованиям задания: ' +
      'реализован полный стек утверждённых технологий, ' +
      'функциональность охватывает все обязательные пункты, ' +
      'код соответствует TypeScript strict mode, ' +
      'интерфейс адаптирован для мобильных устройств.'
    ),
    para(
      'Возможные направления дальнейшего развития приложения: ' +
      'добавление полноценной аутентификации с JWT; ' +
      'замена json-server реальным бэкендом; ' +
      'импорт транзакций из банковских выписок; ' +
      'push-уведомления о превышении лимитов; ' +
      'экспорт данных в CSV или PDF.'
    ),
  ];
}

function sourcesSection() {
  return [
    pageBreak(),
    paraFlat('СПИСОК ИСПОЛЬЗОВАННЫХ ИСТОЧНИКОВ', { align: AlignmentType.CENTER, bold: true }),
    emptyLine(),
    ...[
      '1. Банк России. Исследование финансовой грамотности населения 2023. — URL: https://www.cbr.ru/finlit/ (дата обращения: 15.05.2026).',
      '2. React. Официальная документация. — URL: https://react.dev (дата обращения: 10.05.2026).',
      '3. React Router. Официальная документация v6. — URL: https://reactrouter.com/en/main (дата обращения: 10.05.2026).',
      '4. Redux Toolkit. Официальная документация. — URL: https://redux-toolkit.js.org (дата обращения: 10.05.2026).',
      '5. React Hook Form. Официальная документация. — URL: https://react-hook-form.com (дата обращения: 10.05.2026).',
      '6. Zod. Официальная документация. — URL: https://zod.dev (дата обращения: 10.05.2026).',
      '7. Chart.js. Официальная документация. — URL: https://www.chartjs.org/docs/latest/ (дата обращения: 10.05.2026).',
      '8. json-server. Репозиторий GitHub. — URL: https://github.com/typicode/json-server (дата обращения: 10.05.2026).',
      '9. Vite. Официальная документация. — URL: https://vitejs.dev (дата обращения: 10.05.2026).',
      '10. TypeScript. Официальная документация. — URL: https://www.typescriptlang.org/docs/ (дата обращения: 10.05.2026).',
      '11. MDN Web Docs. Web Storage API. — URL: https://developer.mozilla.org/en-US/docs/Web/API/Web_Storage_API (дата обращения: 10.05.2026).',
      '12. MDN Web Docs. Fetch API. — URL: https://developer.mozilla.org/en-US/docs/Web/API/Fetch_API (дата обращения: 10.05.2026).',
      '13. Vitest. Официальная документация. — URL: https://vitest.dev (дата обращения: 10.05.2026).',
      '14. ГОСТ 7.32—2017. Система стандартов по информации, библиотечному и издательскому делу. Отчёт о научно-исследовательской работе. Структура и правила оформления. — М.: Стандартинформ, 2017.',
      '15. Флэнаган Д. JavaScript: подробное руководство. — 7-е изд. — СПб.: O\'Reilly, 2021. — 704 с.',
    ].map((s, i) => new Paragraph({
      children: [run(s)],
      spacing: { line: LINE_15, before: 0, after: 0 },
      alignment: AlignmentType.JUSTIFIED,
      indent: { hanging: convertMillimetersToTwip(12.5), left: convertMillimetersToTwip(12.5) },
    })),
  ];
}

function contentsSection() {
  const items = [
    ['РЕФЕРАТ', ''],
    ['ПЕРЕЧЕНЬ СОКРАЩЕНИЙ И ОБОЗНАЧЕНИЙ', ''],
    ['ТЕРМИНЫ И ОПРЕДЕЛЕНИЯ', ''],
    ['ВВЕДЕНИЕ', ''],
    ['ГЛАВА 1. АНАЛИЗ ПРЕДМЕТНОЙ ОБЛАСТИ', ''],
    ['    1.1 Предметная область личного и семейного бюджетирования', ''],
    ['    1.2 Процесс учёта бюджета пользователем', ''],
    ['    1.3 Анализ существующих решений', ''],
    ['    1.4 Проблемы существующих решений', ''],
    ['    1.5 Требования к приложению', ''],
    ['ГЛАВА 2. ПРОЕКТИРОВАНИЕ ВЕБ-ПРИЛОЖЕНИЯ', ''],
    ['    2.1 Общая архитектура SPA', ''],
    ['    2.2 Клиент-серверное взаимодействие. Толстый клиент', ''],
    ['    2.3 Модель данных', ''],
    ['    2.4 Проектирование REST API', ''],
    ['    2.5 Маршрутизация приложения', ''],
    ['    2.6 Управление состоянием (Redux Toolkit)', ''],
    ['    2.7 Проектирование форм и валидации', ''],
    ['    2.8 Структура интерфейса и прототипы экранов', ''],
    ['    2.9 Адаптивная вёрстка', ''],
    ['    2.10 Пользовательские сценарии', ''],
    ['ГЛАВА 3. РЕАЛИЗАЦИЯ И ТЕСТИРОВАНИЕ', ''],
    ['    3.1 Среда разработки и запуск проекта', ''],
    ['    3.2 Структура проекта', ''],
    ['    3.3 Реализация маршрутизации', ''],
    ['    3.4 Реализация REST API и CRUD-операций', ''],
    ['    3.5 Расчёты на стороне клиента (толстый клиент)', ''],
    ['    3.6 Формы и валидация', ''],
    ['    3.7 Реализация транзакций и категорий', ''],
    ['    3.8 Аналитика и диаграммы', ''],
    ['    3.9 Цели накопления и настройки', ''],
    ['    3.10 Хранение пользовательских настроек в localStorage', ''],
    ['    3.11 Адаптивная вёрстка', ''],
    ['    3.12 Обработка ошибок и ограничения', ''],
    ['    3.13 Тестирование', ''],
    ['ЗАКЛЮЧЕНИЕ', ''],
    ['СПИСОК ИСПОЛЬЗОВАННЫХ ИСТОЧНИКОВ', ''],
  ];
  return [
    pageBreak(),
    paraFlat('СОДЕРЖАНИЕ', { align: AlignmentType.CENTER, bold: true }),
    emptyLine(),
    ...items.map(([title]) => new Paragraph({
      children: [run(title, { size: 26 })],
      spacing: { line: LINE_SINGLE, before: 0, after: convertMillimetersToTwip(1) },
      alignment: AlignmentType.LEFT,
      indent: {},
    })),
  ];
}

// ─── СБОРКА ДОКУМЕНТА ────────────────────────────────────────────────────────

async function main() {
  if (!fs.existsSync(OUT_DIR)) fs.mkdirSync(OUT_DIR, { recursive: true });

  const insertedImages = [];

  const children = [
    ...titlePage(),
    ...referatSection(),
    ...contentsSection(),
    ...abbreviationsSection(),
    ...termsSection(),
    ...introSection(),
    ...chapter1(),
    ...chapter2(),
    ...chapter3(insertedImages),
    ...conclusionSection(),
    ...sourcesSection(),
  ];

  const doc = new Document({
    sections: [
      {
        properties: {
          page: {
            size: {
              width:  convertMillimetersToTwip(210),
              height: convertMillimetersToTwip(297),
            },
            margin: {
              left:   convertMillimetersToTwip(30),
              right:  convertMillimetersToTwip(15),
              top:    convertMillimetersToTwip(20),
              bottom: convertMillimetersToTwip(20),
            },
          },
        },
        footers: {
          default: new Footer({
            children: [
              new Paragraph({
                children: [PageNumber.CURRENT],
                alignment: AlignmentType.CENTER,
                indent: {},
              }),
            ],
          }),
        },
        children,
      },
    ],
  });

  const buf = await Packer.toBuffer(doc);
  fs.writeFileSync(OUT_FILE, buf);
  console.log(`✅ DOCX создан: ${OUT_FILE}`);
  console.log(`   Размер: ${(buf.length / 1024).toFixed(0)} кБ`);
  console.log(`   Скриншотов вставлено: ${insertedImages.length}`);

  // Проверочный файл
  const missingShots = ['12_localStorage_MANUAL.txt', '13_tests_terminal_MANUAL.txt'];
  const check = `# КР_Меликджанян_СА — Проверочный файл

**Дата генерации:** ${new Date().toLocaleDateString('ru-RU')}
**DOCX:** КР_Меликджанян_СА_семейный_бюджет.docx

---

## Что включено в документ

### Структура разделов
- [x] Титульный лист
- [x] Реферат
- [x] Содержание
- [x] Перечень сокращений и обозначений (15 сокращений)
- [x] Термины и определения (11 терминов)
- [x] Введение (актуальность, цель, 12 задач, практическая значимость, структура)
- [x] Глава 1 — Анализ предметной области (5 подразделов)
- [x] Глава 2 — Проектирование (10 подразделов)
- [x] Глава 3 — Реализация и тестирование (13 подразделов)
- [x] Заключение (зеркало 12 задач введения)
- [x] Список использованных источников (15 источников)

### Таблицы
- [x] Таблица 1 — Перечень сокращений
- [x] Таблица 1.1 — Сравнение существующих решений (8 критериев × 4 решения)
- [x] Таблица 1.2 — Функциональные требования (12 требований)
- [x] Таблица 1.3 — Нефункциональные требования (7 требований)
- [x] Таблица 2.1 — Основные сущности приложения
- [x] Таблица 2.2 — Эндпоинты REST API (13 эндпоинтов)
- [x] Таблица 2.3 — Маршруты React Router (9 маршрутов)
- [x] Таблица 2.4 — Брейкпоинты адаптивной вёрстки
- [x] Таблица 2.5 — Пользовательские сценарии
- [x] Таблица 3.1 — Ключи localStorage
- [x] Таблица 3.2 — Результаты тестирования

### Листинги
- [x] Листинг 3.1 — Команды запуска и сборки
- [x] Листинг 3.2 — Конфигурация маршрутов (router/index.tsx)
- [x] Листинг 3.3 — HTTP-клиент apiClient (api/client.ts)
- [x] Листинг 3.4 — Redux Thunk createTransaction
- [x] Листинг 3.5 — calculateBalance + calculatePeriodTotals
- [x] Листинг 3.6 — calculateDailyLimit
- [x] Листинг 3.7 — selectScopedTransactions + selectFilteredTransactions
- [x] Листинг 3.8 — transactionSchema (Zod)
- [x] Листинг 3.9 — ExpenseChart (Chart.js Doughnut)
- [x] Листинг 3.10 — calculateBalance тесты (Vitest)

### Скриншоты вставлены
${insertedImages.map(f => `- [x] ${f}`).join('\n')}

### Скриншоты отсутствуют (требуют ручного создания)
${missingShots.map(f => `- [ ] ${f} — нет PNG-файла, создать вручную`).join('\n')}

---

## Чек-лист требований задания

### Обязательная функциональность
- [x] Список транзакций (доходы/расходы) — описан в 3.7, скриншот 3.4
- [x] Форма добавления/редактирования транзакции (RHF + Zod) — листинг 3.8, скриншот 3.5
- [x] Управление категориями (CRUD) — описан в 3.7, скриншот 3.7
- [x] Фильтрация по дате и типу — листинг 3.7, скриншот 3.4
- [x] Расчёт баланса и итогов — листинги 3.5, 3.6
- [x] Настройки через localStorage — раздел 3.10, таблица 3.1
- [x] Диаграмма расходов (Chart.js) — листинг 3.9, скриншот 3.8
- [x] График динамики (Chart.js) — описан в 3.8, скриншот 3.8
- [x] REST API через json-server — таблица 2.2, листинг 3.3
- [x] Unit-тесты — листинг 3.10, таблица 3.2
- [x] README с инструкцией — упомянут в 3.1 и 3.13

### Технологический стек
- [x] HTML5, CSS3 — упомянуты в 2.1, применены в проекте
- [x] TypeScript strict — упомянут в 2.1, 3.1
- [x] React — весь проект
- [x] React Router — 2.5, 3.3
- [x] Redux Toolkit — 2.6, 3.5
- [x] React Hook Form — 2.7, 3.6
- [x] Zod — 2.7, 3.6, листинг 3.8
- [x] json-server — 2.4, 3.4
- [x] localStorage — 3.10
- [x] Chart.js — 3.8, листинг 3.9
- [x] Адаптивная вёрстка — 2.9, 3.11

### Требования Беляева
- [x] Введение написано «до разработки» (форма будущего времени)
- [x] Заключение зеркалит 12 задач введения
- [x] Глава 1 не содержит кода реализации
- [x] Глава 2 описывает архитектуру без кода
- [x] Глава 3 содержит листинги с построчными пояснениями
- [x] Толстый клиент упомянут явно (2.2, 3.5, заключение)
- [x] localStorage упомянут явно (2.2, 3.10, таблица 3.1)
- [x] Анализ 3 конкурентов с таблицей (1.3, таблица 1.1)
- [x] Функциональные и нефункциональные требования списком (таблицы 1.2, 1.3)
- [x] Нет фраз «особое внимание», «исходя из вышеперечисленного» и т.п.
- [x] Нет дублирующихся скриншотов

### Честность
- [x] Нет утверждений о реальном AI
- [x] Нет утверждений о банковской интеграции
- [x] Нет утверждений о production-аутентификации
- [x] Демо-авторизация описана как демонстрационная

---

## Требуют ручных действий

1. **Вставить скриншот localStorage DevTools:**
   - Запустить npm start
   - F12 → Application → Local Storage → сделать скриншот
   - Вставить в раздел 3.10 вместо описания таблицы 3.1 (или рядом)

2. **Вставить скриншот вывода тестов:**
   - npm run test:run
   - Сделать скриншот терминала с «84 passed»
   - Вставить в раздел 3.13

3. **Проверить нумерацию страниц** после открытия в Word.

4. **Сгенерировать автооглавление** в Word (если нужно):
   Ссылки → Оглавление → Автособираемое оглавление.

5. **Переименовать файл** перед сдачей:
   КР_Меликджанян_СА_семейный_бюджет.docx → МеликджанянСА_ИКБО-15-24.docx

---

## Статус

**DOCX готов к финальной проверке преподавателем.**
`;

  fs.writeFileSync(CHECK_FILE, check, 'utf8');
  console.log(`✅ Проверочный файл: ${CHECK_FILE}`);
}

main().catch(console.error);
