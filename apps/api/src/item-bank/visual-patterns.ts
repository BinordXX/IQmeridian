import { randomInt } from 'node:crypto';
import { BadRequestException } from '@nestjs/common';
export const kinds = ['Matrix', 'Sequence', 'Rotation', 'Missing pattern'];
const direction = ['up', 'right', 'down', 'left'];
const shapes = ['circle', 'triangle', 'square'];
const glyphs = [
  '<circle r="27"/>',
  '<path d="M0 -32 L30 23 H-30Z"/>',
  '<rect x="-24" y="-24" width="48" height="48" rx="3"/>',
];
type Cell = { shape: number; turn: number };
function describe(cell: Cell) {
  return (
    shapes[cell.shape] + ' above an arrow pointing ' + direction[cell.turn]
  );
}
function draw(cells: (Cell | null)[], columns: number) {
  const rows = Math.ceil(cells.length / columns);
  const svg = cells
    .map((c, i) => {
      const x = 68 + 136 * (i % columns),
        y = 68 + 136 * Math.floor(i / columns);
      const symbol = c
        ? '<g transform="translate(0 -21) scale(.75)" fill="#2051b1">' +
          glyphs[c.shape] +
          '</g><g transform="translate(0 25) rotate(' +
          90 * c.turn +
          ')" fill="#007d77"><path d="M0 -22 L20 0 H7 V20 H-7 V0 H-20Z"/></g>'
        : '<path d="M-15 -14 C-15 -40 24 -39 16 -13 Q14 -7 0 2 V10 M0 24 V26" stroke="#2051b1" stroke-width="8" stroke-linecap="round" fill="none"/>';
      return (
        '<g transform="translate(' +
        x +
        ' ' +
        y +
        ')"><rect x="-63" y="-63" width="126" height="126" rx="14" fill="white" stroke="#c9d8ea" stroke-width="3"/>' +
        symbol +
        '</g>'
      );
    })
    .join('');
  return Buffer.from(
    '<svg xmlns="http://www.w3.org/2000/svg" width="' +
      columns * 136 * 1.5 +
      '" height="' +
      rows * 136 * 1.5 +
      '" viewBox="0 0 ' +
      columns * 136 +
      ' ' +
      rows * 136 +
      '">' +
      svg +
      '</svg>',
  );
}
export function pattern(kind: string, variant: number) {
  if (
    !kinds.includes(kind) ||
    !Number.isInteger(variant) ||
    variant < 0 ||
    variant > 11
  )
    throw new BadRequestException('Choose a valid visual pattern.');
  const matrix = kind === 'Matrix',
    rotation = kind === 'Rotation',
    missing = kind === 'Missing pattern';
  const size = matrix ? 9 : rotation ? 1 : 5;
  const step = variant % 2 ? 3 : 1;
  function cell(i: number) {
    const x = matrix ? i % 3 : i,
      y = matrix ? Math.floor(i / 3) : 0;
    return {
      turn: (variant + (x + y) * step) % 4,
      shape: (variant + x + (matrix ? 2 * y : 0)) % 3,
    };
  }
  const gap = missing ? 2 : size - 1;
  const cells = Array.from({ length: size }, (_, i) =>
    i === gap && !rotation ? null : cell(i),
  );
  const correct = rotation
    ? { ...cell(0), turn: (variant + step) % 4 }
    : cell(gap);
  const key = randomInt(4);
  const answers = Array.from({ length: 4 }, (_, i) => {
    const delta = (i - key + 4) % 4;
    const choice = {
      shape: (correct.shape + (!rotation && delta >= 2 ? 1 : 0)) % 3,
      turn: (correct.turn + (rotation ? delta : delta % 2)) % 4,
    };
    return { description: describe(choice), buffer: draw([choice], 1) };
  });
  const turn = step === 1 ? 'clockwise' : 'anticlockwise';
  const prompt = matrix
    ? 'Which tile completes the matrix?'
    : rotation
      ? 'Rotate only the arrow 90 degrees ' + turn + '. Which tile results?'
      : missing
        ? 'Which tile belongs in the gap?'
        : 'Which tile comes next?';
  const rationale = rotation
    ? 'Keep the shape and rotate the arrow one quarter turn ' + turn + '.'
    : 'Arrows turn 90 degrees ' +
      turn +
      ' at each step. Shapes cycle through circle, triangle and square.' +
      (matrix
        ? ' Moving down one row advances the shape twice and the arrow once.'
        : '');
  return {
    prompt,
    rationale,
    correctAnswer: 'ABCD'[key],
    diagram: {
      buffer: draw(cells, matrix ? 3 : size),
      description:
        (matrix ? 'Three rows, read left to right. ' : '') +
        cells.map((c) => (c ? describe(c) : 'missing tile')).join('; '),
    },
    answers,
  };
}
