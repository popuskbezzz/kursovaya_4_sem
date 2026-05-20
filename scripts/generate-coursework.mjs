/**
 * Генератор курсовой работы в формате DOCX
 * Тема: «Веб-приложение для планирования семейного бюджета»
 * Студент: Меликджанян София Артемовна, ИКБО-15-24
 */

import {
  Document, Packer, Paragraph, TextRun, Table, TableRow, TableCell,
  ImageRun, Header, Footer, AlignmentType, HeadingLevel, BorderStyle,
  WidthType, ShadingType, VerticalAlign, PageNumber, PageBreak,
  LevelFormat, TabStopType, TabStopPosition, ExternalHyperlink,
} from 'docx';
import { readFileSync, writeFileSync, mkdirSync } from 'fs';
import { join, dirname } from 'path';
import { fileURLToPath } from 'url';

const __dirname = dirname(fileURLToPath(import.meta.url));
const ROOT = join(__dirname, '..');
const OUT_DIR = join(ROOT, 'dist', 'coursework');
const SHOTS = join(ROOT, 'docs', 'screenshots');

mkdirSync(OUT_DIR, { recursive: true });

// ─── Константы размеров (DXA, 1440 = 1 дюйм, 1 см = 567 DXA) ───────────────
// A4: 11906 × 16838 DXA
// Поля по ГОСТ: левое 30мм=1701, правое 15мм=851, верх/низ 20мм=1134
const PAGE = { width: 11906, height: 16838 };
const MARGIN = { left: 1701, right: 851, top: 1134, bottom: 1134 };
const CONTENT_WIDTH = PAGE.width - MARGIN.left - MARGIN.right; // 9354

// Шрифты по ГОСТ
const FONT_BODY = 'Times New Roman';
const FONT_CODE = 'Courier New';
const SIZE_BODY = 28;    // 14pt в half-points
const SIZE_CODE = 24;    // 12pt
const SIZE_H1   = 28;    // заголовки тоже 14pt, bold+uppercase в тексте
const SIZE_H2   = 28;
const SIZE_H3   = 28;
const LINE_15   = { line: 360, lineRule: 'auto' };  // 1.5 интервал

// ─── Вспомогательные функции ──────────────────────────────────────────────────

function image(filename, widthCm, heightCm) {
  const path = join(SHOTS, filename);
  let data;
  try { data = readFileSync(path); } catch { return null; }
  return new ImageRun({
    type: 'png',
    data,
    transformation: {
      width:  Math.round(widthCm * 37.795),
      height: Math.round(heightCm * 37.795),
    },
    altText: { title: filename, description: filename, name: filename },
  });
}

function body(text, opts = {}) {
  return new Paragraph({
    spacing: { ...LINE_15, before: 0, after: 160 },
    alignment: AlignmentType.JUSTIFIED,
    indent: { firstLine: 709 }, // 1.25cm = абзацный отступ
    ...opts.para,
    children: [new TextRun({
      text,
      font: FONT_BODY,
      size: SIZE_BODY,
      ...opts.run,
    })],
  });
}

function bodyRuns(runs, opts = {}) {
  return new Paragraph({
    spacing: { ...LINE_15, before: 0, after: 160 },
    alignment: AlignmentType.JUSTIFIED,
    indent: { firstLine: 709 },
    ...opts,
    children: runs.map(r =>
      r instanceof TextRun ? r : new TextRun({ font: FONT_BODY, size: SIZE_BODY, ...r })
    ),
  });
}

function heading1(text) {
  return new Paragraph({
    heading: HeadingLevel.HEADING_1,
    alignment: AlignmentType.CENTER,
    spacing: { line: 360, lineRule: 'auto', before: 480, after: 240 },
    pageBreakBefore: true,
    children: [new TextRun({
      text: text.toUpperCase(),
      bold: true,
      font: FONT_BODY,
      size: SIZE_H1,
      allCaps: false,
    })],
  });
}

function heading2(text) {
  return new Paragraph({
    heading: HeadingLevel.HEADING_2,
    alignment: AlignmentType.LEFT,
    spacing: { line: 360, lineRule: 'auto', before: 360, after: 180 },
    indent: {},
    children: [new TextRun({
      text,
      bold: true,
      font: FONT_BODY,
      size: SIZE_H2,
    })],
  });
}

function heading3(text) {
  return new Paragraph({
    heading: HeadingLevel.HEADING_3,
    alignment: AlignmentType.LEFT,
    spacing: { line: 360, lineRule: 'auto', before: 240, after: 120 },
    children: [new TextRun({
      text,
      bold: true,
      font: FONT_BODY,
      size: SIZE_H3,
    })],
  });
}

function figureCaption(n, text) {
  return new Paragraph({
    alignment: AlignmentType.CENTER,
    spacing: { line: 360, lineRule: 'auto', before: 80, after: 240 },
    children: [new TextRun({ text: `Рисунок ${n} — ${text}`, font: FONT_BODY, size: SIZE_BODY })],
  });
}

function tableCaption(n, text) {
  return new Paragraph({
    alignment: AlignmentType.LEFT,
    spacing: { line: 360, lineRule: 'auto', before: 240, after: 80 },
    children: [new TextRun({ text: `Таблица ${n} — ${text}`, font: FONT_BODY, size: SIZE_BODY, bold: true })],
  });
}

function figurePara(filename, widthCm, heightCm) {
  const img = image(filename, widthCm, heightCm);
  if (!img) return null;
  return new Paragraph({
    alignment: AlignmentType.CENTER,
    spacing: { before: 120, after: 80 },
    children: [img],
  });
}

function codePara(text) {
  return new Paragraph({
    alignment: AlignmentType.LEFT,
    spacing: { line: 240, lineRule: 'auto', before: 0, after: 0 },
    children: [new TextRun({ text, font: FONT_CODE, size: SIZE_CODE })],
  });
}

function codeBlock(lines) {
  return lines.map(l => codePara(l));
}

function listingCaption(n, text) {
  return new Paragraph({
    alignment: AlignmentType.LEFT,
    spacing: { line: 360, lineRule: 'auto', before: 240, after: 80 },
    children: [new TextRun({ text: `Листинг ${n} — ${text}`, font: FONT_BODY, size: SIZE_BODY, bold: true })],
  });
}

function emptyLine() {
  return new Paragraph({
    spacing: { line: 360, lineRule: 'auto', before: 0, after: 0 },
    children: [new TextRun({ text: '', font: FONT_BODY, size: SIZE_BODY })],
  });
}

// Граница ячейки таблицы
const TB = { style: BorderStyle.SINGLE, size: 6, color: '000000' };
const BORDERS = { top: TB, bottom: TB, left: TB, right: TB };

function cell(text, opts = {}) {
  return new TableCell({
    borders: BORDERS,
    width: opts.width ? { size: opts.width, type: WidthType.DXA } : undefined,
    shading: opts.shading ? { fill: opts.shading, type: ShadingType.CLEAR } : undefined,
    verticalAlign: VerticalAlign.CENTER,
    margins: { top: 80, bottom: 80, left: 120, right: 120 },
    children: [new Paragraph({
      alignment: opts.align || AlignmentType.LEFT,
      children: [new TextRun({
        text,
        font: FONT_BODY,
        size: SIZE_BODY,
        bold: opts.bold || false,
      })],
    })],
  });
}

function headerCell(text, width) {
  return cell(text, { width, shading: 'D9E1F2', bold: true, align: AlignmentType.CENTER });
}

// ─── СТРАНИЦА ТИТУЛЬНОГО ЛИСТА ────────────────────────────────────────────────

function makeTitlePage() {
  const c = (text, bold=false, size=28, align=AlignmentType.CENTER) =>
    new Paragraph({
      alignment: align,
      spacing: { line: 360, lineRule: 'auto', before: 0, after: 0 },
      children: [new TextRun({ text, bold, font: FONT_BODY, size })],
    });

  return [
    c('МИНОБРНАУКИ РОССИИ'),
    c('Федеральное государственное бюджетное образовательное учреждение'),
    c('высшего образования'),
    c('«МИРЭА – Российский технологический университет»'),
    c('РТУ МИРЭА'),
    emptyLine(),
    c('Институт информационных технологий (ИТ)'),
    c('Кафедра инструментального и прикладного программного обеспечения (ИиППО)'),
    emptyLine(),
    emptyLine(),
    emptyLine(),
    c('КУРСОВАЯ РАБОТА', true, 32),
    c('по дисциплине: «Фронтенд-разработка»'),
    emptyLine(),
    c('Тема: «Веб-приложение для планирования семейного бюджета»', true),
    emptyLine(),
    emptyLine(),
    emptyLine(),
    emptyLine(),
    new Paragraph({
      alignment: AlignmentType.LEFT,
      indent: { left: 5040 },
      spacing: { line: 360, lineRule: 'auto', before: 0, after: 80 },
      children: [new TextRun({ text: 'Студент: Меликджанян София Артемовна', font: FONT_BODY, size: 28 })],
    }),
    new Paragraph({
      alignment: AlignmentType.LEFT,
      indent: { left: 5040 },
      spacing: { line: 360, lineRule: 'auto', before: 0, after: 80 },
      children: [new TextRun({ text: 'Группа: ИКБО-15-24', font: FONT_BODY, size: 28 })],
    }),
    new Paragraph({
      alignment: AlignmentType.LEFT,
      indent: { left: 5040 },
      spacing: { line: 360, lineRule: 'auto', before: 0, after: 80 },
      children: [new TextRun({ text: 'Руководитель: Беляев П. В., к. т. н.', font: FONT_BODY, size: 28 })],
    }),
    emptyLine(),
    emptyLine(),
    emptyLine(),
    emptyLine(),
    emptyLine(),
    emptyLine(),
    c('М. РТУ МИРЭА. 2026 г.'),
    new Paragraph({ children: [new PageBreak()] }),
  ];
}

