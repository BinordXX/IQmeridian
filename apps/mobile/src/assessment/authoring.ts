export const domains = [
  'VERBAL_REASONING',
  'NUMERICAL_REASONING',
  'ABSTRACT_REASONING',
  'LOGICAL_REASONING',
  'ANALYTICAL_PROBLEM_SOLVING',
  'SPATIAL_REASONING',
];
export function label(value: string) {
  return value.charAt(0) + value.slice(1).toLowerCase().replaceAll('_', ' ');
}
export type Option = {
  optionId: string;
  label: string;
  text: string;
  imageUrl?: string;
};
export type Item = {
  id: string;
  domain: string;
  prompt: string;
  difficulty?: string;
  itemType: string;
  options: Option[];
  correctAnswer: unknown;
  itemRationale?: string;
  stimulus?: { kind: string; content: string; altText?: string };
  status: string;
  reviewStatus: string;
  sourceAssignmentId?: string;
  assignedForm?: { name: string };
  formMappings?: { status: string; form: { name: string } }[];
};
export type Mapping = {
  id: string;
  sectionId: string;
  itemId: string;
  orderIndex: number;
  status: string;
  item: Item;
};
export type Section = {
  id: string;
  domain: string;
  title: string;
  deliveryItemCount: number;
  timeLimitSec: number;
};
export type Form = {
  id: string;
  name: string;
  version: number;
  versionLabel?: string;
  deliveryItemCount: number;
  formStatus: string;
  sections: Section[];
  items: Mapping[];
};
export function makeForm(name: string, count: string, minutes: string) {
  if (!name.trim() || name.trim().length > 160)
    throw Error('Enter a form name of up to 160 characters.');
  const n = Number(count),
    time = Number(minutes);
  if (!Number.isSafeInteger(n) || n < 1 || n > 100)
    throw Error('Choose 1 to 100 questions per section.');
  if (!Number.isInteger(time) || time < 1 || time > 120)
    throw Error('Choose 1 to 120 minutes.');
  return {
    name: name.trim(),
    versionLabel: 'practice-six-mobile-v1',
    formStatus: 'DRAFT',
    randomizeItems: true,
    randomizeOptions: false,
    deliveryItemCount: n * 6,
    targetBankItemCount: n * 6,
    sections: domains.map((domain, i) => ({
      domain,
      type: domain.split('_')[0],
      title: label(domain),
      orderIndex: i + 1,
      timeLimitSec: time * 60,
      deliveryItemCount: n,
      targetBankItemCount: n,
    })),
  };
}
export function editable(item: Item) {
  return (
    item.itemType === 'MULTIPLE_CHOICE' &&
    Array.isArray(item.options) &&
    item.options.length === 4 &&
    item.options.every(
      (o, i) =>
        typeof o?.text === 'string' &&
        o.optionId === 'ABCD'[i] &&
        o.label === o.optionId
    ) &&
    item.options.some((o) => o.optionId === item.correctAnswer)
  );
}
export function draft(item?: Item) {
  return {
    prompt: item?.prompt ?? '',
    domain: item?.domain ?? domains[0],
    difficulty: item?.difficulty || 'MEDIUM',
    itemRationale: item?.itemRationale ?? '',
    imageUrl: item?.stimulus?.kind === 'image' ? item.stimulus.content : '',
    imageAlt: item?.stimulus?.altText ?? '',
    correctAnswer:
      typeof item?.correctAnswer === 'string' ? item.correctAnswer : '',
    options:
      item?.options ??
      Array.from('ABCD', (label) => ({
        label,
        optionId: label,
        text: '',
        imageUrl: '',
      })),
  };
}
export function payload(input: ReturnType<typeof draft>, previous?: Item) {
  const prompt = input.prompt.trim();
  if (!prompt || !domains.includes(input.domain))
    throw Error('Enter the question and select a section.');
  const options = input.options.map((o) => ({
    ...o,
    text: o.text.trim(),
    imageUrl: o.imageUrl?.trim() || undefined,
  }));
  if (
    options.some((o) => !o.text) ||
    new Set(options.map((o) => o.text.toLowerCase())).size !== 4
  )
    throw Error('Enter four distinct answers.');
  if (!options.some((o) => o.optionId === input.correctAnswer))
    throw Error('Select the correct answer.');
  const url = input.imageUrl.trim();
  for (const uri of [url, ...options.map((o) => o.imageUrl)])
    if (
      uri &&
      !/^graphic:[a-f0-9-]{36}$/.test(uri) &&
      uri !== previous?.stimulus?.content
    ) {
      try {
        const u = new URL(uri);
        if (u.protocol !== 'https:' || u.username || u.password) throw Error();
      } catch {
        throw Error('Use public HTTPS image links without credentials.');
      }
    }
  if (url && !input.imageAlt.trim())
    throw Error('Describe the diagram for screen readers.');
  const keep =
    previous?.stimulus?.kind === 'image' &&
    url === previous.stimulus.content &&
    input.imageAlt === (previous.stimulus.altText ?? '');
  return {
    prompt,
    itemType: 'MULTIPLE_CHOICE',
    domain: input.domain,
    difficulty: input.difficulty,
    itemRationale: input.itemRationale.trim(),
    options,
    correctAnswer: input.correctAnswer,
    ...(keep
      ? {}
      : url
        ? { imageUrl: url, imageAlt: input.imageAlt.trim() }
        : previous?.stimulus?.kind === 'image'
          ? { imageUrl: null }
          : {}),
  };
}
export function ready(form: Form) {
  const links = form.items.filter((m) => m.status === 'ACTIVE');
  return (
    form.sections.length > 0 &&
    links.every(
      (m) =>
        m.item.status === 'ACTIVE' &&
        form.sections.some(
          (s) => s.id === m.sectionId && s.domain === m.item.domain
        )
    ) &&
    form.sections.every(
      (s) =>
        links.filter((m) => m.sectionId === s.id).length >=
        Math.max(1, s.deliveryItemCount)
    ) &&
    links.length >= form.deliveryItemCount
  );
}
