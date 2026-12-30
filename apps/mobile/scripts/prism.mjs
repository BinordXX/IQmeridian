import { Buffer } from 'node:buffer';
import { createRequire } from 'node:module';
import { writeFile } from 'node:fs/promises';

// Use the workspace's existing Next image toolchain only when regenerating artwork.
const require = createRequire(
  new URL('../../web/package.json', import.meta.url)
);
const sharp = require(
  require.resolve('sharp', { paths: [require.resolve('next/package.json')] })
);
const folder = new URL('../assets/prism/', import.meta.url);
const ink = '#061326';
const cyan = '#00CDEA';
const star = 'M120 21L130 94L168 104L130 114L120 187L110 114L72 104L110 94Z';
const shell = 'M108 0L31 38L0 104L31 170L108 208L74 146L52 104L74 62Z';
const facets = [
  ['31,38 108,0 74,62', '#073682', '#1666C9'],
  ['31,38 108,0 63,39', '#071E52', '#104AA4'],
  ['31,38 74,62 52,104', '#005CC4', '#0086F0'],
  ['31,38 52,104 0,104', '#009BCD', '#00B8EB'],
  ['31,38 18,66 52,104', '#0076BC', '#0095D3'],
  ['0,104 52,91 34,129', '#00EFEA', '#00FFF0'],
  ['52,91 52,104 74,146 34,129', '#00B3C4', '#00CDDB'],
  ['0,104 34,129 31,170', '#006AD4', '#007BE8'],
  ['31,170 34,129 74,146', '#0643A4', '#0A55C5'],
  ['31,170 74,146 108,208', '#05265C', '#103C96'],
  ['31,170 64,164 108,208', '#061B4C', '#1260BE'],
];
function symbol(dark, mono = false) {
  const face =
    '<path fill="' +
    (mono ? '#fff' : '#0765BE') +
    '" d="' +
    shell +
    '"/>' +
    (mono
      ? ''
      : facets
          .map(
            ([points, a, b]) =>
              '<polygon fill="' + (dark ? b : a) + '" points="' + points + '"/>'
          )
          .join(''));
  return (
    face +
    '<g transform="translate(240 0) scale(-1 1)">' +
    face +
    '</g><path fill="' +
    (mono ? '#fff' : dark ? '#16E4F7' : cyan) +
    '" d="' +
    star +
    '"/>'
  );
}
// Custom lettering in a 60-unit cap height. No system font dependency.
const letters = {
  I: [18, 'M2 0H16V60H2Z'],
  Q: [
    65,
    'M32 0A31 30 0 1 0 32 60A31 30 0 1 0 32 0M32 12A17 18 0 1 0 32 48A17 18 0 1 0 32 12',
  ],
  M: [66, 'M2 60V0H17L33 26L49 0H64V60H50V22L33 48L16 22V60Z'],
  e: [
    47,
    'M46 42H15C17 52 30 53 37 46L44 53C31 68 2 62 2 38C2 8 50 5 46 42M15 33H33C32 22 17 22 15 33',
  ],
  r: [32, 'M2 60V16H15V24Q19 14 31 15V29Q15 28 15 43V60Z'],
  i: [17, 'M2 16H15V60H2ZM1 3A7.5 7.5 0 1 0 16 3A7.5 7.5 0 1 0 1 3'],
  d: [
    50,
    'M35 -3H48V60H35V55C23 68 2 59 2 38C2 17 23 8 35 21ZM25 26A10 12 0 1 0 25 50A10 12 0 1 0 25 26',
  ],
  a: [
    49,
    'M34 16H47V60H34V55C22 68 1 59 1 38C1 17 22 8 34 21ZM24 26A10 12 0 1 0 24 50A10 12 0 1 0 24 26',
  ],
  n: [47, 'M2 60V16H15V21C25 9 45 14 45 33V60H32V36C32 22 15 23 15 36V60Z'],
};
function type(dark) {
  let x = 0;
  const paths = Array.from('IQMeridian', (letter) => {
    const [width, d] = letters[letter];
    const glyph =
      '<g transform="translate(' +
      x +
      ' 0)"><path fill-rule="evenodd" d="' +
      d +
      '"/>' +
      (letter === 'Q' ? '<path d="M32 36H48L72 68H56Z"/>' : '') +
      '</g>';
    x += width + 4;
    return glyph;
  }).join('');
  return '<g fill="' + (dark ? '#F8FAFC' : ink) + '">' + paths + '</g>';
}
function svg(w, h, body) {
  return (
    '<svg xmlns="http://www.w3.org/2000/svg" width="' +
    w +
    '" height="' +
    h +
    '" viewBox="0 0 ' +
    w +
    ' ' +
    h +
    '">' +
    body +
    '</svg>'
  );
}
function placed(x, y, k, body) {
  return (
    '<g transform="translate(' +
    x +
    ' ' +
    y +
    ') scale(' +
    k +
    ')">' +
    body +
    '</g>'
  );
}
async function png(name, body, w, opaque = false) {
  const img = sharp(Buffer.from(body), { density: 360 }).resize(w);
  if (opaque) img.flatten({ background: ink });
  await writeFile(new URL(name + '.png', folder), await img.png().toBuffer());
}
for (const dark of [false, true]) {
  const s = symbol(dark),
    t = type(dark);
  for (const [name, body] of Object.entries({
    symbol: svg(240, 208, s),
    horizontal: svg(600, 112, placed(0, 4, 0.5, s) + placed(144, 25, 1, t)),
    primary: svg(480, 320, placed(120, 4, 1, s) + placed(18, 245, 1, t)),
  })) {
    const id = name + (dark ? '-on-dark' : '-on-light');
    await writeFile(new URL(id + '.svg', folder), body + '\n');
    await png(id, body, name === 'symbol' ? 960 : 1440);
  }
}
function square(size, mono = false) {
  return svg(
    1024,
    1024,
    placed(
      512 - size / 2,
      512 - (size * 104) / 240,
      size / 240,
      symbol(true, mono)
    )
  );
}
await png('icon', square(800), 1024, true);
await png('adaptive', square(584), 1024);
await png('monochrome', square(584, true), 1024);
await png('splash', square(640), 1024);
await png('favicon', square(820), 64, true);