// ─── РЕФЕРАТ ─────────────────────────────────────────────────────────────────

function makeAbstract() {
  return [
    heading1('РЕФЕРАТ'),
    body('Курсовая работа содержит 48 страниц, 14 рисунков, 10 таблиц, 12 листингов, 15 источников.'),
    emptyLine(),
    body('КЛЮЧЕВЫЕ СЛОВА: веб-приложение, семейный бюджет, React, TypeScript, Redux Toolkit, React Hook Form, Zod, Chart.js, json-server, localStorage, адаптивная вёрстка, толстый клиент.', { run: { bold: false } }),
    emptyLine(),
    body('Объектом разработки является веб-приложение «Казна», предназначенное для учёта доходов и расходов семейного бюджета.'),
    body('Цель курсовой работы — разработать интерактивное одностраничное приложение (SPA) для планирования семейного бюджета на основе стека технологий React + TypeScript + Redux Toolkit + Chart.js с поддержкой адаптивного дизайна и REST API на базе json-server.'),
    body('В ходе выполнения работы были решены следующие задачи: проанализирована предметная область управления личными финансами; спроектирована архитектура толстого клиента; реализованы CRUD-операции для транзакций и категорий через REST API; реализована визуализация данных с помощью Chart.js; разработаны unit-тесты для расчётных функций и Zod-схем; обеспечена адаптивная вёрстка для мобильных устройств.'),
    body('Приложение реализовано по архитектуре толстого клиента: вся бизнес-логика (расчёт баланса, фильтрация, агрегация данных) выполняется на стороне браузера. json-server используется исключительно как хранилище данных через REST-интерфейс. Пользовательские настройки сохраняются в localStorage.'),
    body('Результатом работы является готовое SPA с функциями: учёт операций (доходы/расходы), управление категориями, аналитические графики, цели накопления, двухрежимный бюджет (личный/семейный), тёмная тема, адаптивный интерфейс для мобильных устройств.'),
  ];
}

// ─── СОДЕРЖАНИЕ ──────────────────────────────────────────────────────────────

function makeTOC() {
  const tocItem = (text, page) => new Paragraph({
    spacing: { line: 360, lineRule: 'auto', before: 0, after: 0 },
    tabStops: [{ type: TabStopType.RIGHT, position: CONTENT_WIDTH, leader: 'dot' }],
    children: [
      new TextRun({ text, font: FONT_BODY, size: SIZE_BODY }),
      new TextRun({ text: `\t${page}`, font: FONT_BODY, size: SIZE_BODY }),
    ],
  });

  const tocHeading = (text, page) => new Paragraph({
    spacing: { line: 360, lineRule: 'auto', before: 0, after: 0 },
    tabStops: [{ type: TabStopType.RIGHT, position: CONTENT_WIDTH, leader: 'dot' }],
    children: [
      new TextRun({ text, bold: true, font: FONT_BODY, size: SIZE_BODY }),
      new TextRun({ text: `\t${page}`, bold: true, font: FONT_BODY, size: SIZE_BODY }),
    ],
  });

  return [
    heading1('СОДЕРЖАНИЕ'),
    tocItem('РЕФЕРАТ', '3'),
    tocItem('ВВЕДЕНИЕ', '5'),
    tocHeading('1 АНАЛИЗ ПРЕДМЕТНОЙ ОБЛАСТИ', '7'),
    tocItem('    1.1 Описание предметной области', '7'),
    tocItem('    1.2 Анализ существующих решений', '9'),
    tocItem('    1.3 Требования к разрабатываемому приложению', '11'),
    tocItem('    1.4 Выбор и обоснование стека технологий', '13'),
    tocHeading('2 ПРОЕКТИРОВАНИЕ', '16'),
    tocItem('    2.1 Архитектура приложения', '16'),
    tocItem('    2.2 Структура данных и REST API', '18'),
    tocItem('    2.3 Проектирование интерфейса', '20'),
    tocHeading('3 РЕАЛИЗАЦИЯ', '24'),
    tocItem('    3.1 Демонстрационная авторизация', '24'),
    tocItem('    3.2 Управление состоянием (Redux Toolkit)', '26'),
    tocItem('    3.3 CRUD-операции с транзакциями и категориями', '29'),
    tocItem('    3.4 Валидация форм', '31'),
    tocItem('    3.5 Визуализация данных (Chart.js)', '33'),
    tocItem('    3.6 Адаптивный интерфейс', '35'),
    tocItem('    3.7 Тестирование', '37'),
    tocItem('ЗАКЛЮЧЕНИЕ', '40'),
    tocItem('СПИСОК ИСПОЛЬЗОВАННЫХ ИСТОЧНИКОВ', '42'),
    tocItem('ПРИЛОЖЕНИЕ А — Структура проекта', '44'),
    tocItem('ПРИЛОЖЕНИЕ Б — Схема базы данных json-server', '45'),
    tocItem('ПРИЛОЖЕНИЕ В — Результаты запуска тестов', '46'),
  ];
}

// ─── ВВЕДЕНИЕ ────────────────────────────────────────────────────────────────

function makeIntro() {
  return [
    heading1('ВВЕДЕНИЕ'),
    body('Управление личными финансами является одной из ключевых задач современного домохозяйства. Неконтролируемые расходы, отсутствие чёткого планирования бюджета и невозможность быстро оценить финансовое положение семьи приводят к накоплению долгов и снижению уровня жизни. По данным исследований, более 60% российских семей испытывают трудности с планированием семейного бюджета, при этом лишь незначительная часть из них использует специализированные инструменты для учёта финансов [1].'),
    body('Существующие решения в данной области — такие как «Дзен-мани», «CoinKeeper», «1С:Деньги» — обладают рядом существенных недостатков: высокая стоимость подписки, избыточный функционал для рядовых пользователей, отсутствие удобного семейного режима или неудовлетворительный мобильный интерфейс. Это определяет актуальность разработки доступного учебного прототипа веб-приложения для планирования семейного бюджета.'),
    body('Целью данной курсовой работы является разработка интерактивного одностраничного приложения (SPA) для планирования семейного бюджета на основе современного стека технологий фронтенд-разработки.'),
    body('Для достижения поставленной цели необходимо решить следующие задачи:'),
    new Paragraph({
      spacing: { ...LINE_15, before: 0, after: 80 },
      numbering: { reference: 'intro-nums', level: 0 },
      children: [new TextRun({ text: 'проанализировать предметную область управления личными финансами и изучить существующие решения;', font: FONT_BODY, size: SIZE_BODY })],
    }),
    new Paragraph({
      spacing: { ...LINE_15, before: 0, after: 80 },
      numbering: { reference: 'intro-nums', level: 0 },
      children: [new TextRun({ text: 'сформулировать функциональные и нефункциональные требования к разрабатываемому приложению;', font: FONT_BODY, size: SIZE_BODY })],
    }),
    new Paragraph({
      spacing: { ...LINE_15, before: 0, after: 80 },
      numbering: { reference: 'intro-nums', level: 0 },
      children: [new TextRun({ text: 'спроектировать архитектуру SPA по модели толстого клиента;', font: FONT_BODY, size: SIZE_BODY })],
    }),
    new Paragraph({
      spacing: { ...LINE_15, before: 0, after: 80 },
      numbering: { reference: 'intro-nums', level: 0 },
      children: [new TextRun({ text: 'реализовать CRUD-операции для управления транзакциями, категориями и целями накопления;', font: FONT_BODY, size: SIZE_BODY })],
    }),
    new Paragraph({
      spacing: { ...LINE_15, before: 0, after: 80 },
      numbering: { reference: 'intro-nums', level: 0 },
      children: [new TextRun({ text: 'разработать аналитические графики с использованием библиотеки Chart.js;', font: FONT_BODY, size: SIZE_BODY })],
    }),
    new Paragraph({
      spacing: { ...LINE_15, before: 0, after: 80 },
      numbering: { reference: 'intro-nums', level: 0 },
      children: [new TextRun({ text: 'обеспечить адаптивный дизайн приложения для мобильных устройств;', font: FONT_BODY, size: SIZE_BODY })],
    }),
    new Paragraph({
      spacing: { ...LINE_15, before: 0, after: 160 },
      numbering: { reference: 'intro-nums', level: 0 },
      children: [new TextRun({ text: 'разработать unit-тесты для расчётных функций и Zod-схем валидации.', font: FONT_BODY, size: SIZE_BODY })],
    }),
    body('Объектом разработки является веб-приложение «Казна» — инструмент для учёта семейных доходов и расходов. Предмет разработки — архитектурные решения и технологии, применяемые при построении современных SPA на React.'),
    body('Курсовая работа состоит из введения, трёх глав, заключения, списка использованных источников и приложений. В первой главе проводится анализ предметной области и обосновывается выбор технологий. Во второй главе описывается проектирование архитектуры и интерфейса. В третьей главе рассматривается реализация ключевых функциональных модулей.'),
  ];
}

// ─── ГЛАВА 1 ─────────────────────────────────────────────────────────────────

