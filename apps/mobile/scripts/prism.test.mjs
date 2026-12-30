import test from 'node:test';
import assert from 'node:assert/strict';
import { resolveMode, readMode, palettes } from '../src/components/palette.ts';
test('device changes apply only when following the system', () => {
  for (const device of ['dark', 'light']) {
    assert.equal(resolveMode(readMode(null), device), device);
    assert.equal(resolveMode(readMode('unknown'), device), device);
    for (const manual of ['dark', 'light'])
      assert.equal(resolveMode(readMode(manual), device), manual);
  }
});
function luminance(hex) {
  const linear = hex
    .slice(1)
    .match(/../g)
    .map((pair) => parseInt(pair, 16) / 255)
    .map((c) => (c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4));
  return linear[0] * 0.2126 + linear[1] * 0.7152 + linear[2] * 0.0722;
}
for (const [scheme, p] of Object.entries(palettes)) {
  test(scheme + ' text and actions meet 4.5:1 contrast', () => {
    function check(a, b) {
      const [low, high] = [luminance(a), luminance(b)].sort((x, y) => x - y);
      assert.ok((high + 0.05) / (low + 0.05) >= 4.5, a + ' on ' + b);
    }
    for (const text of [p.title, p.body, p.muted, p.accent, p.danger])
      for (const bg of [p.canvas, p.surface, p.soft]) check(text, bg);
    check(p.onAction, p.action);
  });
}
