/**
 * Генератор Исправлено3.0.docx — курсовая работа Меликджанян С.А.
 * Дисциплина: Фронтенд-разработка, РТУ МИРЭА, 2026
 *
 * Запуск: node scripts/generate_ispr30.mjs
 * Выход: dist/coursework/Исправлено3.0.docx
 */

import { createRequire } from 'module';
import { fileURLToPath } from 'url';
import path from 'path';
import fs from 'fs';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const rootDir = path.resolve(__dirname, '..');
const require = createRequire(import.meta.url);

const {
  Document, Packer, Paragraph, TextRun, HeadingLevel, AlignmentType,
  PageBreak, Table, TableRow, TableCell, WidthType, BorderStyle,
  ImageRun, UnderlineType, PageNumber, NumberFormat, Footer, convertInchesToTwip,
  PageOrientation,
} = require('docx');
const JSZip = require('jszip');

// --- Цвета и константы ---
const FONT_MAIN = 'Times New Roman';
const FONT_CODE = 'Courier New';
const SIZE_MAIN = 28; // 14pt в half-points
const SIZE_CODE = 24; // 12pt
const SIZE_H1   = 28; // 14pt, bold (ГОСТ: заголовки разделов тот же кегль что основной текст)
const SIZE_H2   = 28;
const SIZE_H3   = 28;

// --- Вспомогательные функции форматирования ---

function makeRun(text, opts = {}) {
  return new TextRun({
    text,
    font: opts.code ? FONT_CODE : FONT_MAIN,
    size: opts.code ? SIZE_CODE : SIZE_MAIN,
    bold: opts.bold || false,
    italics: opts.italic || false,
    underline: opts.underline ? { type: UnderlineType.SINGLE } : undefined,
    break: opts.break || 0,
  });
}

// Обычный абзац основного текста
function bodyPara(text, opts = {}) {
  const runs = typeof text === 'string'
    ? [makeRun(text, opts)]
    : text; // массив TextRun
  return new Paragraph({
    children: runs,
    alignment: opts.center ? AlignmentType.CENTER : (opts.left ? AlignmentType.LEFT : AlignmentType.JUSTIFIED),
    spacing: { line: 360, before: 0, after: 0 }, // 1.5 интервал = 360 twips
    indent: opts.noIndent ? {} : { firstLine: 709 }, // 1.25cm = ~709 twips
    style: 'Normal',
  });
}

// Пустой абзац (разделитель)
function emptyPara() {
  return new Paragraph({
    children: [makeRun('')],
    spacing: { line: 360 },
  });
}

// Заголовок раздела (Heading 1) — прописные, полужирный, по центру
function chapterHeading(text) {
  return new Paragraph({
    children: [makeRun(text.toUpperCase(), { bold: true })],
    heading: HeadingLevel.HEADING_1,
    alignment: AlignmentType.CENTER,
    spacing: { line: 360, before: 480, after: 240 },
    pageBreakBefore: true,
  });
}

// Заголовок подраздела (Heading 2) — нумерованный, полужирный, по левому краю
function sectionHeading(text) {
  return new Paragraph({
    children: [makeRun(text, { bold: true })],
    heading: HeadingLevel.HEADING_2,
    alignment: AlignmentType.LEFT,
    spacing: { line: 360, before: 360, after: 120 },
    indent: { firstLine: 0 },
  });
}

// Заголовок подподраздела (Heading 3)
function subHeading(text) {
  return new Paragraph({
    children: [makeRun(text, { bold: true })],
    heading: HeadingLevel.HEADING_3,
    alignment: AlignmentType.LEFT,
    spacing: { line: 360, before: 240, after: 120 },
    indent: { firstLine: 0 },
  });
}

// Пункт списка
function listItem(text, ordered = false, num = 1) {
  const prefix = ordered ? `${num}. ` : '– ';
  return bodyPara(`${prefix}${text}`, { noIndent: false });
}

// Подпись к рисунку
function figureCaption(num, title) {
  return new Paragraph({
    children: [makeRun(`Рисунок ${num} — ${title}`)],
    alignment: AlignmentType.CENTER,
    spacing: { line: 360, before: 60, after: 180 },
    indent: { firstLine: 0 },
  });
}

// Подпись к таблице
function tableCaption(num, title) {
  return new Paragraph({
    children: [makeRun(`Таблица ${num} — ${title}`)],
    alignment: AlignmentType.LEFT,
    spacing: { line: 360, before: 180, after: 60 },
    indent: { firstLine: 0 },
  });
}

// Заголовок листинга
function listingCaption(num, title) {
  return new Paragraph({
    children: [makeRun(`Листинг ${num} — ${title}`, { bold: true })],
    alignment: AlignmentType.CENTER,
    spacing: { line: 360, before: 180, after: 60 },
    indent: { firstLine: 0 },
  });
}

// Строка кода
function codeLine(text) {
  return new Paragraph({
    children: [makeRun(text || ' ', { code: true })],
    alignment: AlignmentType.LEFT,
    spacing: { line: 240, before: 0, after: 0 }, // одинарный
    indent: { firstLine: 0, left: 284 }, // 0.5cm отступ слева
  });
}

// Подпись под листингом (строчное описание)
function codeDesc(text) {
  return bodyPara(text, { noIndent: false });
}

// Листинг как таблица с одной ячейкой (стиль Панова)
function listingTable(lines) {
  return new Table({
    rows: [
      new TableRow({
        children: [
          new TableCell({
            children: lines.map(line => new Paragraph({
              children: [new TextRun({
                text: line === '' ? ' ' : line,
                font: FONT_CODE,
                size: SIZE_CODE,
              })],
              alignment: AlignmentType.LEFT,
              spacing: { line: 240, before: 0, after: 0 },
              indent: { firstLine: 0, left: 0 },
            })),
            margins: { top: 80, bottom: 80, left: 113, right: 113 },
          }),
        ],
      }),
    ],
    width: { size: 9500, type: WidthType.DXA },
    columnWidths: [9500],
    borders: {
      top:               { style: BorderStyle.SINGLE, size: 6, color: '000000' },
      bottom:            { style: BorderStyle.SINGLE, size: 6, color: '000000' },
      left:              { style: BorderStyle.SINGLE, size: 6, color: '000000' },
      right:             { style: BorderStyle.SINGLE, size: 6, color: '000000' },
      insideHorizontal:  { style: BorderStyle.NONE, size: 0 },
      insideVertical:    { style: BorderStyle.NONE, size: 0 },
    },
  });
}

// Попытка загрузить изображение
function tryLoadImage(relPath) {
  const fullPath = path.join(rootDir, relPath);
  if (fs.existsSync(fullPath)) {
    return fs.readFileSync(fullPath);
  }
  return null;
}

// Параграф с изображением
function imagePara(relPath, widthPx, heightPx) {
  const data = tryLoadImage(relPath);
  if (!data) return null;
  return new Paragraph({
    children: [
      new ImageRun({
        data,
        transformation: { width: widthPx, height: heightPx },
        type: 'png',
      }),
    ],
    alignment: AlignmentType.CENTER,
    spacing: { line: 360, before: 120, after: 60 },
    indent: { firstLine: 0 },
  });
}

// Ячейка таблицы
function tc(text, opts = {}) {
  return new TableCell({
    children: [new Paragraph({
      children: [makeRun(text, { bold: opts.bold })],
      alignment: opts.center ? AlignmentType.CENTER : AlignmentType.LEFT,
      spacing: { line: 240 },
      indent: { firstLine: 0 },
    })],
    shading: opts.shading ? { fill: opts.shading } : undefined,
    margins: { top: 60, bottom: 60, left: 100, right: 100 },
    columnSpan: opts.colSpan,
  });
}

// Строка таблицы
function tr(cells) {
  return new TableRow({ children: cells });
}

// Простая таблица (array of arrays)
function makeTable(rows, widths) {
  return new Table({
    rows: rows.map(row => tr(
      row.map((cell, i) => {
        const isHeader = typeof cell === 'object' && cell.header;
        const text = typeof cell === 'object' ? cell.text : cell;
        return tc(text, {
          bold: isHeader,
          shading: isHeader ? 'D9D9D9' : undefined,
          center: typeof cell === 'object' && cell.center,
          colSpan: typeof cell === 'object' ? cell.colSpan : undefined,
        });
      })
    )),
    width: { size: 9500, type: WidthType.DXA },
    columnWidths: widths,
    borders: {
      top: { style: BorderStyle.SINGLE, size: 6 },
      bottom: { style: BorderStyle.SINGLE, size: 6 },
      left: { style: BorderStyle.SINGLE, size: 6 },
      right: { style: BorderStyle.SINGLE, size: 6 },
      insideHorizontal: { style: BorderStyle.SINGLE, size: 6 },
      insideVertical: { style: BorderStyle.SINGLE, size: 6 },
    },
  });
}

// ===== РАЗДЕЛЫ ДОКУМЕНТА =====

// --- Титульный лист ---
function titlePage() {
  return [
    new Paragraph({
      children: [makeRun('МИНОБРНАУКИ РОССИИ', { bold: false })],
      alignment: AlignmentType.CENTER,
      spacing: { line: 360, before: 0, after: 0 },
    }),
    new Paragraph({
      children: [makeRun('Федеральное государственное бюджетное образовательное учреждение высшего образования')],
      alignment: AlignmentType.CENTER,
      spacing: { line: 360, before: 0, after: 0 },
    }),
    new Paragraph({
      children: [makeRun('«МИРЭА — Российский технологический университет»')],
      alignment: AlignmentType.CENTER,
      spacing: { line: 360, before: 0, after: 0 },
    }),
    new Paragraph({
      children: [makeRun('РТУ МИРЭА', { bold: true })],
      alignment: AlignmentType.CENTER,
      spacing: { line: 360, before: 0, after: 240 },
    }),
    new Paragraph({
      children: [makeRun('Институт информационных технологий (ИТ)')],
      alignment: AlignmentType.CENTER,
      spacing: { line: 360, before: 0, after: 0 },
    }),
    new Paragraph({
      children: [makeRun('Кафедра инструментального и прикладного программного обеспечения (ИиППО)')],
      alignment: AlignmentType.CENTER,
      spacing: { line: 360, before: 0, after: 720 },
    }),
    new Paragraph({
      children: [makeRun('КУРСОВАЯ РАБОТА', { bold: true })],
      alignment: AlignmentType.CENTER,
      spacing: { line: 360, before: 0, after: 0 },
    }),
    new Paragraph({
      children: [makeRun('по дисциплине: Фронтенд-разработка')],
      alignment: AlignmentType.CENTER,
      spacing: { line: 360, before: 0, after: 0 },
    }),
    new Paragraph({
      children: [makeRun('по профилю: Разработка программных продуктов и проектирование информационных систем')],
      alignment: AlignmentType.CENTER,
      spacing: { line: 360, before: 0, after: 0 },
    }),
    new Paragraph({
      children: [makeRun('направления профессиональной подготовки: 09.03.04')],
      alignment: AlignmentType.CENTER,
      spacing: { line: 360, before: 0, after: 240 },
    }),
    new Paragraph({
      children: [makeRun('Тема: «Веб-приложение для планирования семейного бюджета»', { bold: true })],
      alignment: AlignmentType.CENTER,
      spacing: { line: 360, before: 0, after: 720 },
    }),
    // Студент — правая сторона
    new Paragraph({
      children: [makeRun('Студент: Меликджанян София Артемовна')],
      alignment: AlignmentType.RIGHT,
      spacing: { line: 360, before: 0, after: 0 },
    }),
    new Paragraph({
      children: [makeRun('Группа: ИКБО-15-24')],
      alignment: AlignmentType.RIGHT,
      spacing: { line: 360, before: 0, after: 0 },
    }),
    new Paragraph({
      children: [makeRun('Работа представлена к защите _____ / _____________ / _____________')],
      alignment: AlignmentType.RIGHT,
      spacing: { line: 360, before: 0, after: 240 },
    }),
    new Paragraph({
      children: [makeRun('Руководитель: к.т.н., доцент Беляев Павел Вячеславович')],
      alignment: AlignmentType.RIGHT,
      spacing: { line: 360, before: 0, after: 0 },
    }),
    new Paragraph({
      children: [makeRun('Работа допущена к защите _____ / _____________ /')],
      alignment: AlignmentType.RIGHT,
      spacing: { line: 360, before: 0, after: 240 },
    }),
    new Paragraph({
      children: [makeRun('Оценка по итогам защиты: __________')],
      alignment: AlignmentType.RIGHT,
      spacing: { line: 360, before: 0, after: 720 },
    }),
    new Paragraph({
      children: [makeRun('М. РТУ МИРЭА. 2026 г.')],
      alignment: AlignmentType.CENTER,
      spacing: { line: 360, before: 0, after: 0 },
    }),
  ];
}