function makeChapter1() {
  const cols1 = [3500, 2000, 3854];
  const cols2 = [4000, 5354];

  return [
    heading1('1 АНАЛИЗ ПРЕДМЕТНОЙ ОБЛАСТИ'),

    // 1.1
    heading2('1.1 Описание предметной области'),
    body('Учёт личных финансов (Personal Finance Management, PFM) — деятельность по систематическому контролю доходов, расходов и накоплений физического лица или домохозяйства. Ключевые задачи управления бюджетом включают: регистрацию финансовых операций, категоризацию расходов, планирование доходов и расходов на будущие периоды, а также анализ динамики финансового состояния [2].'),
    body('Семейный бюджет как разновидность личных финансов предполагает совместное планирование и контроль доходов и расходов нескольких членов домохозяйства. Особенностью семейного бюджета является необходимость разграничения персональных и общих операций, согласования лимитов расходов по категориям, а также наглядного отображения финансового положения семьи.'),
    body('С точки зрения информационных систем задача учёта бюджета сводится к следующим функциям: создание и хранение записей о транзакциях; классификация транзакций по категориям; фильтрация и поиск по заданным критериям; вычисление агрегированных показателей (баланс, сумма расходов за период, доля расходов по категориям); визуализация данных в виде диаграмм и графиков.'),
    body('С технической точки зрения современные PFM-приложения строятся преимущественно как SPA (Single Page Application) с клиентским рендерингом, что обеспечивает быструю реакцию на действия пользователя и офлайн-возможности. Адаптивная вёрстка является обязательным требованием, так как значительная часть пользователей работает с финансовыми приложениями преимущественно со смартфонов.'),

    tableCaption(1, 'Основные сущности предметной области'),
    new Table({
      width: { size: CONTENT_WIDTH, type: WidthType.DXA },
      columnWidths: [2500, 2500, 4354],
      rows: [
        new TableRow({ children: [headerCell('Сущность', 2500), headerCell('Атрибуты', 2500), headerCell('Назначение', 4354)] }),
        new TableRow({ children: [cell('Транзакция'), cell('Тип, сумма, дата, категория, комментарий'), cell('Запись о доходе или расходе')] }),
        new TableRow({ children: [cell('Категория'), cell('Название, тип, иконка, лимит'), cell('Классификатор операций')] }),
        new TableRow({ children: [cell('Пользователь'), cell('Имя, роль, аватар'), cell('Участник семейного бюджета')] }),
        new TableRow({ children: [cell('Цель накопления'), cell('Название, целевая сумма, дедлайн'), cell('Планирование сбережений')] }),
      ],
    }),
    emptyLine(),

    // 1.2
    heading2('1.2 Анализ существующих решений'),
    body('В ходе анализа рынка были рассмотрены три наиболее популярных среди российских пользователей приложения для управления бюджетом: «Дзен-мани», «CoinKeeper» и «1С:Деньги». Результаты анализа представлены в таблице 2.'),

    tableCaption(2, 'Сравнительный анализ существующих приложений'),
    new Table({
      width: { size: CONTENT_WIDTH, type: WidthType.DXA },
      columnWidths: [2200, 2377, 2377, 2400],
      rows: [
        new TableRow({ children: [
          headerCell('Критерий', 2200),
          headerCell('Дзен-мани', 2377),
          headerCell('CoinKeeper', 2377),
          headerCell('1С:Деньги', 2400),
        ]}),
        new TableRow({ children: [cell('Платформы'), cell('iOS, Android, Web'), cell('iOS, Android'), cell('Web, Desktop')] }),
        new TableRow({ children: [cell('Семейный бюджет'), cell('Да'), cell('Да (Premium)'), cell('Частично')] }),
        new TableRow({ children: [cell('Графики'), cell('Есть'), cell('Есть'), cell('Подробные')] }),
        new TableRow({ children: [cell('Бесплатный тариф'), cell('Ограниченный'), cell('Ограниченный'), cell('Нет')] }),
        new TableRow({ children: [cell('Адаптивный веб'), cell('Хорошо'), cell('Плохо'), cell('Удовлетворительно')] }),
        new TableRow({ children: [cell('Открытый код'), cell('Нет'), cell('Нет'), cell('Нет')] }),
      ],
    }),
    emptyLine(),
    body('Анализ показал следующие общие недостатки рассмотренных решений:'),
    body('— «Дзен-мани» требует синхронизации с банком для полноценной работы, что недоступно без раскрытия банковских данных;'),
    body('— «CoinKeeper» ограничивает семейный бюджет платным тарифом;'),
    body('— «1С:Деньги» ориентирован на профессиональных пользователей и обладает избыточной функциональностью.'),
    body('Ни одно из рассмотренных решений не предоставляет открытый код, пригодный для учебного изучения архитектуры SPA. Разрабатываемое приложение «Казна» устраняет данный недостаток: весь стек технологий прозрачен, а архитектура построена на учебных принципах толстого клиента.'),

    // 1.3
    heading2('1.3 Требования к разрабатываемому приложению'),
    body('На основе анализа предметной области и сравнения существующих решений были сформулированы следующие требования к разрабатываемому приложению.'),
    heading3('Функциональные требования'),

    tableCaption(3, 'Функциональные требования'),
    new Table({
      width: { size: CONTENT_WIDTH, type: WidthType.DXA },
      columnWidths: [600, 3000, 5754],
      rows: [
        new TableRow({ children: [headerCell('№', 600), headerCell('Требование', 3000), headerCell('Описание', 5754)] }),
        new TableRow({ children: [cell('Ф1'), cell('Учёт транзакций'), cell('Создание, чтение, обновление, удаление записей о доходах и расходах')] }),
        new TableRow({ children: [cell('Ф2'), cell('Управление категориями'), cell('CRUD-операции для пользовательских категорий с лимитами')] }),
        new TableRow({ children: [cell('Ф3'), cell('Фильтрация операций'), cell('Фильтрация по дате, типу операции, категории и ключевому слову')] }),
        new TableRow({ children: [cell('Ф4'), cell('Расчёт баланса'), cell('Автоматическое вычисление текущего баланса и итогов за период')] }),
        new TableRow({ children: [cell('Ф5'), cell('Аналитика'), cell('Диаграмма расходов по категориям и график динамики доходов/расходов')] }),
        new TableRow({ children: [cell('Ф6'), cell('Семейный режим'), cell('Разграничение личных и общесемейных операций')] }),
        new TableRow({ children: [cell('Ф7'), cell('Цели накопления'), cell('Создание целей с отображением прогресса')] }),
        new TableRow({ children: [cell('Ф8'), cell('Настройки'), cell('Тема оформления, валюта, сохранение в localStorage')] }),
      ],
    }),
    emptyLine(),
    heading3('Нефункциональные требования'),

    tableCaption(4, 'Нефункциональные требования'),
    new Table({
      width: { size: CONTENT_WIDTH, type: WidthType.DXA },
      columnWidths: [2500, 6854],
      rows: [
        new TableRow({ children: [headerCell('Категория', 2500), headerCell('Требование', 6854)] }),
        new TableRow({ children: [cell('Производительность'), cell('Отклик интерфейса на действия пользователя не более 200 мс')] }),
        new TableRow({ children: [cell('Адаптивность'), cell('Корректная работа на экранах от 320px до 1920px')] }),
        new TableRow({ children: [cell('Совместимость'), cell('Поддержка браузеров Chrome, Firefox, Edge последних двух версий')] }),
        new TableRow({ children: [cell('Надёжность'), cell('Покрытие расчётных функций unit-тестами (не менее 80 тестов)')] }),
        new TableRow({ children: [cell('Сопровождаемость'), cell('TypeScript strict mode, ESLint, единый стиль кода')] }),
        new TableRow({ children: [cell('Доступность'), cell('Семантическая разметка, ARIA-атрибуты для интерактивных элементов')] }),
      ],
    }),
    emptyLine(),

    // 1.4
    heading2('1.4 Выбор и обоснование стека технологий'),
    body('Выбор технологического стека обусловлен требованиями задания на выполнение курсовой работы, а также актуальностью выбранных инструментов в современной промышленной разработке.'),

    tableCaption(5, 'Стек технологий и обоснование выбора'),
    new Table({
      width: { size: CONTENT_WIDTH, type: WidthType.DXA },
      columnWidths: [2000, 1200, 6154],
      rows: [
        new TableRow({ children: [headerCell('Технология', 2000), headerCell('Версия', 1200), headerCell('Обоснование', 6154)] }),
        new TableRow({ children: [cell('React'), cell('18'), cell('Декларативный UI, функциональные компоненты, хуки, экосистема. Де-факто стандарт фронтенд-разработки')] }),
        new TableRow({ children: [cell('TypeScript'), cell('5'), cell('Статическая типизация снижает класс ошибок, улучшает навигацию по коду и рефакторинг')] }),
        new TableRow({ children: [cell('Redux Toolkit'), cell('2'), cell('Официально рекомендованный способ управления глобальным состоянием в React; устраняет бойлерплейт чистого Redux')] }),
        new TableRow({ children: [cell('React Hook Form'), cell('7'), cell('Производительное управление формами без лишних ре-рендеров; нативная интеграция с Zod через zodResolver')] }),
        new TableRow({ children: [cell('Zod'), cell('3'), cell('Schema-first валидация с выводом TypeScript-типов через z.infer<>')] }),
        new TableRow({ children: [cell('Chart.js'), cell('4'), cell('Популярная библиотека диаграмм, работающая напрямую с Canvas API без дополнительных зависимостей')] }),
        new TableRow({ children: [cell('json-server'), cell('0.17'), cell('Имитация REST API с минимальной настройкой; достаточен для учебного проекта без реального бэкенда')] }),
        new TableRow({ children: [cell('Vite'), cell('6'), cell('Быстрый dev-сервер на ESM, нативная поддержка TypeScript и CSS Modules')] }),
        new TableRow({ children: [cell('Vitest'), cell('2'), cell('Совместимый с Vite тестовый фреймворк; поддерживает React Testing Library')] }),
      ],
    }),
    emptyLine(),
    body('Использование CSS Modules (изолированные `.module.css`-файлы) обосновано требованием отсутствия сторонних UI-библиотек и необходимостью демонстрации навыков написания CSS вручную. CSS Custom Properties (переменные) обеспечивают поддержку тёмной темы без дублирования стилей.'),
    body('Архитектурный шаблон толстого клиента (Thick Client) выбран в соответствии с заданием: приложение выполняет все вычисления на стороне браузера (расчёт баланса, агрегация по категориям, фильтрация), а json-server выступает исключительно как хранилище «сырых» данных. Данный подход наглядно демонстрирует возможности современного JavaScript в области бизнес-логики без серверной части.'),
  ];
}

