export const fields = {
  displayName: ['Display name', 40],
  profileSlug: ['Username', 60],
  headline: ['Headline', 90],
  bio: ['About me', 600],
  location: ['City or country', 80],
  quote: ['Favourite quote', 180],
  avatarUrl: ['Profile photo URL', 500],
  websiteUrl: ['Website', 500],
} as const;
export type Field = keyof typeof fields;
export const keys = Object.keys(fields) as Field[];
export type Details = Record<Field, string>;
export const notifications = {
  securityAlerts: 'Security alerts',
  assessmentReminders: 'Assessment reminders',
  productUpdates: 'Product updates',
  researchGovernanceUpdates: 'Research governance updates',
};
export type Preference = keyof typeof notifications;
export const preferenceKeys = Object.keys(notifications) as Preference[];
export type Preferences = Record<Preference, boolean>;
function invalid(): never {
  throw new Error('Could not verify account details. Please reload.');
}
function object(value: unknown): Record<string, unknown> {
  if (!value || typeof value !== 'object' || Array.isArray(value))
    return invalid();
  return value as Record<string, unknown>;
}
function flag(value: unknown) {
  return typeof value === 'boolean' ? value : invalid();
}
export function publicDetails(value: unknown) {
  const data = object(value),
    profile = object(data.profile),
    board = object(data.leaderboard);
  const details = {} as Details;
  for (const key of keys) {
    const v = profile[key];
    details[key] = v === null ? '' : typeof v === 'string' ? v : invalid();
  }
  return {
    details,
    enabled: flag(profile.publicProfileEnabled),
    visible: flag(board.publicProfileVisible),
    joined: flag(board.optIn),
    eligible: flag(board.eligible),
    rank:
      board.rank === null
        ? null
        : typeof board.rank === 'number'
          ? board.rank
          : invalid(),
  };
}
export function preferences(value: unknown) {
  const data = object(value),
    prefs = {} as Preferences;
  for (const k of preferenceKeys) prefs[k] = flag(data[k]);
  return prefs;
}
export function httpsUrl(input: string) {
  try {
    const url = new URL(input);
    return (
      /^https:\/\//i.test(input) &&
      !!url.hostname &&
      !url.username &&
      !url.password
    );
  } catch {
    return false;
  }
}
export function photoUrl(value: string, web?: string) {
  if (httpsUrl(value)) return value;
  if (
    web &&
    httpsUrl(web) &&
    /^\/uploads\/leaderboard-profiles\/[a-zA-Z0-9_-][a-zA-Z0-9._-]*$/.test(
      value
    )
  )
    return new URL(value, web).href;
  return undefined;
}
export function changes(draft: Details, saved: Details) {
  const patch: Partial<Record<Field, string | null>> = {};
  for (const key of keys) {
    const value = draft[key].trim();
    if (value === saved[key]) continue;
    if (
      key === 'profileSlug' &&
      value &&
      !/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(value)
    )
      throw new Error(
        'Use lowercase letters, numbers and single hyphens for your username.'
      );
    if (
      (key === 'avatarUrl' || key === 'websiteUrl') &&
      value &&
      !httpsUrl(value)
    )
      throw new Error('Use an HTTPS link without login credentials.');
    patch[key] = value || null;
  }
  return patch;
}
export function sessions(value: unknown) {
  const items = object(value).items;
  if (!Array.isArray(items)) return invalid();
  return items
    .map((item) => {
      const row = object(item);
      if (
        typeof row.id !== 'string' ||
        !row.id ||
        typeof row.status !== 'string' ||
        typeof row.expiresAt !== 'string' ||
        typeof row.createdAt !== 'string' ||
        !Number.isFinite(Date.parse(row.expiresAt)) ||
        !Number.isFinite(Date.parse(row.createdAt))
      )
        return invalid();
      return {
        id: row.id,
        current: flag(row.isCurrent),
        label:
          typeof row.userAgent === 'string'
            ? row.userAgent.slice(0, 90)
            : 'Session',
        created: row.createdAt,
        active:
          row.status === 'ACTIVE' && Date.parse(row.expiresAt) > Date.now(),
      };
    })
    .filter((s) => s.active);
}
export function passwordBody(
  currentPassword: string,
  newPassword: string,
  confirmNewPassword: string
) {
  if (!currentPassword || newPassword.length < 12 || newPassword.length > 128)
    throw new Error(
      'Enter your current password and a new password of 12 to 128 characters.'
    );
  if (currentPassword === newPassword)
    throw new Error('Choose a different password.');
  if (newPassword !== confirmNewPassword)
    throw new Error('The new passwords do not match.');
  return { currentPassword, newPassword, confirmNewPassword };
}
export function confirmed(value: unknown) {
  if (object(value).status !== 'ok') invalid();
}