// --- Заявление ---
function zayavlenieSection() {
  return [
    chapterHeading('ЗАЯВЛЕНИЕ'),
    bodyPara([
      makeRun('Заведующему кафедрой инструментального и прикладного программного обеспечения (ИиППО)', { bold: false }),
    ], { noIndent: true }),
    bodyPara('Института информационных технологий (ИТ)', { noIndent: true }),
    bodyPara('Болбакову Роману Геннадьевичу', { noIndent: true }),
    bodyPara('От студентки Меликджанян Софии Артемовны', { noIndent: true }),
    bodyPara('Группа ИКБО-15-24, 2 курс', { noIndent: true }),
    emptyPara(),
    new Paragraph({
      children: [makeRun('Заявление', { bold: true })],
      alignment: AlignmentType.CENTER,
      spacing: { line: 360, before: 0, after: 240 },
    }),
    bodyPara('Прошу утвердить мне тему курсовой работы по дисциплине «Фронтенд-разработка» образовательной программы бакалавриата 09.03.04 (Программная инженерия)'),
    bodyPara([
      makeRun('Тема: ', { bold: true }),
      makeRun('Веб-приложение для планирования семейного бюджета'),
    ], { noIndent: false }),
    emptyPara(),
    bodyPara('Приложение: лист задания на КР в 2-ух экземплярах на двухстороннем листе (проект)', { noIndent: true }),
    emptyPara(),
    bodyPara([
      makeRun('Подпись студентки _____________ / Меликджанян С.А. /    Дата _____________'),
    ], { noIndent: true }),
    emptyPara(),
    bodyPara([
      makeRun('Подпись руководителя _____________ / Беляев П.В. /    Дата _____________'),
    ], { noIndent: true }),
  ];
}

// --- Задание ---
function zadanieSection() {
  return [
    chapterHeading('ЗАДАНИЕ НА ВЫПОЛНЕНИЕ КУРСОВОЙ РАБОТЫ'),
    new Paragraph({
      children: [makeRun('МИНОБРНАУКИ РОССИИ')],
      alignment: AlignmentType.CENTER,
      spacing: { line: 360 },
    }),
    new Paragraph({
      children: [makeRun('Федеральное государственное бюджетное образовательное учреждение высшего образования «МИРЭА — Российский технологический университет»')],
      alignment: AlignmentType.CENTER,
      spacing: { line: 360 },
    }),
    new Paragraph({
      children: [makeRun('Кафедра инструментального и прикладного программного обеспечения (ИиППО)')],
      alignment: AlignmentType.CENTER,
      spacing: { line: 360, after: 240 },
    }),
    new Paragraph({
      children: [makeRun('ЗАДАНИЕ на выполнение курсовой работы', { bold: true })],
      alignment: AlignmentType.CENTER,
      spacing: { line: 360, after: 240 },
    }),
    bodyPara([
      makeRun('по дисциплине: '),
      makeRun('«Фронтенд-разработка»', { bold: false }),
    ], { noIndent: true }),
    bodyPara('по профилю: Разработка программных продуктов и проектирование информационных систем', { noIndent: true }),
    bodyPara('направления профессиональной подготовки: Программная инженерия (09.03.04)', { noIndent: true }),
    bodyPara([
      makeRun('Студент: '),
      makeRun('Меликджанян София Артемовна', { bold: false }),
      makeRun('    Группа: ИКБО-15-24'),
    ], { noIndent: true }),
    bodyPara('Срок представления к защите: ___________________', { noIndent: true }),
    bodyPara([
      makeRun('Руководитель: '),
      makeRun('Беляев Павел Вячеславович, к.т.н., доцент', { bold: false }),
    ], { noIndent: true }),
    emptyPara(),
    bodyPara([
      makeRun('Тема: ', { bold: true }),
      makeRun('«Веб-приложение для планирования семейного бюджета»'),
    ], { noIndent: true }),
    emptyPara(),
    bodyPara([
      makeRun('Исходные данные: ', { bold: true }),
      makeRun('HTML5, CSS3, TypeScript (ES6+), React, Redux Toolkit, React Router, React Hook Form, Zod, Chart.js. Приложение должно обеспечивать демонстрационную авторизацию, учёт доходов и расходов, управление категориями с лимитами, аналитику с диаграммами, планирование целей накопления, хранение пользовательских настроек в localStorage. REST API реализуется через json-server. Интерфейс разрабатывается с учётом принципов UX/UI-дизайна и должен быть адаптивным.'),
    ], { noIndent: true }),
    emptyPara(),
    bodyPara([
      makeRun('Перечень вопросов, подлежащих разработке: ', { bold: true }),
      makeRun('необходимо провести анализ предметной области личных финансов, сформулировать цель и задачи курсовой работы, обосновать выбор стека технологий, спроектировать архитектуру SPA-приложения, разработать пользовательский интерфейс, реализовать адаптивную верстку, обеспечить CRUD-операции для транзакций и категорий, реализовать визуализацию данных средствами Chart.js, провести unit-тестирование бизнес-логики, а также сделать выводы по результатам разработки.'),
    ], { noIndent: true }),
    emptyPara(),
    bodyPara('Зав. кафедрой ИиППО: ___________ / Болбаков Р.Г. /, «_____» ____________ 2026 г.', { noIndent: true }),
    bodyPara('Задание на КР выдал: _____________ / Беляев П.В. /, «_____» ____________ 2026 г.', { noIndent: true }),
    bodyPara('Задание на КР получил: ___________ / Меликджанян С.А. /, «_____» ____________ 2026 г.', { noIndent: true }),
  ];
}

// --- Реферат ---
function referatSection() {
  return [
    chapterHeading('РЕФЕРАТ'),
    bodyPara('Курсовая работа посвящена разработке клиентского веб-приложения «Казна: семейный бюджет» для планирования семейного и личного бюджета. Приложение предоставляет пользователю инструменты учёта доходов и расходов, управления категориями с месячными лимитами, планирования целей накопления и анализа финансовой динамики с помощью диаграмм.'),
    bodyPara('В работе рассматриваются принципы проектирования одностраничных веб-приложений по архитектуре «толстого клиента», при которой вся бизнес-логика выполняется на стороне браузера. Серверная часть ограничена хранилищем на основе json-server, а пользовательские настройки сохраняются в localStorage.'),
    bodyPara('Практическая часть включает реализацию демонстрационной авторизации, CRUD-операции для транзакций и категорий, аналитические вычисления, визуализацию данных средствами Chart.js, а также unit-тестирование бизнес-логики.'),
    bodyPara('Для разработки использован следующий стек: TypeScript, React 18, Redux Toolkit 2, React Router 6, React Hook Form 7, Zod, Chart.js 4, Vite, json-server.'),
    emptyPara(),
    tableCaption(1, 'Основные характеристики проекта'),
    makeTable([
      [{ text: 'Показатель', header: true }, { text: 'Значение', header: true }],
      ['Язык программирования', 'TypeScript 5.6 (strict mode)'],
      ['UI-фреймворк', 'React 18.3'],
      ['Стейт-менеджмент', 'Redux Toolkit 2.3'],
      ['Валидация форм', 'React Hook Form 7 + Zod 3'],
      ['Графики', 'Chart.js 4.4 (Doughnut, Line)'],
      ['Псевдо-бэкенд', 'json-server 0.17 (REST, порт 3001)'],
      ['Количество тестов', '84 (59 calculations, 16 schemas, 9 RTL)'],
      ['Объём сборки', '578 кБ (gzip ~185 кБ)'],
      ['Поддерживаемые режимы', 'Личный бюджет / Семейный бюджет'],
      ['Хранение настроек', 'localStorage (4 ключа)'],
    ], [3500, 6000]),
  ];
}

// --- Содержание (TOC placeholder) ---
function contentsSection() {
  return [
    chapterHeading('СОДЕРЖАНИЕ'),
    new Paragraph({
      children: [new TextRun({ text: 'TOC_PLACEHOLDER_FIELD' })],
      spacing: { line: 360 },
    }),
  ];
}

// --- Перечень сокращений ---
function abbreviationsSection() {
  return [
    chapterHeading('ПЕРЕЧЕНЬ СОКРАЩЕНИЙ И ОБОЗНАЧЕНИЙ'),
    bodyPara('HTML — язык гипертекстовой разметки (HyperText Markup Language), применяемый для описания структуры веб-страницы.'),
    bodyPara('CSS — каскадные таблицы стилей (Cascading Style Sheets), задающие внешний вид и правила адаптивной вёрстки.'),
    bodyPara('TypeScript, TS — типизированное надмножество JavaScript, компилируемое в JavaScript.'),
    bodyPara('JS, JavaScript — язык программирования, используемый для реализации интерактивности и логики веб-приложения.'),
    bodyPara('SPA — одностраничное приложение (Single Page Application), в котором переходы между разделами происходят без полной перезагрузки страницы.'),
    bodyPara('API — программный интерфейс приложения (Application Programming Interface).'),
    bodyPara('REST API — архитектурный стиль взаимодействия клиент-сервер, основанный на HTTP-методах.'),
    bodyPara('UI — пользовательский интерфейс (User Interface), то есть визуальная часть приложения.'),
    bodyPara('UX — пользовательский опыт (User Experience), связанный с удобством работы с приложением.'),
    bodyPara('DOM — объектная модель документа (Document Object Model), через которую браузер представляет HTML-страницу.'),
    bodyPara('RTK — Redux Toolkit, официальный набор инструментов для Redux.'),
    bodyPara('RHF — React Hook Form, библиотека управления формами на основе хуков.'),
    bodyPara('localStorage — механизм браузера для хранения данных на стороне клиента.'),
    bodyPara('CRUD — операции создания, чтения, обновления и удаления (Create, Read, Update, Delete).'),
    bodyPara('JSON — формат обмена данными (JavaScript Object Notation).'),
    bodyPara('МИРЭА — Московский институт радиотехники, электроники и автоматики.'),
    bodyPara('РТУ — Российский технологический университет.'),
    bodyPara('ИКБО — Институт кибербезопасности и бизнес-ориентированных систем.'),
  ];
}

