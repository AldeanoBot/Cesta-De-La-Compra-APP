import test from 'node:test';
import assert from 'node:assert/strict';
import {
  filterLanguages,
  formatTemplate,
  getMessages,
  SUPPORTED_LANGUAGES,
} from './i18n';

test('SUPPORTED_LANGUAGES prioritizes Spanish and English first', () => {
  assert.equal(SUPPORTED_LANGUAGES[0].code, 'es');
  assert.equal(SUPPORTED_LANGUAGES[1].code, 'en');
  assert.ok(SUPPORTED_LANGUAGES.length >= 8);
});

test('filterLanguages matches native, Spanish, English, and accent-insensitive queries', () => {
  const enHits = filterLanguages('ingles');
  assert.ok(enHits.some((l) => l.code === 'en'));

  const esHits = filterLanguages('espanol');
  assert.ok(esHits.some((l) => l.code === 'es'));

  const frHits = filterLanguages('frances');
  assert.ok(frHits.some((l) => l.code === 'fr'));

  assert.equal(filterLanguages('').length, SUPPORTED_LANGUAGES.length);
  assert.equal(filterLanguages('klingon').length, 0);
});

test('getMessages returns complete translated strings without Android tab keys', () => {
  const es = getMessages('es');
  const en = getMessages('en');
  assert.equal(es.nav.settings, 'Ajustes');
  assert.equal(en.nav.settings, 'Settings');
  assert.equal('android' in es.nav, false);
  assert.notEqual(es.onboarding.languageTitle, en.onboarding.languageTitle);

  for (const lang of SUPPORTED_LANGUAGES) {
    const msgs = getMessages(lang.code);
    assert.ok(msgs.onboarding.languageTitle.length > 0);
    assert.ok(msgs.settings.replayTutorial.length > 0);
    assert.ok(msgs.nav.list.length > 0);
    assert.ok(msgs.list.backToStores.length > 0);
    assert.ok(msgs.list.independentAccount.length > 0);
    assert.ok(msgs.list.totalPriceLabel.includes('{total}'));
  }
});

test('formatTemplate substitutes placeholders cleanly', () => {
  assert.equal(formatTemplate('Paso {current} de {total}', { current: 2, total: 6 }), 'Paso 2 de 6');
  assert.equal(
    formatTemplate(getMessages('es').list.totalPriceLabel, { total: '14,90 €' }),
    'Precio Total: 14,90 €'
  );
});

test('ES messages reflect scan rename, patatas placeholder, empty store start, and offer filters', () => {
  const es = getMessages('es');
  assert.equal(es.list.scanShort, 'Añadir mediante escaneo');
  assert.ok(es.list.addInStorePlaceholder.toLowerCase().includes('patatas'));
  assert.equal(es.offers.filterAllStores, 'Todos los supermercados');
  assert.equal(es.offers.filterMyStores, 'Solo mis sitios');
  assert.ok(es.offers.live247Badge.includes('24/7'));
});

