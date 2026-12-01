// S07: Auf iPhone und iPad nie die Vollbild-Schnittstelle des Systems (sonst zeigt iOS „… ist im Vollbildmodus“),
// in der Store-App blendet das Muṣḥaf-Vollbild stattdessen die Statusleiste aus und beim Schließen wieder ein.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const app = readFileSync(new URL('../js/app.js', import.meta.url), 'utf8');

test('requestFullscreen nur hinter istApple, istApple erkennt auch die iOS-Hülle', () => {
  const stellen = app.split('\n').filter(z => /requestFullscreen|webkitRequestFullscreen|webkitEnterFullscreen/.test(z));
  assert.ok(stellen.length >= 1);
  for (const z of stellen) assert.match(z, /if \(!istApple\(\)\)/, z);
  assert.match(app, /const istApple = \(\) => globalThis\.Capacitor\?\.getPlatform\?\.\(\) === 'ios'/);
});

test('Vollbild blendet die Statusleiste aus und beim Schließen wieder ein', () => {
  assert.match(app, /requestFullscreen[^\n]*\n\s*statusleiste\(false\);/);
  assert.match(app, /classList\.remove\('im-vollbild'\); statusleiste\(true\);/);
});

test('statusleiste ruft das StatusBar-Plugin der Hülle', async () => {
  const rufe = [];
  globalThis.document = { documentElement: { classList: { add() {} }, dataset: {} } };
  globalThis.MutationObserver = class { observe() {} };
  globalThis.Capacitor = { isNativePlatform: () => true, Plugins: { StatusBar: {
    setStyle: async () => {}, hide: async o => { rufe.push(['hide', o.animation]); }, show: async o => { rufe.push(['show', o.animation]); } } } };
  try {
    const { statusleiste } = await import('../js/nativ.js?s07');
    statusleiste(false); statusleiste(true);
    assert.deepEqual(rufe, [['hide', 'FADE'], ['show', 'FADE']]);
  } finally { delete globalThis.Capacitor; delete globalThis.document; delete globalThis.MutationObserver; }
});