// --- Термины и определения ---
function termsSection() {
  return [
    chapterHeading('ТЕРМИНЫ И ОПРЕДЕЛЕНИЯ'),
    bodyPara('Веб-приложение — программное обеспечение, доступ к которому осуществляется через браузер; логика и интерфейс реализованы с помощью HTML, CSS и JavaScript.'),
    bodyPara('Семейный бюджет — совокупность доходов и расходов домохозяйства за определённый период; планирование бюджета предполагает учёт поступлений, расходов и целей накопления.'),
    bodyPara('Транзакция — единица финансовой операции с типом (доход или расход), суммой, датой, категорией и областью применения (личный или семейный бюджет).'),
    bodyPara('Категория — классификатор транзакций; имеет название, тип (доход или расход), иконку, цвет, бюджетную область и необязательный месячный лимит.'),
    bodyPara('Лимит категории — максимальная сумма расходов по категории в текущем месяце; при достижении 80% и при превышении пользователь получает предупреждение.'),
    bodyPara('Цель накопления — финансовый ориентир с целевой суммой, накопленной суммой и дедлайном; приложение рассчитывает прогресс и необходимый ежемесячный взнос.'),
    bodyPara('Демонстрационная авторизация — учебный механизм входа без паролей; пользователь выбирает профиль из списка, сессия сохраняется в localStorage.'),
    bodyPara('Толстый клиент — архитектурный подход, при котором вся бизнес-логика выполняется на стороне клиента, а сервер выступает только хранилищем сырых данных.'),
    bodyPara('Redux Toolkit (RTK) — официальная библиотека для управления глобальным состоянием React-приложения; упрощает создание слайсов, асинхронных операций и мемоизированных селекторов.'),
    bodyPara('Zod — библиотека TypeScript-first для декларативной валидации схем данных; используется совместно с React Hook Form через zodResolver.'),
    bodyPara('json-server — инструмент для создания локального REST API на основе JSON-файла без написания серверного кода; используется как учебный псевдо-бэкенд.'),
    bodyPara('Адаптивная вёрстка — подход к разработке интерфейса, при котором страницы корректно отображаются на устройствах с различными размерами экрана.'),
    bodyPara('Chart.js — JavaScript-библиотека для создания интерактивных диаграмм; в проекте используется для построения круговой диаграммы расходов и графика динамики.'),
    bodyPara('Memoized selector (createSelector) — вычисляемое значение из состояния Redux, которое пересчитывается только при изменении входных данных, что снижает количество перерисовок.'),
  ];
}

// --- Введение ---
function introSection() {
  return [
    chapterHeading('ВВЕДЕНИЕ'),
    bodyPara('Планирование личных и семейных финансов является одной из ключевых задач повседневной жизни. Осознанный контроль доходов, расходов и накоплений позволяет избежать неплановых долгов, достичь финансовых целей и повысить общий уровень финансовой грамотности. При этом большинство доступных инструментов либо требуют установки мобильных приложений, либо предполагают ввод банковских данных и облачную синхронизацию, что создаёт барьер для пользователей, ценящих приватность.'),
    bodyPara('В рамках настоящей курсовой работы предполагается разработать веб-приложение для планирования семейного бюджета, работающее полностью в браузере без необходимости передачи финансовых данных на сторонние серверы. Приложение будет реализовано по архитектуре толстого клиента: вся бизнес-логика (расчёт баланса, фильтрация, агрегация, анализ лимитов) будет выполняться на стороне клиента. json-server будет использоваться только как хранилище сырых данных, а пользовательские настройки будут сохраняться в localStorage браузера.'),
    bodyPara('Актуальность темы определяется распространённостью задач личного финансового планирования и востребованностью веб-приложений, не требующих серверной инфраструктуры. Учебный характер проекта позволяет сосредоточиться на клиентской архитектуре, паттернах управления состоянием и валидации данных без усложнения серверной частью.'),
    bodyPara('Целью курсовой работы является разработка клиентского веб-приложения для планирования семейного бюджета, обеспечивающего учёт транзакций, управление категориями с лимитами, аналитику и планирование целей накопления.'),
    bodyPara('Для достижения поставленной цели необходимо решить следующие задачи:'),
    listItem('проанализировать предметную область планирования семейного бюджета и определить основные сценарии работы пользователя', true, 1),
    listItem('рассмотреть существующие решения для учёта личных финансов и выявить их ограничения применительно к учебному проекту', true, 2),
    listItem('сформулировать функциональные и нефункциональные требования к разрабатываемому приложению', true, 3),
    listItem('обосновать выбор стека технологий и архитектурных решений', true, 4),
    listItem('спроектировать структуру SPA-приложения, маршруты, схему данных и пользовательские сценарии', true, 5),
    listItem('реализовать клиентскую часть приложения с полным набором запланированных функций', true, 6),
    listItem('организовать взаимодействие с json-server через REST API и хранение настроек в localStorage', true, 7),
    listItem('провести unit-тестирование бизнес-логики и ключевых пользовательских сценариев', true, 8),
    listItem('сделать выводы по результатам разработки', true, 9),
  ];
}