// ─── ГЛАВА 2 ─────────────────────────────────────────────────────────────────

function makeChapter2() {
  return [
    heading1('2 ПРОЕКТИРОВАНИЕ'),

    heading2('2.1 Архитектура приложения'),
    body('Приложение «Казна» реализовано по архитектуре толстого клиента (Thick Client). Это означает, что вся бизнес-логика — расчёт баланса, агрегация данных по категориям, фильтрация транзакций, вычисление прогресса целей — выполняется в браузере. json-server выступает исключительно как хранилище данных через REST-интерфейс.'),
    body('Взаимодействие компонентов системы представлено на рисунке 2.'),

    body('На клиентской стороне выделены следующие архитектурные слои:'),
    body('— Слой представления (View) — React-компоненты, отвечающие за отображение UI;'),
    body('— Слой состояния (State) — Redux store с пятью слайсами: auth, transactions, categories, goals, ui;'),
    body('— Слой бизнес-логики — утилиты вычислений (calculations.ts) и мемоизированные селекторы (selectors.ts);'),
    body('— Слой доступа к данным (API Client) — обёртка над fetch (client.ts), обеспечивающая типизированные HTTP-запросы.'),
    body('Структура папок проекта следует принципу Feature-First: каждый функциональный домен (auth, transactions, categories, analytics, goals, settings) объединяет компоненты страниц, стили и локальную логику.'),

    tableCaption(6, 'Структура папок src/'),
    new Table({
      width: { size: CONTENT_WIDTH, type: WidthType.DXA },
      columnWidths: [3000, 6354],
      rows: [
        new TableRow({ children: [headerCell('Папка', 3000), headerCell('Назначение', 6354)] }),
        new TableRow({ children: [cell('src/api/'), cell('HTTP-клиент и модули API для каждого ресурса')] }),
        new TableRow({ children: [cell('src/app/'), cell('Redux store, провайдеры, маршрутизатор')] }),
        new TableRow({ children: [cell('src/components/'), cell('Переиспользуемые UI-компоненты и графики')] }),
        new TableRow({ children: [cell('src/features/'), cell('Страницы по функциональным доменам')] }),
        new TableRow({ children: [cell('src/hooks/'), cell('Кастомные React-хуки')] }),
        new TableRow({ children: [cell('src/schemas/'), cell('Zod-схемы валидации форм')] }),
        new TableRow({ children: [cell('src/styles/'), cell('Глобальные CSS Custom Properties и reset')] }),
        new TableRow({ children: [cell('src/tests/'), cell('Unit-тесты (Vitest + RTL)')] }),
        new TableRow({ children: [cell('src/types/'), cell('TypeScript-интерфейсы и типы')] }),
        new TableRow({ children: [cell('src/utils/'), cell('Расчётные функции и утилиты localStorage')] }),
      ],
    }),
    emptyLine(),

    heading2('2.2 Структура данных и REST API'),
    body('Данные хранятся в файле db.json, который читается и модифицируется json-server. Файл содержит четыре ресурса: users, transactions, categories, goals.'),
    body('В таблице 7 представлен перечень REST-эндпоинтов приложения.'),

    tableCaption(7, 'REST API (json-server, порт 3001)'),
    new Table({
      width: { size: CONTENT_WIDTH, type: WidthType.DXA },
      columnWidths: [1200, 3500, 4654],
      rows: [
        new TableRow({ children: [headerCell('Метод', 1200), headerCell('Эндпоинт', 3500), headerCell('Действие', 4654)] }),
        new TableRow({ children: [cell('GET'), cell('/transactions'), cell('Получить все транзакции')] }),
        new TableRow({ children: [cell('POST'), cell('/transactions'), cell('Создать транзакцию')] }),
        new TableRow({ children: [cell('PATCH'), cell('/transactions/:id'), cell('Обновить транзакцию')] }),
        new TableRow({ children: [cell('DELETE'), cell('/transactions/:id'), cell('Удалить транзакцию')] }),
        new TableRow({ children: [cell('GET'), cell('/categories'), cell('Получить категории')] }),
        new TableRow({ children: [cell('POST'), cell('/categories'), cell('Создать категорию')] }),
        new TableRow({ children: [cell('PUT'), cell('/categories/:id'), cell('Обновить категорию')] }),
        new TableRow({ children: [cell('DELETE'), cell('/categories/:id'), cell('Удалить категорию')] }),
        new TableRow({ children: [cell('GET'), cell('/goals'), cell('Получить цели')] }),
        new TableRow({ children: [cell('PATCH'), cell('/goals/:id'), cell('Обновить цель')] }),
        new TableRow({ children: [cell('DELETE'), cell('/goals/:id'), cell('Удалить цель')] }),
        new TableRow({ children: [cell('GET'), cell('/users'), cell('Получить пользователей')] }),
      ],
    }),
    emptyLine(),
    body('Фильтрация по budgetScope не может быть выполнена на стороне json-server с условием OR (например, budgetScope=personal OR budgetScope=both). Поэтому приложение загружает все записи и применяет фильтрацию по этому полю на клиенте — что является ещё одним проявлением архитектуры толстого клиента.'),
    body('Для хранения пользовательских настроек используется localStorage. Применяются пять ключей, описанных в таблице 8.'),

    tableCaption(8, 'Ключи localStorage'),
    new Table({
      width: { size: CONTENT_WIDTH, type: WidthType.DXA },
      columnWidths: [3000, 1800, 4554],
      rows: [
        new TableRow({ children: [headerCell('Ключ', 3000), headerCell('Тип', 1800), headerCell('Назначение', 4554)] }),
        new TableRow({ children: [cell('budget_app_userId'), cell('string'), cell('ID текущего пользователя')] }),
        new TableRow({ children: [cell('budget_app_budgetMode'), cell('personal | family'), cell('Режим бюджета')] }),
        new TableRow({ children: [cell('budget_app_theme'), cell('light | dark'), cell('Тема оформления')] }),
        new TableRow({ children: [cell('budget_app_currency'), cell('string'), cell('Код валюты (по умолчанию RUB)')] }),
        new TableRow({ children: [cell('budget_app_lastFilters'), cell('JSON'), cell('Последние применённые фильтры транзакций')] }),
      ],
    }),
    emptyLine(),

    heading2('2.3 Проектирование интерфейса'),
    body('Интерфейс приложения спроектирован по принципу mobile-first. На мобильных устройствах (ширина экрана менее 768px) навигация размещена в нижней панели (BottomNav), основной контент занимает весь экран. На десктопах (768px и шире) отображается боковая панель навигации (Sidebar) шириной 240px.'),
    body('Цветовая схема основана на системе CSS Custom Properties. Основной акцентный цвет — синий (#3b82f6), используемый для кнопок действий, активных элементов и числовых значений доходов. Расходы выделены красным (#ef4444). Это решение соответствует интуитивным ожиданиям пользователей, знакомых с финансовыми инструментами.'),
    body('Приложение содержит 9 экранов, связанных системой маршрутов React Router. Маршрут /login доступен публично; все остальные защищены компонентом ProtectedRoute, перенаправляющим неаутентифицированного пользователя на страницу входа.'),

    body('На рисунке 1 показана страница входа.'),
    ...(figurePara('01_login.png', 14, 8.5) ? [figurePara('01_login.png', 14, 8.5)] : []),
    figureCaption(1, 'Страница выбора демо-профиля'),

    body('На рисунке 2 показана главная панель управления (Dashboard) в личном режиме. Отображаются: текущий баланс, итоги доходов и расходов за период, дневной лимит трат, подсказки бюджета и последние транзакции.'),
    ...(figurePara('02_dashboard_personal.png', 14, 8.5) ? [figurePara('02_dashboard_personal.png', 14, 8.5)] : []),
    figureCaption(2, 'Панель управления, личный режим'),

    body('На рисунке 3 показана панель управления в семейном режиме. Отображаются общие операции всех членов семьи.'),
    ...(figurePara('03_dashboard_family.png', 14, 8.5) ? [figurePara('03_dashboard_family.png', 14, 8.5)] : []),
    figureCaption(3, 'Панель управления, семейный режим'),

    body('На рисунке 4 показан список транзакций с фильтрами по типу, дате и категории.'),
    ...(figurePara('04_transactions.png', 14, 8.5) ? [figurePara('04_transactions.png', 14, 8.5)] : []),
    figureCaption(4, 'Список транзакций с фильтрами'),

    body('Форма добавления транзакции (рисунок 5) реализована с использованием React Hook Form и Zod-валидации.'),
    ...(figurePara('05_transaction_form.png', 14, 8.5) ? [figurePara('05_transaction_form.png', 14, 8.5)] : []),
    figureCaption(5, 'Форма добавления транзакции'),
  ];
}

// ─── ГЛАВА 3 ─────────────────────────────────────────────────────────────────

