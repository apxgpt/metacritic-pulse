import test from 'node:test';
import assert from 'node:assert/strict';
import {
  formatLocaleTime,
  localizeSourceLabel,
  localizeWorkerLogMessage,
  localizeWorkerName,
  localizeWorkerSlot,
  UI_TRANSLATIONS,
} from './i18n.ts';

test('UI_TRANSLATIONS provides complete matching keys for ru and en', () => {
  const ruKeys = Object.keys(UI_TRANSLATIONS.ru).sort();
  const enKeys = Object.keys(UI_TRANSLATIONS.en).sort();
  assert.deepEqual(enKeys, ruKeys);

  for (const key of ruKeys) {
    const k = key as keyof typeof UI_TRANSLATIONS.ru;
    assert.ok(UI_TRANSLATIONS.ru[k].trim().length > 0, `Empty RU string for ${key}`);
    assert.ok(UI_TRANSLATIONS.en[k].trim().length > 0, `Empty EN string for ${key}`);
  }
});

test('formatLocaleTime handles null and valid ISO timestamps', () => {
  assert.equal(formatLocaleTime(null, 'ru'), '—');
  assert.equal(formatLocaleTime(null, 'en'), '—');
  const formattedRu = formatLocaleTime('2026-12-03T10:30:00.000Z', 'ru');
  const formattedEn = formatLocaleTime('2026-12-03T10:30:00.000Z', 'en');
  assert.ok(formattedRu.length >= 6);
  assert.ok(formattedEn.length >= 6);
});

test('worker monitor labels, tasks, source labels, and logs translate cleanly to English', () => {
  const slot = localizeWorkerSlot(
    {
      id: 'worker-1',
      name: 'Воркер #1',
      role: 'Metacritic + Отзывы',
      state: 'busy',
      currentTask: 'Сбор отзывов: Elden Ring',
      gameSlug: 'elden-ring',
      updatedAt: '2026-12-03T10:00:00.000Z',
    },
    'en'
  );
  assert.equal(slot.name, 'Worker #1');
  assert.equal(slot.role, 'Metacritic + Reviews');
  assert.equal(slot.currentTask, 'Collecting reviews: Elden Ring');

  assert.equal(localizeWorkerName('Планировщик', 'en'), 'Scheduler');
  assert.equal(localizeSourceLabel('SEE ALL New · стр. 2', 'en'), 'SEE ALL New · p. 2');
  assert.equal(
    localizeWorkerLogMessage('Добавлена игра «Elden Ring» (Metascore: 96, платформ: 3)', 'en'),
    'Added "Elden Ring" (Metascore: 96, platforms: 3)'
  );
  assert.equal(
    localizeWorkerLogMessage('Обход завершён: обработано 5 (новых: 5, обновлено: 0, ошибок: 0).', 'en'),
    'Crawl completed: processed 5 (new: 5, updated: 0, errors: 0).'
  );
});