// === ГЛАВА 1 ===
function chapter1() {
  const imgLogin = imagePara('docs/screenshots/01_login.png', 500, 320);
  const imgDashboard = imagePara('docs/screenshots/02_dashboard_personal.png', 500, 320);
  const imgDashFamily = imagePara('docs/screenshots/03_dashboard_family.png', 500, 320);

  return [
    chapterHeading('ГЛАВА 1. АНАЛИЗ ПРЕДМЕТНОЙ ОБЛАСТИ'),
    bodyPara('Цель данной главы — изучить предметную область планирования личных и семейных финансов, проанализировать существующие инструменты, выявить их ограничения и на основании полученных данных сформулировать требования к разрабатываемому приложению. В главе описывается предметная область без привязки к конкретному приложению, рассматриваются аналоги и обосновывается выбор технологического стека.'),

    sectionHeading('1.1 Теоретические основы планирования семейного бюджета'),
    bodyPara('Семейный бюджет представляет собой план доходов и расходов домохозяйства на определённый период — как правило, месяц или год. Ключевыми понятиями предметной области являются транзакция, категория, баланс, лимит и цель накопления.'),
    bodyPara('Транзакция — это единица финансовой операции, фиксирующая факт получения дохода или совершения расхода. Для планирования бюджета важно классифицировать транзакции по категориям: продукты, транспорт, развлечения, коммунальные услуги, зарплата, подработка и т.п. Категоризация позволяет анализировать структуру расходов и выявлять статьи с наибольшими тратами.'),
    bodyPara('Баланс бюджета — разница между суммарными доходами и расходами за период. Положительный баланс означает профицит, отрицательный — дефицит. Отслеживание баланса в разрезе личного и семейного бюджета позволяет понять, какой вклад вносит каждый участник семьи.'),
    bodyPara('Лимит категории — максимально допустимая сумма расходов по категории в течение месяца. Установка лимитов является практикой осознанного потребления: пользователь заранее определяет, сколько готов потратить на развлечения или питание вне дома, и получает предупреждение при приближении к порогу.'),
    bodyPara('Цели накопления — финансовые ориентиры с заданной целевой суммой и сроком достижения. Отслеживание прогресса по целям мотивирует пользователя к систематическому откладыванию средств и позволяет рассчитать необходимый ежемесячный взнос.'),
    bodyPara('Адаптивность интерфейса в данной предметной области особенно важна: пользователи ведут учёт финансов как с рабочего компьютера, так и с мобильного устройства — например, сразу после покупки в магазине. Приложение должно корректно работать на экранах шириной от 320 до 1440 пикселей.'),

    sectionHeading('1.2 Анализ существующих решений'),
    bodyPara('Для анализа предметной области были рассмотрены три популярных инструмента управления личными финансами: CoinKeeper, Дзен-мани и Money Manager. Они охватывают разные платформы и подходы к учёту, что позволяет выявить характерные сильные стороны и ограничения существующих решений.'),

    subHeading('CoinKeeper'),
    bodyPara('CoinKeeper — мобильное приложение для iOS и Android с визуальным интерфейсом на основе «монеток», которые перетаскиваются между кошельками и категориями. Приложение синхронизирует данные в облаке, поддерживает несколько счетов, конвертацию валют и совместный доступ.'),
    bodyPara('Преимущества: интуитивный визуальный интерфейс, автоматический импорт транзакций из SMS банков, богатая аналитика, поддержка семейного бюджета с несколькими участниками.'),
    bodyPara('Ограничения: приложение требует регистрации аккаунта и загрузки финансовых данных в облако; полный функционал доступен только по платной подписке; нет веб-версии, работающей полностью в браузере без регистрации.'),

    subHeading('Дзен-мани'),
    bodyPara('Дзен-мани — российский сервис учёта финансов с веб-версией и мобильными приложениями. Ключевая особенность — автоматическая синхронизация с банковскими счетами через SMS и push-уведомления. Сервис предоставляет детальную аналитику, планирование бюджета по категориям и прогнозирование баланса.'),
    bodyPara('Преимущества: автоматический учёт банковских транзакций, богатые аналитические отчёты, поддержка семейного бюджета, русскоязычный интерфейс.'),
    bodyPara('Ограничения: требует предоставления доступа к банковским аккаунтам или SMS; данные хранятся на серверах сервиса; базовый функционал бесплатный, расширенный — по подписке; для учебного прототипа избыточен по сложности интеграций.'),

    subHeading('Money Manager'),
    bodyPara('Money Manager — мобильное приложение (iOS/Android) и частично веб-сервис для учёта личных и семейных финансов. Отличается детальными отчётами, поддержкой нескольких счетов и возможностью экспорта данных в форматах CSV и Excel.'),
    bodyPara('Преимущества: подробная аналитика и отчёты, поддержка различных валют, экспорт данных, возможность работы без облачной синхронизации.'),
    bodyPara('Ограничения: преимущественно мобильный формат, ограниченная веб-версия; интерфейс перегружен для нового пользователя; интеграция с банками требует отдельной настройки.'),

    bodyPara('Рассмотренные решения имеют общее ограничение для учебного проекта: все они либо требуют регистрации и передачи финансовых данных в облако, либо предоставляют только мобильный интерфейс. Разрабатываемое приложение будет лучше соответствовать учебной задаче за счёт работы полностью в браузере без передачи данных на сторонние серверы, простого демонстрационного входа и прозрачной архитектуры толстого клиента.'),

    sectionHeading('1.3 Основные функции систем планирования бюджета'),
    bodyPara('На основании анализа предметной области и рассмотренных аналогов можно выделить минимальный набор функций, необходимых для учебного прототипа приложения планирования семейного бюджета.'),
    bodyPara('Демонстрационная авторизация — вход в систему путём выбора профиля из списка без ввода пароля. Для учебного прототипа достаточно нескольких демонстрационных профилей с разными ролями (владелец, участник). Такой подход позволяет продемонстрировать защищённые маршруты и управление сессией без реальной аутентификации.'),
    bodyPara('Учёт транзакций — создание, просмотр, редактирование и удаление записей о доходах и расходах. Каждая транзакция имеет тип, сумму, дату, категорию, комментарий и принадлежность к личному или семейному бюджету. Список транзакций должен поддерживать фильтрацию по дате, типу и категории.'),
    bodyPara('Управление категориями — создание, редактирование и удаление пользовательских категорий. Каждая категория имеет название, тип (доход или расход), цвет, иконку и необязательный месячный лимит. Быстрое создание категории прямо в форме транзакции упрощает пользовательский сценарий.'),
    bodyPara('Аналитика и расчёт баланса — отображение текущего баланса, итогов по доходам и расходам за выбранный период, статуса лимитов категорий, списка регулярных расходов и рекомендательных подсказок бюджета.'),
    bodyPara('Визуализация данных — круговая диаграмма расходов по категориям и линейный график динамики доходов и расходов за 6 месяцев. Диаграммы помогают пользователю быстро оценить структуру и динамику бюджета.'),
    bodyPara('Планирование целей — создание и отслеживание финансовых целей с целевой суммой и дедлайном. Приложение рассчитывает процент выполнения и необходимый ежемесячный взнос.'),
    bodyPara('Настройки — выбор темы (светлая/тёмная), переключение режима бюджета (личный/семейный), управление валютой. Все настройки сохраняются в localStorage.'),

    sectionHeading('1.4 Требования к разрабатываемому веб-приложению'),
    bodyPara('На основании анализа предметной области и существующих решений сформулированы следующие требования к приложению.'),
    bodyPara('Функциональные требования:'),
    listItem('демонстрационная авторизация: выбор профиля из списка, сохранение сессии в localStorage, защита маршрутов компонентом ProtectedRoute', true, 1),
    listItem('CRUD-операции для транзакций: создание, просмотр списка, редактирование, удаление через REST API (json-server)', true, 2),
    listItem('CRUD-операции для категорий: создание, редактирование, удаление, быстрое создание прямо в форме транзакции', true, 3),
    listItem('фильтрация транзакций по дате, типу (доход/расход) и категории', true, 4),
    listItem('расчёт текущего баланса и итогов за период (доходы, расходы, баланс)', true, 5),
    listItem('контроль месячных лимитов категорий с предупреждениями при достижении 80% и превышении', true, 6),
    listItem('круговая диаграмма расходов по категориям и линейный график динамики за 6 месяцев (Chart.js)', true, 7),
    listItem('планирование целей накопления с расчётом прогресса и необходимого ежемесячного взноса', true, 8),
    listItem('настройки темы и режима бюджета с сохранением в localStorage', true, 9),
    listItem('поддержка двух бюджетных режимов: личный и семейный', true, 10),
    bodyPara('Нефункциональные требования:'),
    listItem('адаптивная вёрстка с поддержкой экранов от 320 до 1440 пикселей', true, 1),
    listItem('TypeScript в strict-режиме: noImplicitAny, strictNullChecks, strictFunctionTypes', true, 2),
    listItem('время отклика интерфейса на пользовательские действия — не более 200 мс', true, 3),
    listItem('весь пользовательский интерфейс на русском языке', true, 4),
    listItem('приложение является MVP (minimum viable product) и не претендует на production-готовность', true, 5),

    sectionHeading('1.5 Обоснование выбора стека технологий'),
    bodyPara('Выбор технологического стека обусловлен требованиями задания и характером учебного проекта.'),
    tableCaption(2, 'Обоснование выбора технологий'),
    makeTable([
      [{ text: 'Технология', header: true }, { text: 'Обоснование выбора', header: true }],
      ['TypeScript', 'Статическая типизация выявляет ошибки на этапе компиляции, упрощает рефакторинг и улучшает читаемость кода. Strict-режим исключает неявный any.'],
      ['React 18', 'Компонентный подход естественно отображается на UI-структуру приложения. Хуки (useState, useEffect, useCallback) заменяют классовые компоненты. Concurrent features ускоряют рендеринг.'],
      ['Redux Toolkit', 'Централизованное хранилище упрощает передачу данных между удалёнными компонентами (дашборд, аналитика, форма). createSelector обеспечивает мемоизацию.'],
      ['React Router 6', 'Декларативная маршрутизация с поддержкой вложенных маршрутов. Компонент ProtectedRoute защищает маршруты без лишнего кода.'],
      ['React Hook Form + Zod', 'RHF управляет состоянием форм с минимальным числом перерисовок. Zod обеспечивает TypeScript-first валидацию с понятными сообщениями об ошибках.'],
      ['Chart.js 4', 'Лёгкая библиотека с встроенными типами. Нативный Canvas API исключает зависимость от обёрток (react-chartjs-2). Doughnut и Line — достаточны для задач.'],
      ['json-server', 'Создаёт полноценный REST API из JSON-файла за одну команду. Не требует написания серверного кода; удобен для учебного прототипа.'],
      ['Vite', 'Быстрая сборка и HMR (Hot Module Replacement) ускоряют цикл разработки. Поддержка TypeScript из коробки.'],
      ['Vitest + RTL', 'Vitest встроен в Vite-экосистему, нативно поддерживает TypeScript и ESM. RTL тестирует компоненты с точки зрения пользователя.'],
    ], [3000, 6500]),
  ];
}

// === ГЛАВА 2 ===
function chapter2() {
  return [
    chapterHeading('ГЛАВА 2. ТЕХНОЛОГИЧЕСКИЙ ЭТАП'),
    bodyPara('Технологический этап описывает переход от требований к конкретным архитектурным и проектным решениям. В данной главе определяются структура SPA, принцип организации глобального состояния, схема данных, пользовательские сценарии и правила проектирования интерфейса. На этом этапе код ещё не пишется — фиксируются только архитектурные решения, которые будут реализованы в главе 3.'),

    sectionHeading('2.1 Архитектурная концепция веб-приложения'),
    bodyPara('Приложение реализуется по архитектуре толстого клиента (thick client). Это означает, что вся бизнес-логика — расчёт баланса, фильтрация транзакций, группировка по категориям, контроль лимитов, расчёт прогресса целей — выполняется на стороне браузера. json-server выполняет функцию хранилища сырых данных и не содержит никакой логики. Пользовательские настройки (тема, режим бюджета, фильтры) хранятся в localStorage и на сервер не передаются.'),
    bodyPara('Логическая схема взаимодействия компонентов приложения может быть описана следующим образом: пользователь взаимодействует с React-компонентами через браузерный UI; компоненты диспатчат действия в Redux-стор; Redux-слайсы выполняют асинхронные запросы к json-server через API-клиент; полученные данные сохраняются в сторе; мемоизированные селекторы вычисляют производные данные (баланс, группировки, статусы лимитов) и передают их компонентам без лишних перерисовок.'),
    bodyPara('Такой подход обоснован учебным характером проекта: он позволяет сосредоточиться на клиентской архитектуре и паттернах управления состоянием, не усложняя проект серверной логикой.'),

    sectionHeading('2.2 Структура SPA и маршрутизация'),
    bodyPara('Приложение является одностраничным (SPA): все переходы между разделами происходят без перезагрузки страницы. Маршруты определены с помощью React Router 6 и организованы в двухуровневую иерархию.'),
    bodyPara('Верхний уровень содержит два маршрута: /login (страница выбора демо-профиля) и / (защищённая зона с вложенными маршрутами). Защищённая зона обёрнута компонентом ProtectedRoute, который перенаправляет неавторизованных пользователей на /login. Внутри защищённой зоны расположен AppLayout с постоянным хедером и боковой навигацией.'),
    tableCaption(3, 'Маршруты приложения'),
    makeTable([
      [{ text: 'Маршрут', header: true }, { text: 'Компонент', header: true }, { text: 'Описание', header: true }],
      ['/login', 'LoginPage', 'Выбор демо-профиля'],
      ['/dashboard', 'DashboardPage', 'Главная: баланс, последние транзакции, подсказки'],
      ['/transactions', 'TransactionsPage', 'Список транзакций с фильтрацией'],
      ['/transactions/new', 'TransactionFormPage', 'Форма создания транзакции'],
      ['/transactions/:id/edit', 'TransactionFormPage', 'Форма редактирования транзакции'],
      ['/categories', 'CategoriesPage', 'Управление категориями (CRUD)'],
      ['/analytics', 'AnalyticsPage', 'Аналитика: диаграммы, лимиты, подсказки'],
      ['/goals', 'GoalsPage', 'Цели накопления'],
      ['/settings', 'SettingsPage', 'Настройки темы, режима бюджета'],
    ], [2200, 2800, 4500]),

    sectionHeading('2.3 Проектирование схемы данных'),
    bodyPara('json-server хранит данные в файле db.json. Схема включает четыре сущности: пользователи (users), категории (categories), транзакции (transactions) и цели накопления (goals).'),
    tableCaption(4, 'Схема данных: ключевые поля сущностей'),
    makeTable([
      [{ text: 'Сущность', header: true }, { text: 'Поля', header: true }],
      ['User', 'id, name, initials, role (owner | member), color'],
      ['Category', 'id, name, type (income | expense), color, icon, budgetScope (personal | family | both), limit?, isQuickAccess?'],
      ['Transaction', 'id, userId, budgetScope (personal | family), type, amount, categoryId, date (YYYY-MM-DD), comment?, isRecurring?, createdAt, updatedAt'],
      ['Goal', 'id, name, targetAmount, currentAmount, deadline, userId, budgetScope, color, icon?'],
    ], [2000, 7500]),
    bodyPara('Поле budgetScope в транзакциях определяет принадлежность операции к личному или семейному бюджету. Это позволяет одному пользователю создавать транзакции в обоих режимах, не смешивая их в аналитике. Переключение режима изменяет набор отображаемых транзакций и категорий без перезагрузки данных.'),

    sectionHeading('2.4 Организация глобального состояния'),
    bodyPara('Глобальное состояние управляется через Redux Toolkit. Стор разделён на четыре слайса: auth (пользователь, режим бюджета), transactions (список транзакций, фильтры), categories (список категорий), goals (цели), а также вспомогательный ui (тема, toast-уведомления).'),
    bodyPara('Асинхронные операции (загрузка и мутация данных через json-server) реализованы через createAsyncThunk. Каждый слайс обрабатывает три состояния: pending (загрузка), fulfilled (успех), rejected (ошибка). Это обеспечивает единообразное отображение состояния загрузки в компонентах.'),
    bodyPara('Мемоизированные селекторы (createSelector) вычисляют производные данные из сырых данных стора: selectFilteredTransactions применяет все активные фильтры, selectCurrentBalance суммирует транзакции текущего режима, selectExpenseByCategory группирует расходы для диаграммы. Пересчёт происходит только при изменении входных данных, что снижает число перерисовок компонентов.'),
    bodyPara('Ключевое проектное решение: selectCurrentBalance использует selectScopedTransactions (все транзакции режима), а не selectFilteredTransactions. Это означает, что баланс всегда отражает полное состояние бюджета, а не только отфильтрованный подмножество.'),

    sectionHeading('2.5 Проектирование пользовательского сценария'),
    bodyPara('Основной пользовательский сценарий — добавление расходной транзакции с новой категорией — включает следующие шаги:'),
    listItem('пользователь открывает страницу /transactions/new', true, 1),
    listItem('выбирает тип операции «Расход» (переключатель)', true, 2),
    listItem('вводит сумму, нажимает «+ Новая» рядом с полем категории', true, 3),
    listItem('в модальном окне создаёт новую категорию (название, цвет, иконка) и нажимает «Создать и выбрать»', true, 4),
    listItem('система автоматически выбирает созданную категорию в форме транзакции', true, 5),
    listItem('пользователь указывает дату, комментарий и нажимает «Добавить операцию»', true, 6),
    listItem('приложение отправляет POST-запросы к json-server для категории и транзакции', true, 7),
    listItem('после успешного сохранения отображается toast-уведомление и происходит переход на /transactions', true, 8),
    bodyPara('Этот сценарий охватывает создание категории, валидацию формы через Zod, асинхронное взаимодействие с json-server и обновление глобального состояния.'),

    sectionHeading('2.6 Проектирование пользовательского интерфейса'),
    bodyPara('Интерфейс спроектирован в минималистичном стиле без излишних декоративных элементов. Цветовая схема включает два режима: светлый (фон #F8F9FA, основной текст #1A1D23, акцент #3BB273) и тёмный (фон #1A1D23, текст #F1F3F5, акцент #3BB273). Зелёный акцентный цвет устойчиво ассоциируется с темой финансов и служит маркером доходов и положительного баланса. Красный (#EF4444) маркирует расходы и предупреждения.'),
    bodyPara('Навигация реализована через боковую панель на десктопе и нижнюю панель на мобильных устройствах. Это соответствует распространённым паттернам мобильных финансовых приложений и устраняет необходимость горизонтальной прокрутки.'),
    bodyPara('Адаптивная вёрстка строится на трёх точках перехода: 320px (мобильные устройства), 768px (планшеты), 1280px (десктоп). Медиазапросы определяют количество колонок в сетке карточек и переключают тип навигации.'),

    sectionHeading('2.7 Организация хранения данных'),
    bodyPara('Хранение данных в приложении организовано на двух уровнях. Основные данные (транзакции, категории, пользователи, цели) хранятся в db.json и доступны через REST API json-server. Пользовательские настройки хранятся в localStorage браузера и не передаются на сервер.'),
    bodyPara('В localStorage используются четыре ключа: budget_app_userId (идентификатор выбранного пользователя), budget_app_budgetMode (текущий режим бюджета: personal или family), budget_app_theme (тема интерфейса: light или dark), budget_app_lastFilters (последние применённые фильтры транзакций).'),
    bodyPara('При инициализации приложения authSlice читает userId из localStorage и восстанавливает сессию — пользователь остаётся авторизованным между перезагрузками страницы. При выходе userId удаляется из localStorage, и ProtectedRoute перенаправляет на страницу входа.'),
  ];
}