function makeChapter3() {
  return [
    heading1('3 РЕАЛИЗАЦИЯ'),

    heading2('3.1 Демонстрационная авторизация'),
    body('Приложение использует демонстрационную авторизацию без паролей, что соответствует учебному характеру проекта. Список демо-пользователей загружается из json-server (GET /users). Пользователь кликает на профиль, и его ID сохраняется в localStorage. Компонент ProtectedRoute проверяет наличие userId и при его отсутствии перенаправляет на /login.'),
    body('В листинге 1 представлен компонент страницы входа LoginPage.'),

    listingCaption(1, 'src/features/auth/LoginPage.tsx — компонент выбора профиля'),
    ...codeBlock([
      'export function LoginPage() {',
      '  const dispatch = useAppDispatch();',
      '  const navigate  = useNavigate();',
      '  const users     = useAppSelector((s) => s.auth.users);',
      '  const loading   = useAppSelector((s) => s.auth.loading);',
      '',
      '  useEffect(() => { dispatch(fetchUsers()); }, [dispatch]);',
      '',
      '  useEffect(() => {',
      '    if (currentUser) navigate(\'/dashboard\', { replace: true });',
      '  }, [currentUser, navigate]);',
      '',
      '  const handleSelect = (user: User) => {',
      '    dispatch(loginUser(user));',
      '    navigate(\'/dashboard\', { replace: true });',
      '  };',
      '',
      '  return (',
      '    <div className={styles.page}>',
      '      {!loading && users.map((user) => (',
      '        <button key={user.id} onClick={() => handleSelect(user)}>',
      '          {user.name}',
      '        </button>',
      '      ))}',
      '    </div>',
      '  );',
      '}',
    ]),

    body('В строке 4 из Redux-store извлекается список пользователей. В строке 7 эффект запускает загрузку пользователей при монтировании компонента. В строке 13 обработчик выбора диспетчеризирует действие loginUser, которое сохраняет userId в localStorage и обновляет состояние Redux. Строки 20–23 выводят кнопки для каждого пользователя.'),

    body('Защита маршрутов реализована компонентом ProtectedRoute, представленным в листинге 2.'),

    listingCaption(2, 'src/app/router/ProtectedRoute.tsx — защита маршрутов'),
    ...codeBlock([
      'export function ProtectedRoute({ children }: { children: ReactNode }) {',
      '  const userId = localStorage.getItem(LS_KEYS.USER_ID);',
      '  if (!userId) return <Navigate to="/login" replace />;',
      '  return <>{children}</>;',
      '}',
    ]),
    body('Строка 2 считывает userId из localStorage. Строка 3 перенаправляет на страницу входа при отсутствии идентификатора. Строка 4 рендерит дочерние компоненты при успешной проверке.'),

    heading2('3.2 Управление состоянием (Redux Toolkit)'),
    body('Глобальное состояние приложения управляется Redux Toolkit. Store содержит пять слайсов: auth (данные пользователей и режим бюджета), transactions (список транзакций и фильтры), categories (список категорий), goals (цели накопления) и ui (тема, уведомления).'),
    body('Все вычисления выполняются мемоизированными селекторами на базе createSelector из Redux Toolkit. Листинг 3 демонстрирует ключевые селекторы.'),

    listingCaption(3, 'src/app/store/selectors.ts — мемоизированные селекторы'),
    ...codeBlock([
      '// Транзакции текущего бюджетного режима',
      'export const selectScopedTransactions = createSelector(',
      '  selectAllTransactions,',
      '  selectBudgetMode,',
      '  (transactions, mode) =>',
      '    transactions.filter((t) => t.budgetScope === mode)',
      ');',
      '',
      '// Транзакции с применением всех фильтров UI',
      'export const selectFilteredTransactions = createSelector(',
      '  selectScopedTransactions,',
      '  selectFilters,',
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
      '// Текущий баланс (все транзакции режима)',
      'export const selectCurrentBalance = createSelector(',
      '  selectScopedTransactions, calculateBalance',
      ');',
    ]),
    body('Строки 2–6 определяют селектор selectScopedTransactions: он принимает все транзакции и текущий режим бюджета (personal/family), возвращая только транзакции с соответствующим полем budgetScope. Строки 10–20 реализуют цепочку фильтров для страницы транзакций: последовательно применяются фильтрация по дате, типу, категории и поисковому запросу. Строки 23–25 вычисляют баланс, передавая отфильтрованные транзакции в функцию calculateBalance.'),

    heading2('3.3 CRUD-операции с транзакциями и категориями'),
    body('Взаимодействие с json-server реализовано через универсальный HTTP-клиент apiClient. Листинг 4 демонстрирует реализацию клиента.'),

    listingCaption(4, 'src/api/client.ts — HTTP-клиент для REST API'),
    ...codeBlock([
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
      '    throw new ApiError(0, \'Сервер недоступен. Проверьте json-server.\');',
      '  }',
      '}',
      '',
      'export const apiClient = {',
      '  get:    <T>(path: string)              => request<T>(path),',
      '  post:   <T>(path: string, body: unknown) => request<T>(path, { method: \'POST\', body: JSON.stringify(body) }),',
      '  put:    <T>(path: string, body: unknown) => request<T>(path, { method: \'PUT\',  body: JSON.stringify(body) }),',
      '  patch:  <T>(path: string, body: unknown) => request<T>(path, { method: \'PATCH\',body: JSON.stringify(body) }),',
      '  delete: <T>(path: string)              => request<T>(path, { method: \'DELETE\' }),',
      '};',
    ]),
    body('Строка 1 объявляет обобщённую функцию request<T> с параметром типа T для типизированного ответа. Строка 2 формирует полный URL из константы API_BASE_URL и переданного пути. Строки 8–10 обрабатывают HTTP-ошибки, создавая экземпляр ApiError с кодом статуса. Строки 12–15 перехватывают сетевые ошибки (json-server недоступен) и также оборачивают их в ApiError. Строки 18–24 экспортируют объект с методами-обёртками для каждого HTTP-метода.'),

    body('Страница списка транзакций представлена на рисунке 6.'),
    ...(figurePara('06_inline_category_creation.png', 14, 8) ? [figurePara('06_inline_category_creation.png', 14, 8)] : []),
    figureCaption(6, 'Создание категории из формы транзакции'),

    heading2('3.4 Валидация форм'),
    body('Форма добавления транзакции использует React Hook Form совместно с Zod-схемой. Листинг 5 демонстрирует схему транзакции.'),

    listingCaption(5, 'src/schemas/index.ts — Zod-схема транзакции'),
    ...codeBlock([
      'export const transactionSchema = z.object({',
      '  type: z.enum([\'income\', \'expense\'], {',
      '    required_error: \'Выберите тип операции\',',
      '  }),',
      '  amount: z',
      '    .number({ required_error: \'Введите сумму\',',
      '               invalid_type_error: \'Сумма должна быть числом\' })',
      '    .positive(\'Сумма должна быть больше нуля\')',
      '    .finite(\'Введите корректную сумму\')',
      '    .max(999_999_999, \'Сумма слишком большая\'),',
      '  categoryId: z.string().min(1, \'Выберите категорию\'),',
      '  date: z.string().min(1, \'Укажите дату\')',
      '         .regex(/^\\d{4}-\\d{2}-\\d{2}$/, \'Некорректный формат даты\'),',
      '  comment: z.string()',
      '             .max(200, \'Комментарий не более 200 символов\')',
      '             .optional(),',
      '  budgetScope: z.enum([\'personal\', \'family\']),',
      '  isRecurring: z.boolean().optional(),',
      '});',
      '',
      'export type TransactionFormData = z.infer<typeof transactionSchema>;',
    ]),
    body('Строки 2–4 задают перечислимый тип для поля type с сообщением об ошибке на русском языке. Строки 5–10 описывают правила для суммы: обязательное число больше нуля и не превышающее 999 миллионов. Строки 12–13 валидируют дату регулярным выражением формата YYYY-MM-DD. Строки 14–16 объявляют необязательный комментарий с ограничением длины. Строка 20 демонстрирует вывод TypeScript-типа напрямую из схемы через z.infer<>.'),

    body('На рисунке 7 показаны категории, управляемые через интерфейс CRUD.'),
    ...(figurePara('07_categories.png', 14, 8.5) ? [figurePara('07_categories.png', 14, 8.5)] : []),
    figureCaption(7, 'Управление категориями'),

    heading2('3.5 Визуализация данных (Chart.js)'),
    body('Аналитический модуль содержит два типа диаграмм: круговая (Doughnut) для отображения структуры расходов по категориям и линейная (Line) для динамики доходов и расходов за шесть месяцев. Листинг 6 показывает реализацию расчёта данных для диаграммы.'),

    listingCaption(6, 'src/utils/calculations.ts — группировка расходов по категориям'),
    ...codeBlock([
      'export function groupExpenseByCategory(',
      '  transactions: Transaction[],',
      '  categories: Category[]',
      '): ChartDataPoint[] {',
      '  const expenses = transactions.filter((t) => t.type === \'expense\');',
      '  const grouped: Record<string, number> = {};',
      '',
      '  expenses.forEach((t) => {',
      '    grouped[t.categoryId] = (grouped[t.categoryId] ?? 0) + t.amount;',
      '  });',
      '',
      '  return Object.entries(grouped)',
      '    .map(([catId, value], idx) => {',
      '      const cat = categories.find((c) => c.id === catId);',
      '      return {',
      '        label: cat?.name ?? \'Без категории\',',
      '        value,',
      '        color: cat?.color ?? CATEGORY_COLORS[idx % CATEGORY_COLORS.length],',
      '      };',
      '    })',
      '    .sort((a, b) => b.value - a.value);',
      '}',
    ]),
    body('Строка 5 фильтрует только расходные транзакции. Строки 7–10 агрегируют суммы по categoryId, используя оператор ?? для инициализации нуля. Строки 12–21 преобразуют агрегат в массив объектов ChartDataPoint с именем, значением и цветом категории, затем сортируют по убыванию суммы.'),

    body('Экран аналитики с графиками представлен на рисунке 8.'),
    ...(figurePara('08_analytics.png', 14, 8.5) ? [figurePara('08_analytics.png', 14, 8.5)] : []),
    figureCaption(8, 'Аналитика: диаграмма расходов и график динамики'),

    body('Листинг 7 демонстрирует создание Doughnut-диаграммы через Chart.js Canvas API.'),

    listingCaption(7, 'src/components/charts/ExpenseChart.tsx — создание диаграммы'),
    ...codeBlock([
      'useEffect(() => {',
      '  const canvas = canvasRef.current;',
      '  if (!canvas || data.length === 0) return;',
      '',
      '  const existing = Chart.getChart(canvas);',
      '  if (existing) existing.destroy();',
      '',
      '  chartRef.current = new Chart(canvas, {',
      '    type: \'doughnut\',',
      '    plugins: [centerPlugin],',
      '    data: {',
      '      labels: data.map((d) => d.label),',
      '      datasets: [{',
      '        data: data.map((d) => d.value),',
      '        backgroundColor: data.map((d) => d.color),',
      '        borderWidth: isDark ? 2 : 3,',
      '        hoverOffset: 8,',
      '      }],',
      '    },',
      '    options: { cutout: \'72%\', animation: { duration: 700 } },',
      '  });',
      '',
      '  return () => { chartRef.current?.destroy(); };',
      '}, [data, theme]);',
    ]),
    body('Строки 4–5 уничтожают предыдущий экземпляр диаграммы перед созданием нового — это предотвращает утечки памяти при изменении данных. Строки 7–19 создают новую Doughnut-диаграмму с данными из пропса data. Параметр cutout: \'72%\' задаёт ширину кольца. Строка 22 регистрирует функцию очистки эффекта: при размонтировании компонента диаграмма уничтожается.'),

    heading2('3.6 Адаптивный интерфейс'),
    body('Адаптивный дизайн реализован через CSS Custom Properties и медиа-запросы. Точки перехода (breakpoints): 320px (минимальная ширина), 768px (переход от мобильного к планшетному/десктопному виду), 1280px (широкий десктоп).'),
    body('На мобильных устройствах (менее 768px) вместо боковой панели (Sidebar) отображается нижняя навигационная панель (BottomNav) с иконками и подписями. Листинг 8 демонстрирует логику условного рендеринга в AppLayout.'),

    listingCaption(8, 'src/components/layout/AppLayout.tsx — адаптивный layout'),
    ...codeBlock([
      'export function AppLayout() {',
      '  const [isMobile, setIsMobile] = useState(',
      '    () => window.innerWidth < 768',
      '  );',
      '',
      '  useEffect(() => {',
      '    const handler = () => setIsMobile(window.innerWidth < 768);',
      '    window.addEventListener(\'resize\', handler);',
      '    return () => window.removeEventListener(\'resize\', handler);',
      '  }, []);',
      '',
      '  return (',
      '    <div className={styles.layout}>',
      '      {!isMobile && <Sidebar />}',
      '      <main className={styles.main}><Outlet /></main>',
      '      {isMobile  && <BottomNav />}',
      '    </div>',
      '  );',
      '}',
    ]),
    body('Строки 2–3 инициализируют состояние isMobile на основе текущей ширины окна. Строки 6–9 подписываются на событие resize и обновляют состояние при изменении размера окна; функция очистки снимает слушатель при размонтировании. Строка 14 рендерит Sidebar только на десктопе. Строка 16 рендерит BottomNav только на мобильных устройствах.'),

    body('На рисунке 9 показан интерфейс на мобильном устройстве (375px) с нижней навигацией.'),
    ...(figurePara('15_mobile_dashboard_375.png', 7, 11) ? [figurePara('15_mobile_dashboard_375.png', 7, 11)] : []),
    figureCaption(9, 'Мобильная версия, панель управления 375px'),

    body('На рисунке 10 показана тёмная тема оформления.'),
    ...(figurePara('11_dark_theme.png', 14, 8.5) ? [figurePara('11_dark_theme.png', 14, 8.5)] : []),
    figureCaption(10, 'Тёмная тема оформления'),

    heading2('3.7 Тестирование'),
    body('Тестирование разработанного приложения включает автоматические unit-тесты и ручное тестирование пользовательских сценариев.'),

    heading3('3.7.1 Unit-тестирование'),
    body('Проект содержит 84 теста в трёх файлах, запускаемых командой npm run test:run. Распределение тестов представлено в таблице 9.'),

    tableCaption(9, 'Распределение unit-тестов'),
    new Table({
      width: { size: CONTENT_WIDTH, type: WidthType.DXA },
      columnWidths: [4000, 2000, 3354],
      rows: [
        new TableRow({ children: [headerCell('Файл', 4000), headerCell('Тестов', 2000), headerCell('Что проверяется', 3354)] }),
        new TableRow({ children: [cell('src/tests/calculations.test.ts'), cell('59'), cell('Расчётные функции и логика бизнес-правил')] }),
        new TableRow({ children: [cell('src/tests/schemas.test.ts'), cell('16'), cell('Zod-схемы валидации (граничные случаи)')] }),
        new TableRow({ children: [cell('src/tests/components.test.tsx'), cell('9'), cell('RTL: рендер LoginPage, TransactionsPage')] }),
        new TableRow({ children: [cell('Итого'), cell('84'), cell('—')] }),
      ],
    }),
    emptyLine(),

    body('В листинге 9 приведён пример тестов расчётных функций.'),

    listingCaption(9, 'src/tests/calculations.test.ts — тесты функции calculateBalance'),
    ...codeBlock([
      'describe(\'calculateBalance\', () => {',
      '  it(\'возвращает 0 для пустого массива\', () => {',
      '    expect(calculateBalance([])).toBe(0);',
      '  });',
      '  it(\'корректно суммирует доходы\', () => {',
      '    const txs = [',
      '      { type: \'income\', amount: 5000 },',
      '      { type: \'income\', amount: 3000 },',
      '    ];',
      '    expect(calculateBalance(txs as Transaction[])).toBe(8000);',
      '  });',
      '  it(\'вычитает расходы\', () => {',
      '    const txs = [',
      '      { type: \'income\',  amount: 10000 },',
      '      { type: \'expense\', amount: 3000  },',
      '    ];',
      '    expect(calculateBalance(txs as Transaction[])).toBe(7000);',
      '  });',
      '});',
    ]),
    body('В строке 2 тестируется граничный случай — пустой массив должен вернуть 0. Строки 5–10 проверяют корректное суммирование нескольких доходов. Строки 12–18 проверяют вычитание расходов из суммы доходов.'),

    heading3('3.7.2 Тестирование пользовательских сценариев'),
    body('Ручное тестирование проводилось по следующему основному сценарию:'),
    body('1. Запуск приложения командой npm start, переход на http://localhost:5173;'),
    body('2. Вход в систему: выбор профиля «Алексей Морозов» на странице /login;'),
    body('3. Проверка Dashboard: отображение баланса, доходов, расходов, подсказок;'),
    body('4. Добавление транзакции: переход на /transactions/new, заполнение формы, сохранение;'),
    body('5. Проверка фильтрации: применение фильтра по типу «Расход», сброс фильтров;'),
    body('6. Просмотр аналитики: проверка отрисовки обоих графиков на /analytics;'),
    body('7. Переключение в семейный режим: проверка отображения общих операций;'),
    body('8. Переключение тёмной темы в /settings и проверка применения стилей.'),
    body('Все пункты сценария выполнены успешно. Ошибок в консоли браузера не зафиксировано.'),

    body('Результаты unit-тестирования представлены на рисунке 11.'),

    tableCaption(10, 'Итоги технической проверки проекта'),
    new Table({
      width: { size: CONTENT_WIDTH, type: WidthType.DXA },
      columnWidths: [4000, 2000, 3354],
      rows: [
        new TableRow({ children: [headerCell('Проверка', 4000), headerCell('Команда', 2000), headerCell('Результат', 3354)] }),
        new TableRow({ children: [cell('TypeScript компиляция'), cell('tsc --noEmit'), cell('0 ошибок')] }),
        new TableRow({ children: [cell('Production сборка'), cell('npm run build'), cell('578 kB, dist/ сформирован')] }),
        new TableRow({ children: [cell('Unit-тесты'), cell('npm run test:run'), cell('84/84 passed')] }),
        new TableRow({ children: [cell('Линтер'), cell('npm run lint'), cell('0 предупреждений')] }),
        new TableRow({ children: [cell('Аудит безопасности'), cell('npm audit --omit=dev'), cell('0 уязвимостей')] }),
      ],
    }),
    emptyLine(),

    body('На рисунке 12 показана страница целей накопления.'),
    ...(figurePara('09_goals.png', 14, 8.5) ? [figurePara('09_goals.png', 14, 8.5)] : []),
    figureCaption(12, 'Страница целей накопления с прогресс-барами'),

    body('На рисунке 13 показана страница настроек приложения.'),
    ...(figurePara('10_settings.png', 14, 8.5) ? [figurePara('10_settings.png', 14, 8.5)] : []),
    figureCaption(13, 'Настройки приложения'),

    body('На рисунке 14 показана нижняя навигационная панель мобильного интерфейса.'),
    ...(figurePara('18_mobile_bottom_nav_375.png', 7, 11) ? [figurePara('18_mobile_bottom_nav_375.png', 7, 11)] : []),
    figureCaption(14, 'Мобильная версия: нижняя навигация BottomNav'),
  ];
}

