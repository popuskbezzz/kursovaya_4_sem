/**
 * Автоматический сбор скриншотов для курсовой работы «Казна: семейный бюджет».
 *
 * Требования перед запуском:
 *   npm start          — должен быть запущен (Vite :5173 + json-server :3001)
 *   npm run screenshots — запускает этот скрипт
 */

import { chromium } from 'playwright';
import { mkdirSync, writeFileSync } from 'fs';
import { join, dirname } from 'path';
import { fileURLToPath } from 'url';

const __dirname = dirname(fileURLToPath(import.meta.url));
const OUT = join(__dirname, '..', 'docs', 'screenshots');
const BASE = 'http://localhost:5173';
const DESKTOP = { width: 1280, height: 800 };
const MOBILE  = { width: 375, height: 812 };

mkdirSync(OUT, { recursive: true });

// ---------- helpers ----------

function shot(page, name) {
  const p = join(OUT, name);
  return page.screenshot({ path: p, fullPage: false }).then(() => {
    console.log('  ✓', name);
  });
}

async function waitText(page, text, timeout = 8000) {
  await page.waitForSelector(`text=${text}`, { timeout });
}

async function loginAs(page, userName = 'Алексей Морозов') {
  await page.goto(BASE + '/login');
  await waitText(page, userName);
  await page.click(`text=${userName}`);
  await page.waitForURL('**/dashboard', { timeout: 8000 });
  // Ждём загрузки данных (json-server delay 200ms + Redux dispatch)
  await waitText(page, 'Текущий баланс');
  await page.waitForTimeout(600);
}

// ---------- main ----------