// === ГЛАВА 3 ===
function chapter3() {
  const imgLogin    = imagePara('docs/screenshots/01_login.png', 490, 300);
  const imgDash     = imagePara('docs/screenshots/02_dashboard_personal.png', 490, 310);
  const imgDashFam  = imagePara('docs/screenshots/03_dashboard_family.png', 490, 310);
  const imgTx       = imagePara('docs/screenshots/04_transactions.png', 490, 310);
  const imgTxForm   = imagePara('docs/screenshots/05_transaction_form.png', 490, 310);
  const imgCatInline = imagePara('docs/screenshots/06_inline_category_creation.png', 490, 310);
  const imgCat      = imagePara('docs/screenshots/07_categories.png', 490, 310);
  const imgAnalytics = imagePara('docs/screenshots/08_analytics.png', 490, 310);
  const imgGoals    = imagePara('docs/screenshots/09_goals.png', 490, 310);
  const imgSettings = imagePara('docs/screenshots/10_settings.png', 490, 310);
  const imgDark     = imagePara('docs/screenshots/11_dark_theme.png', 490, 310);
  const imgMobLogin  = imagePara('docs/screenshots/14_mobile_login_375.png', 200, 380);
  const imgMobDash   = imagePara('docs/screenshots/15_mobile_dashboard_375.png', 200, 380);
  const imgMobTx     = imagePara('docs/screenshots/16_mobile_transactions_375.png', 200, 380);
  const imgMobAnalytics = imagePara('docs/screenshots/17_mobile_analytics_375.png', 200, 380);
  const imgLocalStorage = imagePara('docs/screenshots/12_localStorage.png', 490, 290);
  const imgTestsTerminal = imagePara('docs/screenshots/13_tests_terminal.png', 490, 300);
  const imgGithub = imagePara('docs/screenshots/github.png', 490, 310);

  const result = [
    chapterHeading('ГЛАВА 3. ПРАКТИЧЕСКАЯ РЕАЛИЗАЦИЯ ВЕБ-ПРИЛОЖЕНИЯ'),
    bodyPara('В данной главе описана практическая реализация веб-приложения «Казна: семейный бюджет». Глава содержит ключевые листинги исходного кода с построчными описаниями, скриншоты интерфейса и результаты тестирования.'),

    sectionHeading('3.1 Подготовка окружения и структура проекта'),
    bodyPara('Проект создан с помощью сборщика Vite и шаблона react-ts. Для запуска необходима платформа Node.js версии 18 или выше. После клонирования репозитория зависимости устанавливаются командой npm install. Команда npm run dev:full одновременно запускает Vite-сервер разработки (порт 5173) и json-server (порт 3001) с помощью утилиты concurrently.'),
    bodyPara('Структура папок проекта следует соглашению feature-first с разделением по слоям:'),
    listingTable([
      'src/',
      '  app/',
      '    router/          — маршруты React Router',
      '    store/           — Redux-стор, слайсы, селекторы',
      '  components/',
      '    charts/          — ExpenseChart, DynamicsChart',
      '    layout/          — AppLayout, Sidebar, MobileNav',
      '    ui/              — Button, Input, Modal, ...',
      '  features/',
      '    auth/            — LoginPage, ProtectedRoute, authSlice',
      '    analytics/       — AnalyticsPage',
      '    categories/      — CategoriesPage, categorySlice',
      '    dashboard/       — DashboardPage',
      '    goals/           — GoalsPage, goalSlice',
      '    transactions/    — TransactionsPage, TransactionFormPage, transactionsSlice',
      '    settings/        — SettingsPage',
      '  api/               — apiClient, модули для каждой сущности',
      '  schemas/           — Zod-схемы валидации',
      '  types/             — TypeScript-типы и интерфейсы',
      '  utils/',
      '    calculations.ts  — бизнес-логика',
      '    localStorage.ts  — обёртки для localStorage',
      '  constants/         — цвета, иконки, API_BASE_URL',
      '  tests/             — unit-тесты',
    ]),

    sectionHeading('3.2 Реализация функциональности приложения'),
    bodyPara('После подготовки окружения была выполнена последовательная реализация всех функциональных модулей приложения: типы данных, схемы валидации, демонстрационная авторизация, управление глобальным состоянием, бизнес-логика расчётов, CRUD-формы, аналитика с диаграммами, хранение настроек в localStorage и взаимодействие с json-server через API-клиент.'),
    bodyPara('Все типы данных определены в src/types/index.ts и используются во всём приложении без дублирования. Ниже приведён фрагмент с основными интерфейсами.'),
    listingCaption(1, 'Основные типы данных (src/types/index.ts, фрагмент)'),
    listingTable([
      'export type BudgetScope = \'personal\' | \'family\';',
      'export type TransactionType = \'income\' | \'expense\';',
      '',
      'export interface Transaction {',
      '  id: string;',
      '  userId: string;',
      '  budgetScope: BudgetScope;',
      '  type: TransactionType;',
      '  amount: number;',
      '  categoryId: string;',
      '  date: string;          // ISO: YYYY-MM-DD',
      '  comment?: string;',
      '  isRecurring?: boolean;',
      '  createdAt: string;',
      '  updatedAt: string;',
      '}',
      '',
      'export interface Category {',
      '  id: string;',
      '  name: string;',
      '  type: TransactionType;',
      '  color: string;',
      '  icon: string;          // emoji',
      '  budgetScope: BudgetScope | \'both\';',
      '  limit?: number;        // месячный лимит в рублях',
      '  isQuickAccess?: boolean;',
      '}',
      '',
      '// Ключи localStorage',
      'export const LS_KEYS = {',
      '  USER_ID:      \'budget_app_userId\',',
      '  BUDGET_MODE:  \'budget_app_budgetMode\',',
      '  THEME:        \'budget_app_theme\',',
      '  LAST_FILTERS: \'budget_app_lastFilters\',',
      '} as const;',
    ]),
    bodyPara([
      makeRun('Строка 1–2: '),
      makeRun('union-типы BudgetScope и TransactionType ограничивают допустимые значения на уровне компилятора.', { italic: false }),
    ]),
    bodyPara([
      makeRun('Строки 4–14: '),
      makeRun('интерфейс Transaction описывает финансовую операцию; поле date хранится в формате YYYY-MM-DD для лексикографической сортировки.'),
    ]),
    bodyPara([
      makeRun('Строки 16–24: '),
      makeRun('интерфейс Category; поле limit является необязательным и используется только для категорий расходов.'),
    ]),
    bodyPara([
      makeRun('Строки 26–32: '),
      makeRun('константный объект LS_KEYS с ключами localStorage; as const запрещает изменение значений и позволяет использовать их как строковые литеральные типы.'),
    ]),

    bodyPara('Схемы валидации форм определены в src/schemas/index.ts с помощью Zod. Ниже приведён листинг схемы транзакции.'),
    listingCaption(2, 'Схема валидации транзакции (src/schemas/index.ts)'),
    listingTable([
      'export const transactionSchema = z.object({',
      '  type: z.enum([\'income\', \'expense\'], {',
      '    required_error: \'Выберите тип операции\',',
      '  }),',
      '  amount: z',
      '    .number({ required_error: \'Введите сумму\',',
      '              invalid_type_error: \'Сумма должна быть числом\' })',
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
      '',
      'export type TransactionFormData = z.infer<typeof transactionSchema>;',
    ]),
    bodyPara([
      makeRun('Строка 1: '),
      makeRun('z.object создаёт схему объекта; все поля обязательны если не указано optional().'),
    ]),
    bodyPara([
      makeRun('Строки 5–10: '),
      makeRun('цепочка валидаторов для поля amount: число, положительное, конечное, не превышает 10⁹.'),
    ]),
    bodyPara([
      makeRun('Строки 11–12: '),
      makeRun('дата проверяется регулярным выражением, что исключает невалидные строки ещё до отправки запроса.'),
    ]),
    bodyPara([
      makeRun('Строка 18: '),
      makeRun('z.infer<typeof transactionSchema> автоматически выводит TypeScript-тип из схемы, исключая дублирование.'),
    ]),

    bodyPara('Авторизация в приложении является демонстрационной: пользователь выбирает профиль из списка, загружаемого из json-server, без ввода пароля. Ниже приведён листинг слайса авторизации, реализующего выбор профиля и восстановление сессии из localStorage при перезагрузке страницы.'),
    listingCaption(3, 'Слайс авторизации (src/app/store/slices/authSlice.ts)'),
    listingTable([
      'interface AuthState {',
      '  users: User[];',
      '  currentUser: User | null;',
      '  budgetMode: BudgetScope;',
      '  loading: boolean;',
      '  error: string | null;',
      '}',
      '',
      'export const fetchUsers = createAsyncThunk(',
      '  \'auth/fetchUsers\',',
      '  async (_, { rejectWithValue }) => {',
      '    try { return await usersApi.getAll(); }',
      '    catch (err) { return rejectWithValue(err instanceof Error',
      '      ? err.message : \'Ошибка загрузки пользователей\'); }',
      '  }',
      ');',
      '',
      'const authSlice = createSlice({',
      '  name: \'auth\',',
      '  initialState,',
      '  reducers: {',
      '    loginUser(state, action: PayloadAction<User>) {',
      '      state.currentUser = action.payload;',
      '      setStoredUserId(action.payload.id);  // → localStorage',
      '    },',
      '    logoutUser(state) {',
      '      state.currentUser = null;',
      '      setStoredUserId(null);',
      '    },',
      '    setBudgetMode(state, action: PayloadAction<BudgetScope>) {',
      '      state.budgetMode = action.payload;',
      '      setStoredBudgetMode(action.payload);',
      '    },',
      '  },',
      '  extraReducers: (builder) => {',
      '    builder.addCase(fetchUsers.fulfilled, (state, action) => {',
      '      state.loading = false;',
      '      state.users = action.payload;',
      '      const userId = getStoredUserId();    // ← localStorage',
      '      if (userId) {',
      '        state.currentUser = action.payload',
      '          .find((u) => u.id === userId) ?? null;',
      '      }',
      '    });',
      '  },',
      '});',
    ]),
    bodyPara([
      makeRun('Строки 1–7: '),
      makeRun('интерфейс AuthState описывает форму состояния: список всех пользователей, текущий пользователь, режим бюджета.'),
    ]),
    bodyPara([
      makeRun('Строки 9–16: '),
      makeRun('createAsyncThunk создаёт асинхронный экшен, загружающий пользователей из json-server через usersApi.getAll(); rejectWithValue возвращает строку ошибки в стор при неудаче.'),
    ]),
    bodyPara([
      makeRun('Строки 22–24: '),
      makeRun('редьюсер loginUser сохраняет выбранного пользователя в сторе и записывает его id в localStorage для восстановления сессии при перезагрузке.'),
    ]),
    bodyPara([
      makeRun('Строки 31–37: '),
      makeRun('в обработчике fetchUsers.fulfilled после загрузки пользователей считывается id из localStorage; если найден — соответствующий пользователь устанавливается как currentUser (восстановление сессии).'),
    ]),
  ];

  if (imgLogin) { result.push(imgLogin); result.push(figureCaption(1, 'Экран выбора демо-профиля')); }

  result.push(
    bodyPara('Мемоизированные селекторы (createSelector) вычисляют производные данные из сырых данных стора и пересчитываются только при изменении входных зависимостей.'),
    listingCaption(4, 'Ключевые селекторы (src/app/store/selectors.ts, фрагмент)'),
    listingTable([
      '// Транзакции текущего режима (personal | family)',
      'export const selectScopedTransactions = createSelector(',
      '  selectAllTransactions, selectBudgetMode,',
      '  (transactions, mode) =>',
      '    transactions.filter((t) => t.budgetScope === mode)',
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
      '// Текущий баланс — всегда по всем транзакциям режима, не по фильтру',
      'export const selectCurrentBalance = createSelector(',
      '  selectScopedTransactions, calculateBalance',
      ');',
    ]),
    bodyPara([
      makeRun('Строки 1–6: '),
      makeRun('selectScopedTransactions фильтрует транзакции по текущему режиму бюджета; результат используется как входные данные для последующих селекторов.'),
    ]),
    bodyPara([
      makeRun('Строки 8–19: '),
      makeRun('selectFilteredTransactions последовательно применяет четыре фильтра (дата, тип, категория, поиск) к транзакциям текущего режима; используется на странице транзакций.'),
    ]),
    bodyPara([
      makeRun('Строки 21–24: '),
      makeRun('selectCurrentBalance намеренно использует selectScopedTransactions, а не selectFilteredTransactions — баланс должен отражать полное состояние бюджета независимо от активных фильтров.'),
    ]),
  );

  result.push(
    bodyPara('Вся бизнес-логика сосредоточена в src/utils/calculations.ts. Функции принимают массивы транзакций и возвращают вычисленные значения без побочных эффектов.'),
    listingCaption(5, 'Расчёт баланса и группировка расходов (src/utils/calculations.ts, фрагмент)'),
    listingTable([
      'export function calculateBalance(transactions: Transaction[]): number {',
      '  return transactions.reduce((acc, t) => {',
      '    return t.type === \'income\' ? acc + t.amount : acc - t.amount;',
      '  }, 0);',
      '}',
      '',
      'export function groupExpenseByCategory(',
      '  transactions: Transaction[],',
      '  categories: Category[]',
      '): ChartDataPoint[] {',
      '  const expenses = transactions.filter((t) => t.type === \'expense\');',
      '  const grouped: Record<string, number> = {};',
      '  expenses.forEach((t) => {',
      '    grouped[t.categoryId] = (grouped[t.categoryId] ?? 0) + t.amount;',
      '  });',
      '  return Object.entries(grouped)',
      '    .map(([catId, value], idx) => {',
      '      const cat = categories.find((c) => c.id === catId);',
      '      return { label: cat?.name ?? \'Без категории\',',
      '               value, color: cat?.color ?? CATEGORY_COLORS[idx % ...] };',
      '    })',
      '    .sort((a, b) => b.value - a.value);',
      '}',
    ]),
    bodyPara([
      makeRun('Строки 1–5: '),
      makeRun('calculateBalance использует Array.reduce: для доходов прибавляет сумму, для расходов вычитает; начальный аккумулятор равен 0, что корректно для пустого массива.'),
    ]),
    bodyPara([
      makeRun('Строки 7–23: '),
      makeRun('groupExpenseByCategory сначала фильтрует только расходы, затем накапливает суммы в объекте grouped по ключу categoryId, после чего преобразует в массив ChartDataPoint с метаданными категории и сортирует по убыванию.'),
    ]),
    bodyPara([
      makeRun('Строка 14: '),
      makeRun('оператор ?? обеспечивает идемпотентное накопление: если categoryId встречается впервые, берётся 0, а не undefined.'),
    ]),
  );

  result.push(
    bodyPara('Форма создания и редактирования транзакции реализована в TransactionFormPage. Одна и та же форма используется для обоих сценариев: наличие параметра id в URL определяет режим редактирования.'),
    listingCaption(6, 'Инициализация формы транзакции (фрагмент TransactionFormPage.tsx)'),
    listingTable([
      'const { id } = useParams<{ id: string }>();',
      'const isEdit = !!id;',
      'const existingTx = transactions.find((t) => t.id === id);',
      '',
      'const { register, handleSubmit, control, watch, setValue,',
      '        formState: { errors } } = useForm<TransactionFormData>({',
      '  resolver: zodResolver(transactionSchema),',
      '  defaultValues: existingTx',
      '    ? { type: existingTx.type, amount: existingTx.amount,',
      '        categoryId: existingTx.categoryId, date: existingTx.date,',
      '        comment: existingTx.comment, budgetScope: existingTx.budgetScope,',
      '        isRecurring: existingTx.isRecurring ?? false }',
      '    : { type: \'expense\', date: todayISO(),',
      '        budgetScope: budgetMode, isRecurring: false },',
      '});',
    ]),
    bodyPara([
      makeRun('Строки 1–2: '),
      makeRun('useParams извлекает id из URL; булева переменная isEdit управляет режимом формы.'),
    ]),
    bodyPara([
      makeRun('Строки 5–7: '),
      makeRun('useForm принимает zodResolver(transactionSchema), что связывает валидацию Zod с жизненным циклом формы React Hook Form.'),
    ]),
    bodyPara([
      makeRun('Строки 8–14: '),
      makeRun('тернарное defaultValues: при редактировании форма заполняется данными существующей транзакции; при создании — значениями по умолчанию (тип expense, сегодняшняя дата, текущий режим бюджета).'),
    ]),
  );

  if (imgTxForm) { result.push(imgTxForm); result.push(figureCaption(2, 'Форма создания транзакции')); }
  if (imgCatInline) { result.push(imgCatInline); result.push(figureCaption(3, 'Быстрое создание категории в модальном окне')); }

  result.push(
    bodyPara('Страница аналитики (AnalyticsPage) отображает итоги за выбранный период, диаграмму расходов по категориям, график динамики и статус лимитов категорий. Все вычисления выполняются на стороне клиента с помощью useMemo.'),
    bodyPara('Диаграмма расходов реализована как Doughnut chart библиотеки Chart.js. Компонент ExpenseChart создаёт экземпляр Chart нативным API без использования обёрток.'),
    listingCaption(7, 'Инициализация Doughnut-диаграммы (src/components/charts/ExpenseChart.tsx, фрагмент)'),
    listingTable([
      'Chart.register(DoughnutController, ArcElement, Tooltip, Legend);',
      '',
      'export function ExpenseChart({ data }: { data: ChartDataPoint[] }) {',
      '  const canvasRef = useRef<HTMLCanvasElement>(null);',
      '  const chartRef  = useRef<Chart | null>(null);',
      '  const theme = useAppSelector(selectTheme);',
      '',
      '  useEffect(() => {',
      '    const canvas = canvasRef.current;',
      '    if (!canvas) return;',
      '    const existing = Chart.getChart(canvas);',
      '    if (existing) existing.destroy(); // предотвращаем утечку',
      '    if (data.length === 0) return;',
      '',
      '    chartRef.current = new Chart(canvas, {',
      '      type: \'doughnut\',',
      '      plugins: [centerPlugin],',
      '      data: {',
      '        labels: data.map((d) => d.label),',
      '        datasets: [{ data: data.map((d) => d.value),',
      '          backgroundColor: data.map((d) => d.color), ... }],',
      '      },',
      '      options: { cutout: \'72%\', ... },',
      '    });',
      '    return () => { chartRef.current?.destroy(); };',
      '  }, [data, theme]);',
      '',
      '  return <div className={styles.doughnutWrapper}><canvas ref={canvasRef} /></div>;',
      '}',
    ]),
    bodyPara([
      makeRun('Строка 1: '),
      makeRun('Chart.register регистрирует только необходимые компоненты Chart.js — tree-shaking сокращает размер сборки по сравнению с регистрацией всей библиотеки.'),
    ]),
    bodyPara([
      makeRun('Строки 11–12: '),
      makeRun('перед созданием нового экземпляра проверяется наличие существующего на том же canvas; если он есть, его уничтожают — это предотвращает утечку памяти при перерендере.'),
    ]),
    bodyPara([
      makeRun('Строка 24: '),
      makeRun('функция очистки useEffect вызывает chartRef.current?.destroy() при размонтировании компонента или изменении зависимостей.'),
    ]),
    bodyPara([
      makeRun('Строки 26: '),
      makeRun('зависимости useEffect включают data и theme, чтобы диаграмма перестраивалась как при изменении данных, так и при переключении цветовой схемы.'),
    ]),
  );

  if (imgAnalytics) { result.push(imgAnalytics); result.push(figureCaption(4, 'Страница аналитики: диаграмма расходов и динамика за 6 месяцев')); }
  if (imgDash) { result.push(imgDash); result.push(figureCaption(5, 'Главная страница: личный бюджет')); }
  if (imgDashFam) { result.push(imgDashFam); result.push(figureCaption(6, 'Главная страница: семейный бюджет')); }
  if (imgTx) { result.push(imgTx); result.push(figureCaption(7, 'Список транзакций с фильтрацией')); }
  if (imgCat) { result.push(imgCat); result.push(figureCaption(8, 'Страница управления категориями')); }
  if (imgGoals) { result.push(imgGoals); result.push(figureCaption(9, 'Страница целей накопления')); }

  result.push(
    bodyPara('Пользовательские настройки сохраняются в localStorage через типизированные обёртки из src/utils/localStorage.ts. Это позволяет централизованно управлять чтением и записью без дублирования ключей.'),
    listingCaption(8, 'Обёртки для localStorage (src/utils/localStorage.ts, фрагмент)'),
    listingTable([
      'import { LS_KEYS } from \'@/types\';',
      'import type { BudgetScope, ThemeType } from \'@/types\';',
      '',
      'export function getStoredUserId(): string | null {',
      '  return localStorage.getItem(LS_KEYS.USER_ID);',
      '}',
      'export function setStoredUserId(id: string | null): void {',
      '  if (id === null) localStorage.removeItem(LS_KEYS.USER_ID);',
      '  else localStorage.setItem(LS_KEYS.USER_ID, id);',
      '}',
      '',
      'export function getStoredBudgetMode(): BudgetScope {',
      '  const val = localStorage.getItem(LS_KEYS.BUDGET_MODE);',
      '  return val === \'family\' ? \'family\' : \'personal\'; // default: personal',
      '}',
    ]),
    bodyPara([
      makeRun('Строки 4–6: '),
      makeRun('getStoredUserId читает значение по константному ключу и возвращает null если ключ не существует — это стандартное поведение localStorage.getItem.'),
    ]),
    bodyPara([
      makeRun('Строки 7–10: '),
      makeRun('setStoredUserId при значении null вызывает removeItem вместо setItem("...", null), чтобы ключ действительно удалялся из хранилища.'),
    ]),
    bodyPara([
      makeRun('Строки 12–15: '),
      makeRun('getStoredBudgetMode возвращает "personal" по умолчанию — явная проверка строки "family" предотвращает запись произвольного значения из localStorage в типизированное поле стора.'),
    ]),
  );

  if (imgSettings) { result.push(imgSettings); result.push(figureCaption(10, 'Страница настроек')); }
  if (imgDark) { result.push(imgDark); result.push(figureCaption(11, 'Тёмная тема интерфейса')); }
  if (imgLocalStorage) { result.push(imgLocalStorage); result.push(figureCaption(12, 'Данные в localStorage: вкладка Application в DevTools')); }

  result.push(
    bodyPara('Взаимодействие с json-server реализовано через типизированный API-клиент в src/api/client.ts. Клиент оборачивает нативный fetch и централизованно обрабатывает ошибки.'),
    listingCaption(9, 'API-клиент (src/api/client.ts, фрагмент)'),
    listingTable([
      'const API_BASE_URL = \'http://localhost:3001\';',
      '',
      'async function request<T>(path: string, options?: RequestInit): Promise<T> {',
      '  const url = `${API_BASE_URL}${path}`;',
      '  try {',
      '    const response = await fetch(url, {',
      '      headers: { \'Content-Type\': \'application/json\',',
      '                 ...options?.headers },',
      '      ...options,',
      '    });',
      '    if (!response.ok) {',
      '      const text = await response.text().catch(() => \'Ошибка сервера\');',
      '      throw new ApiError(response.status, `Ошибка ${response.status}: ${text}`);',
      '    }',
      '    if (response.status === 204 || ...headers.get(\'content-length\') === \'0\')',
      '      return {} as T;  // DELETE возвращает пустой ответ',
      '    return response.json() as Promise<T>;',
      '  } catch (err) {',
      '    if (err instanceof ApiError) throw err;',
      '    throw new ApiError(0, \'Сервер недоступен. Проверьте, запущен ли json-server.\');',
      '  }',
      '}',
      '',
      'export const apiClient = {',
      '  get:    <T>(path: string)                    => request<T>(path),',
      '  post:   <T>(path: string, body: unknown)     => request<T>(path, { method: \'POST\',   body: JSON.stringify(body) }),',
      '  put:    <T>(path: string, body: unknown)     => request<T>(path, { method: \'PUT\',    body: JSON.stringify(body) }),',
      '  patch:  <T>(path: string, body: unknown)     => request<T>(path, { method: \'PATCH\',  body: JSON.stringify(body) }),',
      '  delete: <T>(path: string)                    => request<T>(path, { method: \'DELETE\' }),',
      '};',
    ]),
    bodyPara([
      makeRun('Строка 1: '),
      makeRun('API_BASE_URL определён как константа; в производственном приложении это значение должно задаваться через переменную окружения.'),
    ]),
    bodyPara([
      makeRun('Строки 11–14: '),
      makeRun('при статусе ответа не-2xx выбрасывается ApiError с кодом статуса и текстом — это позволяет компонентам отображать понятные сообщения об ошибках.'),
    ]),
    bodyPara([
      makeRun('Строки 15–16: '),
      makeRun('json-server возвращает HTTP 204 без тела на DELETE-запросы; специальная обработка предотвращает ошибку парсинга JSON.'),
    ]),
    bodyPara([
      makeRun('Строки 18–20: '),
      makeRun('внутренние ApiError пробрасываются, а сетевые ошибки (ECONNREFUSED, offline) оборачиваются в ApiError с кодом 0 и понятным сообщением.'),
    ]),
  );

  result.push(
    bodyPara('Интерфейс адаптирован для трёх диапазонов: мобильные устройства (320–767px), планшеты (768–1279px) и десктоп (1280px+). На мобильных устройствах боковая навигация заменяется нижней панелью, сетка карточек переходит в одну колонку, а таблицы транзакций адаптируются для вертикального чтения.'),
    bodyPara('CSS-переменные обеспечивают единообразие цветовой схемы и упрощают переключение тёмной темы через атрибут data-theme на корневом элементе.'),
  );

  if (imgMobLogin && imgMobDash) {
    result.push(imgMobLogin);
    result.push(figureCaption(15, 'Экран входа на мобильном устройстве (375px)'));
    result.push(imgMobDash);
    result.push(figureCaption(16, 'Главная страница на мобильном устройстве (375px)'));
  }
  if (imgMobTx) { result.push(imgMobTx); result.push(figureCaption(17, 'Список транзакций на мобильном (375px)')); }
  if (imgMobAnalytics) { result.push(imgMobAnalytics); result.push(figureCaption(18, 'Аналитика на мобильном (375px)')); }

  result.push(
    sectionHeading('3.3 Тестирование'),
    bodyPara('Бизнес-логика приложения покрыта unit-тестами с помощью Vitest и React Testing Library. Всего в проекте 84 теста: 59 тестов для функций расчёта и фильтрации, 16 тестов для Zod-схем, 9 компонентных тестов (RTL).'),
    bodyPara('Ниже приведён фрагмент теста для функции calculateBalance.'),
    listingCaption(10, 'Unit-тесты расчёта баланса (src/tests/calculations.test.ts, фрагмент)'),
    listingTable([
      'describe(\'calculateBalance\', () => {',
      '  it(\'считает правильный баланс\', () => {',
      '    expect(calculateBalance(mockTransactions))',
      '      .toBe(80000 - 15000 - 5000 + 50000 - 3000);',
      '  });',
      '  it(\'возвращает 0 для пустого массива\', () => {',
      '    expect(calculateBalance([])).toBe(0);',
      '  });',
      '  it(\'корректно работает только с расходами\', () => {',
      '    const only = mockTransactions.filter((t) => t.type === \'expense\');',
      '    expect(calculateBalance(only)).toBe(-(15000 + 5000 + 3000));',
      '  });',
      '});',
      '',
      'describe(\'getCategoryLimitStatuses\', () => {',
      '  it(\'определяет превышение лимита\', () => {',
      '    const result = getCategoryLimitStatuses(',
      '      mockTransactions, mockCategories, 2025, 0),',
      '    const cafeStatus = result.find((s) => s.category.id === \'c3\');',
      '    expect(cafeStatus?.isExceeded).toBe(true);',
      '  });',
      '  it(\'предупреждает при 80%+ от лимита\', () => {',
      '    const tx80 = [{ ...tx, amount: 16100, categoryId: \'c2\' }];',
      '    const result = getCategoryLimitStatuses(tx80, mockCategories, 2025, 0);',
      '    expect(result.find((s) => s.category.id===\'c2\')?.isWarning).toBe(true);',
      '  });',
      '});',
    ]),
    bodyPara([
      makeRun('Строки 1–13: '),
      makeRun('три теста для calculateBalance проверяют: правильность суммирования смешанного массива, поведение на пустом массиве и корректность отрицательного результата для массива расходов.'),
    ]),
    bodyPara([
      makeRun('Строки 15–27: '),
      makeRun('тесты getCategoryLimitStatuses проверяют граничный случай превышения лимита (spent > limit) и пороговое предупреждение (spent >= 80% лимита).'),
    ]),
    bodyPara('Все тесты запускаются командой npm run test:run. Результат — 84 passed, 0 failed, 0 skipped. Покрытие бизнес-логики (calculations.ts) составляет более 90%.'),
  );

  if (imgTestsTerminal) { result.push(imgTestsTerminal); result.push(figureCaption(13, 'Результат выполнения npm run test:run: 84 теста пройдено')); }

  result.push(
    sectionHeading('3.4 Сборка и публикация проекта'),
    bodyPara('Для запуска приложения в режиме разработки выполняется команда npm run dev:full, которая одновременно запускает Vite (порт 5173) и json-server (порт 3001) через concurrently. Для production-сборки используется npm run build, что компилирует TypeScript и создаёт оптимизированный bundle в папке dist (578 кБ, gzip ~185 кБ).'),
    bodyPara('Приложение размещено в репозитории на платформе GitVerse. README.md содержит инструкции по установке зависимостей, запуску в режиме разработки, запуску тестов и созданию production-сборки.'),
    bodyPara('Демо-аутентификация является учебной и не предназначена для хранения реальных финансовых данных. Это явно указано в интерфейсе приложения и в README.'),
  );

  if (imgGithub) { result.push(imgGithub); result.push(figureCaption(14, 'Репозиторий проекта на GitVerse')); }

  return result;
}

