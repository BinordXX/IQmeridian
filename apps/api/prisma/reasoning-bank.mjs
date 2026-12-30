import { createRequire } from 'node:module';
import { itemInput } from './practice-bank.mjs';
const require = createRequire(
  new URL('../../web/package.json', import.meta.url),
);
const sharp = require(
  require.resolve('sharp', { paths: [require.resolve('next/package.json')] }),
);
export const domains = [
  ['VERBAL', 'Verbal reasoning', 'VERBAL_REASONING'],
  ['NUMERICAL', 'Numerical reasoning', 'NUMERICAL_REASONING'],
  ['ABSTRACT', 'Abstract reasoning', 'ABSTRACT_REASONING'],
  ['LOGICAL', 'Logical reasoning', 'LOGICAL_REASONING'],
  ['ANALYTICAL', 'Analytical problem solving', 'ANALYTICAL_PROBLEM_SOLVING'],
  ['SPATIAL', 'Spatial reasoning', 'SPATIAL_REASONING'],
];
export const labels = [
  'practice-six-a-v1',
  'practice-six-b-v1',
  'practice-six-ab-v1',
];
const questions = [
  [
    [
      'A compass indicates direction. Which instrument indicates temperature?',
      'Barometer|Thermometer|Odometer|Metronome',
      1,
    ],
    [
      'Which word is closest in meaning to concise?',
      'Brief|Vague|Elaborate|Noisy',
      0,
    ],
    [
      'Which pair has the same relationship as chapter to novel?',
      'Paint to brush|Reader to page|Act to play|Ticket to theatre',
      2,
    ],
    [
      'A blueprint guides the construction of a building. What guides the preparation of a dish?',
      'Plate|Kitchen|Menu|Recipe',
      3,
    ],
    [
      'Which word is opposite in meaning to reluctant?',
      'Uncertain|Willing|Patient|Cautious',
      1,
    ],
    [
      'Which word means to make a problem less severe?',
      'Mitigate|Prolong|Intensify|Conceal',
      0,
    ],
  ],
  [
    [
      'A tank is three fifths full. Adding 16 litres fills it. What is its capacity in litres?',
      '24|32|36|40',
      3,
    ],
    [
      'A fee rises from 80 to 92. What is the percentage increase?',
      '12%|15%|18%|20%',
      1,
    ],
    [
      'What comes next if each increase doubles? 4, 7, 13, 25, ...',
      '37|43|49|51',
      2,
    ],
    [
      'A train covers 54 km in 45 minutes at a constant speed. How far does it travel in 20 minutes?',
      '24 km|25 km|27 km|30 km',
      0,
    ],
    [
      'Three identical notebooks and a pen cost 26 units. The pen costs 5. What do two notebooks cost?',
      '10|12|14|16',
      2,
    ],
    [
      'A price falls by 20% and then rises by 25%. If it was originally 60, what is it now?',
      '57|60|63|65',
      1,
    ],
  ],
  [
    [
      'The arrow turns by the same amount each time. Which way does it point next?',
      'Left|Right|Up|Down',
      0,
      [0, 1, 2],
    ],
    [
      'The pattern repeats every three steps. Which direction follows?',
      'Up|Down|Right|Left',
      2,
      [1, 3, 0, 1, 3, 0],
    ],
    [
      'The arrow alternates between opposite directions. Which is next?',
      'Left|Up|Right|Down',
      3,
      [0, 2, 0, 2, 0],
    ],
    [
      'The arrow turns one quarter turn each time. Which direction follows?',
      'Right|Up|Down|Left',
      1,
      [0, 3, 2, 1],
    ],
    [
      'The pattern repeats every four steps. What follows the last arrow?',
      'Down|Right|Left|Up',
      2,
      [0, 1, 0, 3, 0, 1, 0],
    ],
    [
      'Every direction appears twice in a row before a clockwise quarter turn. What follows?',
      'Up|Right|Left|Down',
      3,
      [0, 0, 1, 1],
    ],
  ],
  [
    [
      'Every blue key opens the gate. No key that opens the gate is rusty. Which must be true?',
      'All keys are blue|No blue key is rusty|All rusty keys are blue|Every gate key is blue',
      1,
    ],
    [
      'If a parcel is insured, it has a code. This parcel has no code. What follows?',
      'It is insured|It is delayed|It is uninsured|It was lost',
      2,
    ],
    [
      'Mira arrived before Ali. Ali arrived before Jo. Who arrived first among the three?',
      'Mira|Ali|Jo|Cannot tell',
      0,
    ],
    [
      'Exactly one of two lamps is on. The left lamp is off. What follows?',
      'Both are off|Both are on|Cannot tell|The right lamp is on',
      3,
    ],
    [
      'Some poets are doctors. Every doctor studies anatomy. What must follow?',
      'Some poets study anatomy|All poets are doctors|No doctor writes poetry|All doctors are poets',
      0,
    ],
    [
      'A card is either red or green. A red card always has a star. This card has no star. What colour is it?',
      'Red|Green|Blue|Cannot tell',
      1,
    ],
  ],
  [
    [
      'A bus leaves every 18 minutes from 08:00. What is the first departure after 08:40?',
      '08:42|08:48|08:54|09:00',
      2,
    ],
    [
      'Three boxes weigh 24 kg together. The second weighs twice the first and the third weighs 6 kg. What does the second weigh?',
      '6 kg|9 kg|10 kg|12 kg',
      3,
    ],
    [
      'A trip needs 19 seats. Vans have 6 seats each. What is the fewest vans needed?',
      '3|4|5|6',
      1,
    ],
    [
      'An order needs 27 tiles. Boxes hold 8 each. How many tiles remain after buying the fewest full boxes possible?',
      '3|4|5|6',
      2,
    ],
    [
      'A meeting lasts 35 minutes. It ends 10 minutes before a 14:30 train. When does it begin?',
      '13:45|13:50|13:55|14:05',
      0,
    ],
    [
      'Four machines each pack 6 bags per minute. How many minutes are needed for 168 bags?',
      '4|5|6|7',
      3,
    ],
  ],
  [
    [
      'Rotate the arrow 90 degrees clockwise. Where does it point?',
      'Up|Left|Down|Right',
      3,
      [0],
    ],
    [
      'Reflect the arrow across a vertical mirror line. Where does it point?',
      'Left|Right|Down|Up',
      0,
      [1],
    ],
    [
      'Turn the entire row upside down by rotating it 180 degrees. What is the new left arrow pointing towards?',
      'Left|Right|Up|Down',
      2,
      [1, 2],
    ],
    [
      'Rotate the arrow 90 degrees anticlockwise. Where does it point?',
      'Up|Right|Left|Down',
      1,
      [2],
    ],
    [
      'Reflect the arrow across a horizontal mirror line. Where does it point?',
      'Right|Up|Left|Down',
      3,
      [0],
    ],
    [
      'Rotate the row 180 degrees. Which way does the new right arrow point?',
      'Right|Down|Left|Up',
      0,
      [3, 0],
    ],
  ],
];
export async function makeBank(index) {
  if (![0, 1].includes(index)) throw Error('Unknown source');
  return Promise.all(
    domains.map(async ([type, title, domain], d) => {
      const items = [];
      for (const [prompt, values, key, arrows] of questions[d].slice(
        index * 3,
        index * 3 + 3,
      )) {
        const opts = values.split('|');
        const input = itemInput(
          { domain, questions: [[prompt, opts, opts[key]]] },
          0,
        );
        input.difficulty = ['EASY', 'MEDIUM', 'MEDIUM'][items.length];
        if (arrows) {
          const width = 100 * arrows.length;
          const shapes = arrows
            .map(
              (a, i) =>
                '<path transform="translate(' +
                (50 + 100 * i) +
                ' 50) rotate(' +
                90 * a +
                ')" fill="#005cc4" d="M0 -35 L29 -3 H10 V33 H-10 V-3 H-29Z"/>',
            )
            .join('');
          const png = await sharp(
            Buffer.from(
              '<svg xmlns="http://www.w3.org/2000/svg" width="' +
                width +
                '" height="100"><rect width="100%" height="100%" fill="#f8fafc"/>' +
                shapes +
                '</svg>',
            ),
          )
            .resize(width * 2)
            .png()
            .toBuffer();
          input.stimulus = {
            kind: 'image',
            content: 'data:image/png;base64,' + png.toString('base64'),
            altText:
              'Arrows from left to right: ' +
              arrows.map((a) => ['up', 'right', 'down', 'left'][a]).join(', '),
          };
        }
        items.push(input);
      }
      return { type, title, domain, items };
    }),
  );
}
