// Server-side development material only. Keep keys out of candidate payloads.
export const version = 'dev-practice-v1';
export const duration = 600;
export const perSection = 6;
export const formName = 'Development practice (12 questions, 10 minutes)';
export const bank = [
  {
    type: 'ABSTRACT',
    domain: 'ABSTRACT_REASONING',
    title: 'Abstract reasoning',
    // Last two in each section are reserve drafts. Never map unused items.
    questions: [
      [
        'A tile turns one quarter-turn clockwise at each step. Its arrow points up, right, down, left, up. Where does it point next?',
        ['Up', 'Right', 'Left', 'Down'],
        'Right',
      ],
      [
        'Which group comes next? AB, BCC, CDDD, DEEEE, ...',
        ['EEEEE', 'EFFFF', 'FFFFF', 'EFFFFF'],
        'EFFFFF',
      ],
      [
        'Each pair follows the same change. RED becomes DER and LAMP becomes PMAL. What does TRACK become?',
        ['KCART', 'KCRAT', 'TRAKC', 'CARTK'],
        'KCART',
      ],
      [
        'A strip repeats this five-tile block: circle, square, square, star, triangle. Which shape is tile 18, counting from 1?',
        ['Circle', 'Star', 'Square', 'Triangle'],
        'Square',
      ],
      [
        'A machine changes ABCD to CADB and WXYZ to YWZX. Using the same rearrangement, what does 5281 become?',
        ['8512', '8251', '1528', '5812'],
        '8512',
      ],
      [
        'A row of four lights starts OFF, ON, ON, OFF. First reverse the state of every light. Then swap the first two lights. What is the final row?',
        [
          'ON, OFF, OFF, ON',
          'OFF, ON, ON, OFF',
          'OFF, ON, OFF, ON',
          'ON, OFF, ON, OFF',
        ],
        'OFF, ON, OFF, ON',
      ],
      [
        'A marker moves around the corners of a square clockwise, one corner per move. Starting at the top left, where is it after seven moves?',
        ['Top right', 'Bottom right', 'Top left', 'Bottom left'],
        'Bottom left',
      ],
      [
        'A symbol code changes A to BB, B to C and C to A. Replace each symbol once. What does CAB become?',
        ['ACBB', 'ABBC', 'BBCA', 'ABCB'],
        'ABBC',
      ],
    ],
  },
  {
    type: 'NUMERICAL',
    domain: 'NUMERICAL_REASONING',
    title: 'Numerical reasoning',
    questions: [
      [
        'A courier delivers 18 parcels per hour for three hours, then delivers 11 more. How many parcels were delivered?',
        ['54', '57', '61', '65'],
        '65',
      ],
      [
        'A workshop uses 15 metres of fabric for six identical bags. How many metres are needed for ten bags?',
        ['20', '25', '30', '36'],
        '25',
      ],
      [
        'A store reduces a price of 8,000 naira by 15%. What is the new price in naira?',
        ['6,800', '6,500', '7,200', '7,850'],
        '6,800',
      ],
      [
        'A jar contains red and blue beads in the ratio 3 to 5. There are 64 beads in total. How many are blue?',
        ['24', '32', '40', '48'],
        '40',
      ],
      [
        'The mean of five journey times is 26 minutes. Four times are 19, 24, 28 and 31 minutes. How long was the fifth journey?',
        ['24 minutes', '26 minutes', '27 minutes', '28 minutes'],
        '28 minutes',
      ],
      [
        'A tank starts with 42 litres. Each minute 9 litres flow in and 4 litres flow out. How many minutes until the tank contains 87 litres?',
        ['5', '9', '10', '15'],
        '9',
      ],
      [
        'What number comes next if the gaps keep increasing by two? 4, 9, 16, 25, 36, ...',
        ['47', '48', '49', '50'],
        '49',
      ],
      [
        'A baker packs 137 rolls in boxes holding at most 12 rolls each. What is the smallest number of boxes needed?',
        ['12', '11', '13', '14'],
        '12',
      ],
    ],
  },
];

export function itemInput(section, index) {
  const [prompt, choices, key] = section.questions[index];
  if (
    choices.length !== 4 ||
    new Set(choices).size !== 4 ||
    !choices.includes(key)
  ) {
    throw new Error(
      'Each practice question needs four distinct choices and one matching key.',
    );
  }
  const options = choices.map((text, position) => {
    const label = 'ABCD'[position];
    return { optionId: label, label, text };
  });
  return {
    domain: section.domain,
    prompt,
    itemType: 'MULTIPLE_CHOICE',
    options,
    correctAnswer: options[choices.indexOf(key)].optionId,
    difficulty: index < 2 ? 'EASY' : index < 4 ? 'MEDIUM' : 'HARD',
  };
}