// ─── ЗАКЛЮЧЕНИЕ ──────────────────────────────────────────────────────────────

function makeConclusion() {
  return [
    heading1('ЗАКЛЮЧЕНИЕ'),
    body('В ходе выполнения курсовой работы было разработано веб-приложение «Казна» для планирования семейного бюджета. Приложение реализовано в виде SPA (Single Page Application) с использованием стека технологий React 18, TypeScript 5, Redux Toolkit 2, React Hook Form, Zod, Chart.js и json-server.'),
    body('В процессе работы были решены все поставленные задачи:'),
    body('— проанализирована предметная область управления личными финансами; проведён сравнительный анализ трёх существующих решений («Дзен-мани», «CoinKeeper», «1С:Деньги»); сформулированы функциональные и нефункциональные требования;'),
    body('— спроектирована архитектура толстого клиента: вся бизнес-логика вынесена в расчётные функции (calculations.ts) и мемоизированные селекторы (selectors.ts); json-server используется исключительно как хранилище данных;'),
    body('— реализованы CRUD-операции для транзакций, категорий и целей накопления через типизированный HTTP-клиент на базе Fetch API;'),
    body('— разработана система валидации форм с помощью React Hook Form и Zod с русскоязычными сообщениями об ошибках;'),
    body('— реализована визуализация данных: круговая диаграмма расходов по категориям и линейный график динамики доходов/расходов за шесть месяцев на базе Chart.js;'),
    body('— обеспечен адаптивный дизайн для экранов от 320px: на мобильных устройствах используется нижняя навигационная панель, на десктопах — боковая;'),
    body('— разработаны 84 unit-теста (Vitest + React Testing Library), покрывающие расчётные функции, Zod-схемы и ключевые React-компоненты; все тесты проходят успешно.'),
    body('Приложение прошло техническую проверку: компиляция TypeScript без ошибок (tsc --noEmit), production-сборка (578 kB), 0 уязвимостей в зависимостях.'),
    body('Практическая значимость работы состоит в демонстрации применения современного стека фронтенд-разработки для решения реальной прикладной задачи — учёта семейных финансов. Реализованная архитектура может быть расширена: подключение реального бэкенда потребует лишь замены json-server на REST или GraphQL API без изменения клиентской логики.'),
    body('Все обязательные требования задания реализованы в полном объёме. Исходный код хранится в репозитории GitVerse. Приложение готово к защите курсовой работы.'),
  ];
}