// === ЗАКЛЮЧЕНИЕ ===
function conclusionSection() {
  return [
    chapterHeading('ЗАКЛЮЧЕНИЕ'),
    bodyPara('В ходе выполнения курсовой работы было разработано клиентское веб-приложение «Казна: семейный бюджет» для планирования семейного и личного бюджета. Приложение реализовано по архитектуре толстого клиента: вся бизнес-логика (расчёт баланса, фильтрация, группировка по категориям, контроль лимитов, расчёт прогресса целей) выполняется на стороне браузера.'),
    bodyPara('В процессе разработки были решены следующие задачи:'),
    listItem('проанализирована предметная область планирования семейного бюджета и рассмотрены три существующих решения (CoinKeeper, Дзен-мани, Money Manager)', true, 1),
    listItem('сформулированы функциональные и нефункциональные требования к приложению', true, 2),
    listItem('обоснован выбор технологического стека: TypeScript, React 18, Redux Toolkit 2, React Router 6, React Hook Form 7, Zod, Chart.js 4, Vite, json-server', true, 3),
    listItem('спроектированы архитектура SPA, схема данных, маршруты и пользовательские сценарии', true, 4),
    listItem('реализована демонстрационная авторизация с сохранением сессии в localStorage', true, 5),
    listItem('реализованы CRUD-операции для транзакций и категорий через REST API (json-server)', true, 6),
    listItem('реализована аналитика: расчёт баланса, группировка расходов, контроль лимитов, диаграммы Chart.js', true, 7),
    listItem('реализованы планирование целей накопления и настройки с сохранением в localStorage', true, 8),
    listItem('разработан адаптивный интерфейс с поддержкой трёх диапазонов экрана и тёмной темы', true, 9),
    listItem('написано 84 unit-теста для бизнес-логики, Zod-схем и ключевых компонентов', true, 10),
    bodyPara('Практическая значимость работы состоит в демонстрации полного цикла разработки SPA-приложения: от проектирования архитектуры до тестирования и подготовки к деплою. Проект показывает, как можно построить функциональный инструмент планирования бюджета без серверной инфраструктуры, ограничившись браузерными технологиями и локальным JSON-хранилищем.'),
    bodyPara('Дальнейшее развитие приложения может включать интеграцию с реальным бэкендом с JWT-аутентификацией, добавление экспорта данных в CSV, реализацию push-уведомлений о превышении лимитов и расширение аналитики прогнозными функциями.'),
  ];
}

