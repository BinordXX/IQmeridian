import { kinds, pattern } from './visual-patterns';
import { graphicId, normalizeGraphic, renderGraphics } from './graphic-storage';
describe('visual pattern authoring', () => {
  it.each(kinds)(
    'renders 12 complete %s variations with unambiguous options',
    async (kind) => {
      for (let n = 0; n < 12; n++) {
        const d = pattern(kind, n);
        expect(d.answers).toHaveLength(4);
        expect(new Set(d.answers.map((a) => a.description)).size).toBe(4);
        const turns = ['up', 'right', 'down', 'left'];
        const step = n % 2 ? 3 : 1;
        const moves: Record<string, number> = {
          Matrix: 4,
          Rotation: 1,
          Sequence: 4,
          'Missing pattern': 2,
        };
        const advance: Record<string, number> = {
          Matrix: 6,
          Rotation: 0,
          Sequence: 4,
          'Missing pattern': 2,
        };
        const expected =
          ['circle', 'triangle', 'square'][(n + advance[kind]!) % 3] +
          ' above an arrow pointing ' +
          turns[(n + step * moves[kind]!) % 4];
        expect(d.answers['ABCD'.indexOf(d.correctAnswer!)]?.description).toBe(
          expected,
        );
        expect(d.diagram.description.length).toBeLessThanOrEqual(500);
        const image = await normalizeGraphic(d.diagram.buffer, true);
        expect(image.info.format).toBe('webp');
        expect(image.info.width).toBeGreaterThan(100);
      }
    },
    30000,
  );
  it('rejects uploaded SVG and malformed references', async () => {
    await expect(
      normalizeGraphic(pattern('Sequence', 0).diagram.buffer),
    ).rejects.toThrow();
    expect(() => graphicId('graphic:../../file')).toThrow();
  });
  it('resolves only the selected graphics and deduplicates storage reads', async () => {
    const uri = 'graphic:36b66509-0185-42c0-b4e1-81eac87bb61d';
    const items = [
      {
        stimulus: { content: uri },
        options: [
          { imageUrl: uri },
          { imageUrl: 'https://example.invalid/img' },
        ],
      },
    ];
    const read = jest.fn(async () => 'data:image/webp;base64,AAAA');
    await renderGraphics(items, read);
    expect(read).toHaveBeenCalledTimes(1);
    expect(items[0]?.options[0]?.imageUrl).toBe(items[0]?.stimulus.content);
    expect(items[0]?.options[1]?.imageUrl).toBe('https://example.invalid/img');
  });
});