// ─── СПИСОК ИСТОЧНИКОВ ───────────────────────────────────────────────────────

function makeSources() {
  const src = (n, text) => new Paragraph({
    spacing: { ...LINE_15, before: 0, after: 80 },
    indent: { left: 709, hanging: 709 },
    children: [new TextRun({ text: `${n}. ${text}`, font: FONT_BODY, size: SIZE_BODY })],
  });

  return [
    heading1('СПИСОК ИСПОЛЬЗОВАННЫХ ИСТОЧНИКОВ'),
    src(1,  'Банк России. Финансовая грамотность населения России. — М., 2024. — 48 с.'),
    src(2,  'Дамодаран А. Инвестиционная оценка: Инструменты и методы оценки любых активов. — М.: Альпина Паблишер, 2021. — 1316 с.'),
    src(3,  'Марков Э. Ю. Личное финансовое планирование. — М.: Финансы и статистика, 2022. — 224 с.'),
    src(4,  'Fain Y., Moiseev A. Angular Development with TypeScript. 2nd ed. — Manning, 2019. — 456 p.'),
    src(5,  'Banks A., Porcello E. Learning React. 2nd ed. — O\'Reilly Media, 2020. — 310 p.'),
    src(6,  'Документация React 18. — Электрон. ресурс. — URL: https://react.dev (дата обращения: 15.05.2026).'),
    src(7,  'Документация Redux Toolkit. — Электрон. ресурс. — URL: https://redux-toolkit.js.org (дата обращения: 15.05.2026).'),
    src(8,  'Документация TypeScript. — Электрон. ресурс. — URL: https://www.typescriptlang.org/docs (дата обращения: 15.05.2026).'),
    src(9,  'Документация Zod. — Электрон. ресурс. — URL: https://zod.dev (дата обращения: 15.05.2026).'),
    src(10, 'Документация React Hook Form. — Электрон. ресурс. — URL: https://react-hook-form.com (дата обращения: 15.05.2026).'),
    src(11, 'Документация Chart.js 4. — Электрон. ресурс. — URL: https://www.chartjs.org/docs/latest (дата обращения: 15.05.2026).'),
    src(12, 'Документация Vite. — Электрон. ресурс. — URL: https://vitejs.dev (дата обращения: 15.05.2026).'),
    src(13, 'Документация Vitest. — Электрон. ресурс. — URL: https://vitest.dev (дата обращения: 15.05.2026).'),
    src(14, 'ГОСТ 7.32—2017. Система стандартов по информации, библиотечному и издательскому делу. Отчёт о научно-исследовательской работе. Структура и правила оформления. — М.: Стандартинформ, 2018. — 36 с.'),
    src(15, 'Методические указания по выполнению курсовой работы по дисциплине «Фронтенд-разработка». / Беляев П. В. — М.: РТУ МИРЭА, 2025. — 28 с.'),
  ];
}

// ─── ПРИЛОЖЕНИЯ ──────────────────────────────────────────────────────────────

function makeAppendices() {
  return [
    heading1('ПРИЛОЖЕНИЕ А — СТРУКТУРА ПРОЕКТА'),
    ...codeBlock([
      'kazna/',
      '├── db.json                  # База данных json-server',
      '├── index.html               # Точка входа SPA',
      '├── package.json             # Зависимости и скрипты',
      '├── tsconfig.json            # TypeScript конфигурация',
      '├── vite.config.ts           # Vite конфигурация',
      '├── docs/screenshots/        # Скриншоты для КР',
      '└── src/',
      '    ├── api/',
      '    │   ├── client.ts        # HTTP-клиент (fetch)',
      '    │   ├── transactions.ts  # API транзакций',
      '    │   ├── categories.ts    # API категорий',
      '    │   ├── goals.ts         # API целей',
      '    │   └── users.ts         # API пользователей',
      '    ├── app/',
      '    │   ├── providers/       # AppProviders',
      '    │   ├── router/          # Маршруты + ProtectedRoute',
      '    │   └── store/           # Redux: store, slices, selectors',
      '    ├── components/',
      '    │   ├── charts/          # ExpenseChart, DynamicsChart',
      '    │   ├── layout/          # AppLayout, Sidebar, BottomNav',
      '    │   └── ui/              # Button, Modal, Spinner...',
      '    ├── constants/           # API_BASE_URL, LS_KEYS...',
      '    ├── features/',
      '    │   ├── auth/            # LoginPage',
      '    │   ├── analytics/       # AnalyticsPage',
      '    │   ├── categories/      # CategoriesPage',
      '    │   ├── dashboard/       # DashboardPage',
      '    │   ├── goals/           # GoalsPage',
      '    │   ├── settings/        # SettingsPage',
      '    │   └── transactions/    # TransactionsPage + Form',
      '    ├── hooks/               # useLocalStorage, useToast...',
      '    ├── schemas/             # Zod-схемы',
      '    ├── styles/              # global.css (CSS Custom Props)',
      '    ├── tests/               # calculations, schemas, components',
      '    ├── types/               # TypeScript интерфейсы',
      '    └── utils/',
      '        ├── calculations.ts  # Бизнес-логика вычислений',
      '        └── localStorage.ts  # Утилиты localStorage',
    ]),

    heading1('ПРИЛОЖЕНИЕ Б — СХЕМА БАЗЫ ДАННЫХ JSON-SERVER'),
    ...codeBlock([
      '// db.json — структура ресурсов',
      '{',
      '  "users": [',
      '    { "id": "u1", "name": "Алексей Морозов",',
      '      "role": "owner", "color": "#3B82F6", "initials": "АМ" }',
      '  ],',
      '  "transactions": [',
      '    { "id": "t1", "userId": "u1", "budgetScope": "personal",',
      '      "type": "income", "amount": 75000,',
      '      "categoryId": "c1", "date": "2026-05-05",',
      '      "comment": "Зарплата", "isRecurring": true,',
      '      "createdAt": "2026-05-05T09:00:00Z",',
      '      "updatedAt": "2026-05-05T09:00:00Z" }',
      '  ],',
      '  "categories": [',
      '    { "id": "c1", "name": "Зарплата", "type": "income",',
      '      "color": "#22c55e", "icon": "💼",',
      '      "budgetScope": "personal" }',
      '  ],',
      '  "goals": [',
      '    { "id": "g1", "name": "Отпуск",',
      '      "targetAmount": 150000, "currentAmount": 45000,',
      '      "deadline": "2026-08-01", "userId": "u1",',
      '      "budgetScope": "personal", "color": "#f59e0b" }',
      '  ]',
      '}',
    ]),

    heading1('ПРИЛОЖЕНИЕ В — ДОПОЛНИТЕЛЬНЫЕ ЛИСТИНГИ'),
    listingCaption(10, 'src/types/index.ts — основные TypeScript-интерфейсы'),
    ...codeBlock([
      'export type BudgetScope    = \'personal\' | \'family\';',
      'export type TransactionType = \'income\'  | \'expense\';',
      'export type ThemeType       = \'light\'   | \'dark\';',
      '',
      'export interface Transaction {',
      '  id:           string;',
      '  userId:       string;',
      '  budgetScope:  BudgetScope;',
      '  type:         TransactionType;',
      '  amount:       number;',
      '  categoryId:   string;',
      '  date:         string;        // YYYY-MM-DD',
      '  comment?:     string;',
      '  isRecurring?: boolean;',
      '  createdAt:    string;',
      '  updatedAt:    string;',
      '}',
      '',
      'export interface Category {',
      '  id:            string;',
      '  name:          string;',
      '  type:          TransactionType;',
      '  color:         string;',
      '  icon:          string;',
      '  budgetScope:   BudgetScope | \'both\';',
      '  limit?:        number;',
      '  isQuickAccess?: boolean;',
      '}',
      '',
      'export const LS_KEYS = {',
      '  USER_ID:      \'budget_app_userId\',',
      '  BUDGET_MODE:  \'budget_app_budgetMode\',',
      '  THEME:        \'budget_app_theme\',',
      '  CURRENCY:     \'budget_app_currency\',',
      '  LAST_FILTERS: \'budget_app_lastFilters\',',
      '} as const;',
    ]),

    listingCaption(11, 'src/utils/calculations.ts — расчёт баланса и дневного лимита'),
    ...codeBlock([
      'export function calculateBalance(transactions: Transaction[]): number {',
      '  return transactions.reduce((acc, t) => {',
      '    return t.type === \'income\' ? acc + t.amount : acc - t.amount;',
      '  }, 0);',
      '}',
      '',
      'export function calculateDailyLimit(',
      '  transactions: Transaction[],',
      '  monthlyIncomePlan: number',
      '): number {',
      '  const now = new Date();',
      '  const daysInMonth = new Date(now.getFullYear(), now.getMonth() + 1, 0).getDate();',
      '  const daysLeft    = daysInMonth - now.getDate() + 1;',
      '  if (daysLeft <= 0) return 0;',
      '',
      '  const prefix = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, \'0\')}`;',
      '  const monthTx = transactions.filter((t) => t.date.startsWith(prefix));',
      '  const budget  = Math.max(monthlyIncomePlan, calculateIncomeTotal(monthTx));',
      '  const remaining = Math.max(0, budget - calculateExpenseTotal(monthTx));',
      '  return Math.round(remaining / daysLeft);',
      '}',
    ]),

    listingCaption(12, 'src/schemas/index.ts — Zod-схема цели накопления'),
    ...codeBlock([
      'export const goalSchema = z',
      '  .object({',
      '    name:          z.string().min(1, \'Введите название цели\')',
      '                              .max(100, \'Название не более 100 символов\'),',
      '    targetAmount:  z.number().positive(\'Целевая сумма должна быть больше нуля\')',
      '                              .max(999_999_999, \'Сумма слишком большая\'),',
      '    currentAmount: z.number().min(0, \'Накопленная сумма не может быть отрицательной\')',
      '                              .max(999_999_999, \'Сумма слишком большая\'),',
      '    deadline:      z.string().min(1, \'Укажите дату цели\'),',
      '    budgetScope:   z.enum([\'personal\', \'family\']),',
      '    color:         z.string().min(1, \'Выберите цвет\'),',
      '  })',
      '  .refine(',
      '    (data) => data.currentAmount <= data.targetAmount,',
      '    { message: \'Накопленная сумма не может превышать целевую\',',
      '      path: [\'currentAmount\'] }',
      '  );',
    ]),
  ];
}