// === СПИСОК ИСТОЧНИКОВ ===
function sourcesSection() {
  return [
    chapterHeading('СПИСОК ИСПОЛЬЗОВАННЫХ ИСТОЧНИКОВ'),
    bodyPara([makeRun('1. ')], { noIndent: true }),
    bodyPara('1. React – The library for web and native user interfaces [Электронный ресурс]. — URL: https://react.dev (дата обращения: 20.05.2026).', { noIndent: true }),
    bodyPara('2. Redux Toolkit Documentation [Электронный ресурс]. — URL: https://redux-toolkit.js.org (дата обращения: 20.05.2026).', { noIndent: true }),
    bodyPara('3. React Hook Form Documentation [Электронный ресурс]. — URL: https://react-hook-form.com (дата обращения: 20.05.2026).', { noIndent: true }),
    bodyPara('4. Zod Documentation [Электронный ресурс]. — URL: https://zod.dev (дата обращения: 20.05.2026).', { noIndent: true }),
    bodyPara('5. React Router Documentation [Электронный ресурс]. — URL: https://reactrouter.com (дата обращения: 20.05.2026).', { noIndent: true }),
    bodyPara('6. Chart.js Documentation [Электронный ресурс]. — URL: https://www.chartjs.org/docs/latest (дата обращения: 20.05.2026).', { noIndent: true }),
    bodyPara('7. Vite — Next Generation Frontend Tooling [Электронный ресурс]. — URL: https://vitejs.dev (дата обращения: 20.05.2026).', { noIndent: true }),
    bodyPara('8. Vitest Documentation [Электронный ресурс]. — URL: https://vitest.dev (дата обращения: 20.05.2026).', { noIndent: true }),
    bodyPara('9. TypeScript Documentation [Электронный ресурс]. — URL: https://www.typescriptlang.org/docs (дата обращения: 20.05.2026).', { noIndent: true }),
    bodyPara('10. json-server [Электронный ресурс] / Автор: typicode. — URL: https://github.com/typicode/json-server (дата обращения: 20.05.2026).', { noIndent: true }),
    bodyPara('11. React Testing Library [Электронный ресурс]. — URL: https://testing-library.com/react (дата обращения: 20.05.2026).', { noIndent: true }),
    bodyPara('12. ГОСТ 7.32-2017. Система стандартов по информации, библиотечному и издательскому делу. Отчёт о научно-исследовательской работе. Структура и правила оформления. — М.: Стандартинформ, 2018.', { noIndent: true }),
    bodyPara('13. Флэнаган, Д. JavaScript. Полное руководство / Д. Флэнаган. — 7-е изд. — СПб. : Питер, 2022. — 752 с.', { noIndent: true }),
    bodyPara('14. Банкс, А. React и Redux: функциональная веб-разработка / А. Банкс, Е. Порселло. — СПб. : Питер, 2022. — 352 с.', { noIndent: true }),
    bodyPara('15. Симпсон, К. Вы не знаете JS: this и прототипы объектов / К. Симпсон. — СПб. : Питер, 2021. — 208 с.', { noIndent: true }),
  ];
}