(async () => {
  console.log('\n📸 Сбор скриншотов для КР «Казна: семейный бюджет»');
  console.log('   Выходная папка:', OUT);
  console.log('   Подключение к', BASE, '...\n');

  // Проверяем доступность приложения
  const check = await chromium.launch({ headless: true });
  const checkCtx = await check.newContext({ viewport: DESKTOP });
  const checkPage = await checkCtx.newPage();
  try {
    await checkPage.goto(BASE + '/login', { timeout: 5000 });
  } catch {
    console.error('❌  Приложение недоступно на', BASE);
    console.error('   Запустите npm start и повторите.');
    await check.close();
    process.exit(1);
  }
  await check.close();

  const browser = await chromium.launch({ headless: true });

  // ══════════════════════════════════════════
  //  DESKTOP  1280×800
  // ══════════════════════════════════════════
  console.log('── Desktop 1280×800 ──────────────────────');
  {
    const ctx  = await browser.newContext({ viewport: DESKTOP });
    const page = await ctx.newPage();

    // 01 — Страница входа
    await page.goto(BASE + '/login');
    await waitText(page, 'Алексей Морозов');
    await shot(page, '01_login.png');

    // Логин
    await loginAs(page, 'Алексей Морозов');

    // 02 — Dashboard личный
    await shot(page, '02_dashboard_personal.png');

    // 03 — Dashboard семейный
    // Кнопка «Семейный» в Header (aria-pressed)
    await page.click('button[aria-pressed="false"]:has-text("Семейный")');
    await page.waitForTimeout(500);
    await waitText(page, 'Текущий баланс');
    await shot(page, '03_dashboard_family.png');

    // Вернуть в личный режим для дальнейших скриншотов
    await page.click('button:has-text("Личный")');
    await page.waitForTimeout(400);

    // 04 — Список транзакций
    await page.goto(BASE + '/transactions');
    await page.waitForLoadState('networkidle');
    await page.waitForTimeout(400);
    await shot(page, '04_transactions.png');

    // 05 — Форма новой транзакции
    await page.goto(BASE + '/transactions/new');
    await waitText(page, 'Новая операция');
    await page.waitForTimeout(400);
    await shot(page, '05_transaction_form.png');

    // 06 — Inline создание категории (кнопка «+ Новая» в форме)
    await page.click('button[title="Создать новую категорию"]');
    await waitText(page, 'Новая категория');
    await page.waitForTimeout(300);
    await shot(page, '06_inline_category_creation.png');
    // Закрыть модалку через Escape
    await page.keyboard.press('Escape');
    await page.waitForTimeout(200);

    // 07 — Категории
    await page.goto(BASE + '/categories');
    await page.waitForLoadState('networkidle');
    await page.waitForTimeout(500);
    await shot(page, '07_categories.png');

    // 08 — Аналитика (с графиками Chart.js)
    await page.goto(BASE + '/analytics');
    await page.waitForLoadState('networkidle');
    // Ждём Canvas — Chart.js рисует асинхронно
    await page.waitForSelector('canvas', { timeout: 8000 });
    await page.waitForTimeout(1200);
    await shot(page, '08_analytics.png');

    // 09 — Цели накопления
    await page.goto(BASE + '/goals');
    await page.waitForLoadState('networkidle');
    await page.waitForTimeout(400);
    await shot(page, '09_goals.png');

    // 10 — Настройки
    await page.goto(BASE + '/settings');
    await waitText(page, 'Настройки');
    await page.waitForTimeout(300);
    await shot(page, '10_settings.png');

    // 11 — Тёмная тема: включить в настройках, снять /dashboard
    await page.click('button:has-text("🌙 Тёмная")');
    await page.waitForTimeout(400);
    await page.goto(BASE + '/dashboard');
    await waitText(page, 'Текущий баланс');
    await page.waitForTimeout(300);
    await shot(page, '11_dark_theme.png');

    // Вернуть светлую тему
    await page.goto(BASE + '/settings');
    await page.waitForTimeout(200);
    await page.click('button:has-text("☀ Светлая")');
    await page.waitForTimeout(300);

    await ctx.close();
  }

  // ══════════════════════════════════════════
  //  MOBILE  375×812
  // ══════════════════════════════════════════
  console.log('\n── Mobile 375×812 ────────────────────────');
  {
    const ctx  = await browser.newContext({ viewport: MOBILE });
    const page = await ctx.newPage();

    // 14 — Мобильный вход
    await page.goto(BASE + '/login');
    await waitText(page, 'Алексей Морозов');
    await shot(page, '14_mobile_login_375.png');

    // Логин
    await loginAs(page, 'Алексей Морозов');

    // 15 — Мобильный Dashboard
    await shot(page, '15_mobile_dashboard_375.png');

    // 16 — Мобильный список транзакций
    await page.goto(BASE + '/transactions');
    await page.waitForLoadState('networkidle');
    await page.waitForTimeout(400);
    await shot(page, '16_mobile_transactions_375.png');

    // 17 — Мобильная аналитика
    await page.goto(BASE + '/analytics');
    await page.waitForLoadState('networkidle');
    await page.waitForSelector('canvas', { timeout: 8000 });
    await page.waitForTimeout(1200);
    await shot(page, '17_mobile_analytics_375.png');

    // 18 — Нижняя навигация (BottomNav) — Dashboard с акцентом на низ страницы
    await page.goto(BASE + '/dashboard');
    await waitText(page, 'Текущий баланс');
    await page.waitForTimeout(400);
    // Скриншот нижней части страницы через прокрутку вниз
    await page.evaluate(() => window.scrollTo(0, document.body.scrollHeight));
    await page.waitForTimeout(200);
    await shot(page, '18_mobile_bottom_nav_375.png');

    await ctx.close();
  }

  await browser.close();

  // ══════════════════════════════════════════
  //  ИНСТРУКЦИИ для ручных скриншотов
  // ══════════════════════════════════════════
  writeFileSync(
    join(OUT, '12_localStorage_MANUAL.txt'),
    [
      'РУЧНОЙ СКРИНШОТ: localStorage в DevTools',
      '',
      'Шаги:',
      '1. Откройте http://localhost:5173 в Chrome/Edge',
      '2. Войдите как Алексей Морозов',
      '3. Нажмите F12 → вкладка Application',
      '4. В левой панели: Storage → Local Storage → http://localhost:5173',
      '5. Убедитесь что видны ключи:',
      '   budget_app_userId',
      '   budget_app_budgetMode',
      '   budget_app_theme',
      '   budget_app_currency',
      '   budget_app_lastFilters',
      '6. Сделайте скриншот и сохраните как 12_localStorage.png',
    ].join('\n')
  );

  writeFileSync(
    join(OUT, '13_tests_terminal_MANUAL.txt'),
    [
      'РУЧНОЙ СКРИНШОТ: Вывод тестов в терминале',
      '',
      'Шаги:',
      '1. Откройте терминал в папке проекта',
      '2. Выполните: npm run test:run',
      '3. Дождитесь вывода "84 passed"',
      '4. Сделайте скриншот терминала (включая строку "Test Files 3 passed")',
      '5. Сохраните как 13_tests_terminal.png',
    ].join('\n')
  );

  console.log('\n✅ Автоматические скриншоты сохранены в', OUT);
  console.log('\n📋 Ручные скриншоты (инструкции в docs/screenshots/):');
  console.log('   12_localStorage.png      — DevTools → Application → Local Storage');
  console.log('   13_tests_terminal.png    — npm run test:run → 84 passed');
  console.log('\nГотово!\n');
})();