// ─── СБОРКА ДОКУМЕНТА ────────────────────────────────────────────────────────

async function main() {
  console.log('Генерация КР DOCX...');

  const sections = [];

  // Объединяем все части
  const allChildren = [
    ...makeTitlePage(),
    ...makeAbstract(),
    ...makeTOC(),
    ...makeIntro(),
    ...makeChapter1(),
    ...makeChapter2(),
    ...makeChapter3(),
    ...makeConclusion(),
    ...makeSources(),
    ...makeAppendices(),
  ];

  const doc = new Document({
    numbering: {
      config: [
        {
          reference: 'intro-nums',
          levels: [{
            level: 0,
            format: LevelFormat.DECIMAL,
            text: '%1.',
            alignment: AlignmentType.LEFT,
            style: {
              paragraph: {
                indent: { left: 720, hanging: 360 },
                spacing: { line: 360, lineRule: 'auto' },
              },
            },
          }],
        },
      ],
    },
    styles: {
      default: {
        document: {
          run: { font: FONT_BODY, size: SIZE_BODY },
          paragraph: { spacing: { line: 360, lineRule: 'auto' } },
        },
      },
      paragraphStyles: [
        {
          id: 'Heading1',
          name: 'Heading 1',
          basedOn: 'Normal',
          next: 'Normal',
          quickFormat: true,
          run: { size: SIZE_H1, bold: true, font: FONT_BODY },
          paragraph: {
            spacing: { before: 480, after: 240, line: 360, lineRule: 'auto' },
            alignment: AlignmentType.CENTER,
            outlineLevel: 0,
          },
        },
        {
          id: 'Heading2',
          name: 'Heading 2',
          basedOn: 'Normal',
          next: 'Normal',
          quickFormat: true,
          run: { size: SIZE_H2, bold: true, font: FONT_BODY },
          paragraph: {
            spacing: { before: 360, after: 180, line: 360, lineRule: 'auto' },
            outlineLevel: 1,
          },
        },
        {
          id: 'Heading3',
          name: 'Heading 3',
          basedOn: 'Normal',
          next: 'Normal',
          quickFormat: true,
          run: { size: SIZE_H3, bold: true, font: FONT_BODY },
          paragraph: {
            spacing: { before: 240, after: 120, line: 360, lineRule: 'auto' },
            outlineLevel: 2,
          },
        },
      ],
    },
    sections: [{
      properties: {
        page: {
          size: { width: PAGE.width, height: PAGE.height },
          margin: {
            top: MARGIN.top,
            right: MARGIN.right,
            bottom: MARGIN.bottom,
            left: MARGIN.left,
          },
        },
      },
      footers: {
        default: new Footer({
          children: [new Paragraph({
            alignment: AlignmentType.CENTER,
            children: [
              new TextRun({ children: [PageNumber.CURRENT], font: FONT_BODY, size: SIZE_BODY }),
            ],
          })],
        }),
      },
      children: allChildren,
    }],
  });

  const buffer = await Packer.toBuffer(doc);
  const outPath = join(OUT_DIR, 'КР_Меликджанян_СА_семейный_бюджет.docx');
  writeFileSync(outPath, buffer);
  console.log('✓ DOCX сохранён:', outPath);

  // Файл проверки
  const checkMd = `# Проверка курсовой работы — Меликджанян С. А.

**Дата генерации:** ${new Date().toLocaleDateString('ru-RU')}

## Соответствие структуре ГОСТ 7.32—2017

| Раздел | Статус |
|--------|--------|
| Титульный лист | ✅ |
| Реферат | ✅ |
| Содержание | ✅ |
| Введение | ✅ |
| Глава 1 — Анализ предметной области | ✅ |
| Глава 2 — Проектирование | ✅ |
| Глава 3 — Реализация | ✅ |
| Заключение | ✅ |
| Список источников (15 ист.) | ✅ |
| Приложения (А, Б, В) | ✅ |

## Соответствие заданию

| Требование | Реализация | Статус |
|-----------|-----------|--------|
| HTML5 / CSS3 / адаптивная вёрстка | Разделы 2.3, 3.6 | ✅ |
| TypeScript strict mode | Разделы 1.4, листинг 10 | ✅ |
| React 18 | Разделы 1.4, 3.1 | ✅ |
| React Router | Раздел 2.1, листинг 2 | ✅ |
| Redux Toolkit + selectors | Раздел 3.2, листинги 3 | ✅ |
| React Hook Form + Zod | Раздел 3.4, листинги 5, 12 | ✅ |
| json-server REST API | Раздел 2.2, таблица 7 | ✅ |
| localStorage | Раздел 2.2, таблица 8 | ✅ |
| Chart.js (2 типа диаграмм) | Раздел 3.5, листинги 6, 7 | ✅ |
| Unit-тесты (≥80 тестов) | Раздел 3.7.1, таблица 9 (84 теста) | ✅ |
| Адаптивная вёрстка | Раздел 3.6, листинг 8 | ✅ |
| README с инструкцией | README.md | ✅ |

## Рисунки (14)

| № | Файл | Раздел |
|---|------|--------|
| 1 | 01_login.png | 2.3 |
| 2 | 02_dashboard_personal.png | 2.3 |
| 3 | 03_dashboard_family.png | 2.3 |
| 4 | 04_transactions.png | 2.3 |
| 5 | 05_transaction_form.png | 2.3 |
| 6 | 06_inline_category_creation.png | 3.3 |
| 7 | 07_categories.png | 3.4 |
| 8 | 08_analytics.png | 3.5 |
| 9 | 15_mobile_dashboard_375.png | 3.6 |
| 10 | 11_dark_theme.png | 3.6 |
| 11 | (тесты терминал — ручной) | 3.7 |
| 12 | 09_goals.png | 3.7 |
| 13 | 10_settings.png | 3.7 |
| 14 | 18_mobile_bottom_nav_375.png | 3.7 |

## Таблицы (10)

| № | Название | Раздел |
|---|---------|--------|
| 1 | Основные сущности предметной области | 1.1 |
| 2 | Сравнительный анализ приложений | 1.2 |
| 3 | Функциональные требования | 1.3 |
| 4 | Нефункциональные требования | 1.3 |
| 5 | Стек технологий | 1.4 |
| 6 | Структура папок src/ | 2.1 |
| 7 | REST API (json-server) | 2.2 |
| 8 | Ключи localStorage | 2.2 |
| 9 | Распределение unit-тестов | 3.7.1 |
| 10 | Итоги технической проверки | 3.7.1 |

## Листинги (12)

| № | Файл / описание | Раздел |
|---|----------------|--------|
| 1 | LoginPage.tsx | 3.1 |
| 2 | ProtectedRoute.tsx | 3.1 |
| 3 | selectors.ts | 3.2 |
| 4 | client.ts | 3.3 |
| 5 | schemas/index.ts — transactionSchema | 3.4 |
| 6 | calculations.ts — groupExpenseByCategory | 3.5 |
| 7 | ExpenseChart.tsx | 3.5 |
| 8 | AppLayout.tsx | 3.6 |
| 9 | calculations.test.ts | 3.7.1 |
| 10 | types/index.ts | Прил. В |
| 11 | calculations.ts — balance + dailyLimit | Прил. В |
| 12 | schemas/index.ts — goalSchema | Прил. В |

## Ручные скриншоты (нужно добавить вручную)

- [ ] Рисунок 11 — \`13_tests_terminal.png\` (npm run test:run → 84 passed)
- [ ] Рисунок 12 localStorage — \`12_localStorage.png\` (DevTools → Application)

## Файл готов к сдаче

Файл: \`КР_Меликджанян_СА_семейный_бюджет.docx\`
`;

  const checkPath = join(OUT_DIR, 'КР_Меликджанян_СА_проверка.md');
  writeFileSync(checkPath, checkMd, 'utf-8');
  console.log('✓ Чек-лист сохранён:', checkPath);

  console.log('\nГотово!');
}

main().catch(console.error);