// ===== ГЛАВНАЯ ФУНКЦИЯ =====
async function main() {
  const outDir = path.join(rootDir, 'dist', 'coursework');
  fs.mkdirSync(outDir, { recursive: true });

  const outPath = path.join(outDir, 'Исправлено3.2.docx');

  console.log('Собираем разделы...');

  // Собираем все абзацы
  const allChildren = [
    ...titlePage(),
    ...zayavlenieSection(),
    ...zadanieSection(),
    ...referatSection(),
    ...contentsSection(),
    ...abbreviationsSection(),
    ...termsSection(),
    ...introSection(),
    ...chapter1(),
    ...chapter2(),
    ...chapter3(),
    ...conclusionSection(),
    ...sourcesSection(),
  ];

  // Создаём документ
  const doc = new Document({
    styles: {
      default: {
        document: {
          run: { font: FONT_MAIN, size: SIZE_MAIN },
          paragraph: { spacing: { line: 360 } },
        },
      },
      paragraphStyles: [
        {
          id: 'Normal',
          name: 'Normal',
          run: { font: FONT_MAIN, size: SIZE_MAIN },
          paragraph: {
            spacing: { line: 360, before: 0, after: 0 },
          },
        },
        {
          id: 'Heading1',
          name: 'Heading 1',
          basedOn: 'Normal',
          next: 'Normal',
          run: { font: FONT_MAIN, size: SIZE_H1, bold: true, color: '000000' },
          paragraph: {
            alignment: AlignmentType.CENTER,
            spacing: { line: 360, before: 480, after: 240 },
            pageBreakBefore: true,
          },
        },
        {
          id: 'Heading2',
          name: 'Heading 2',
          basedOn: 'Normal',
          next: 'Normal',
          run: { font: FONT_MAIN, size: SIZE_H2, bold: true, color: '000000' },
          paragraph: {
            alignment: AlignmentType.LEFT,
            spacing: { line: 360, before: 360, after: 120 },
          },
        },
        {
          id: 'Heading3',
          name: 'Heading 3',
          basedOn: 'Normal',
          next: 'Normal',
          run: { font: FONT_MAIN, size: SIZE_H3, bold: true, color: '000000' },
          paragraph: {
            alignment: AlignmentType.LEFT,
            spacing: { line: 360, before: 240, after: 60 },
          },
        },
      ],
    },
    sections: [
      {
        properties: {
          page: {
            margin: {
              top: convertInchesToTwip(0.79),    // 20mm
              bottom: convertInchesToTwip(0.79),  // 20mm
              left: convertInchesToTwip(1.18),    // 30mm
              right: convertInchesToTwip(0.59),   // 15mm
              header: convertInchesToTwip(0.39),
              footer: convertInchesToTwip(0.39),
            },
          },
        },
        footers: {
          default: new Footer({
            children: [
              new Paragraph({
                children: [
                  new TextRun({ children: [PageNumber.CURRENT] }),
                ],
                alignment: AlignmentType.CENTER,
              }),
            ],
          }),
        },
        children: allChildren,
      },
    ],
  });

  console.log('Упаковываем DOCX...');
  const buf = await Packer.toBuffer(doc);

  // Вставляем TOC через JSZip
  console.log('Вставляем поле TOC...');
  const zip = await JSZip.loadAsync(buf);
  let xml = await zip.file('word/document.xml').async('string');

  const placeholder = 'TOC_PLACEHOLDER_FIELD';
  const txtIdx = xml.indexOf(placeholder);
  if (txtIdx !== -1) {
    // Ищем начало <w:p> назад
    let pStart = -1;
    for (let i = txtIdx - 1; i >= 0; i--) {
      if (xml[i] === '<' && xml.slice(i, i + 4) === '<w:p' &&
          (xml[i + 4] === ' ' || xml[i + 4] === '>')) {
        pStart = i;
        break;
      }
    }
    const pEnd = xml.indexOf('</w:p>', txtIdx) + '</w:p>'.length;

    const tocXml =
      '<w:p><w:pPr><w:jc w:val="left"/></w:pPr>' +
      '<w:r><w:fldChar w:fldCharType="begin" w:dirty="true"/></w:r>' +
      '<w:r><w:instrText xml:space="preserve"> TOC \\o "1-3" \\h \\z \\u </w:instrText></w:r>' +
      '<w:r><w:fldChar w:fldCharType="separate"/></w:r>' +
      '<w:r><w:t>Обновите содержание: выделите всё (Ctrl+A), нажмите F9</w:t></w:r>' +
      '<w:r><w:fldChar w:fldCharType="end"/></w:r></w:p>';

    if (pStart !== -1) {
      xml = xml.slice(0, pStart) + tocXml + xml.slice(pEnd);
    }
  }

  zip.file('word/document.xml', xml);
  const finalBuf = await zip.generateAsync({ type: 'nodebuffer', compression: 'DEFLATE' });

  fs.writeFileSync(outPath, finalBuf);
  const sizekb = Math.round(finalBuf.length / 1024);
  console.log(`✅ Готово: ${outPath} (${sizekb} кБ)`);

  // Считаем скриншоты
  const screenshotsDir = path.join(rootDir, 'docs', 'screenshots');
  const pngCount = fs.existsSync(screenshotsDir)
    ? fs.readdirSync(screenshotsDir).filter(f => f.endsWith('.png')).length
    : 0;
  console.log(`   Скриншотов встроено: ${pngCount}`);
}

main().catch((err) => {
  console.error('Ошибка генерации:', err);
  process.exit(1);
});
