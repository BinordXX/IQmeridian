export type User = {
  id: string;
  email: string;
  name: string | null;
  role: string;
  status: string;
};
export type Session = {
  user: User;
  accessToken: string;
  refreshToken: string;
  accessTokenExpiresAt: string;
  refreshTokenExpiresAt: string;
};
export class Failure extends Error {
  status: number;
  constructor(message: string, status = 0) {
    super(message);
    this.status = status;
  }
}

// Expo Go advertises Metro's host and port. Only infer the local NestJS
// origin on a private development LAN, never from a tunnel or public host.
export function resolveApi(
  configured: string | undefined,
  development: boolean,
  hostUri?: string
) {
  const explicit = configured?.trim().replace(/\/+$/, '');
  if (explicit) return explicit;
  if (!development || !hostUri) return '';
  const match =
    /^(\d{1,3})\.(\d{1,3})\.(\d{1,3})\.(\d{1,3})(?::\d{1,5})?$/.exec(hostUri);
  if (!match) return '';
  const parts = match.slice(1);
  if (parts.some((part) => Number(part) > 255 || String(Number(part)) !== part))
    return '';
  const [a, b] = parts.map(Number);
  if (
    a !== 10 &&
    !(a === 172 && b >= 16 && b <= 31) &&
    !(a === 192 && b === 168)
  )
    return '';
  return 'http://' + parts.join('.') + ':3001';
}

type ExpoHost = {
  expoConfig?: { hostUri?: string } | null;
  expoGoConfig?: { debuggerHost?: string } | null;
  experienceUrl?: string;
};

export function developmentApi(
  constants: ExpoHost,
  bundleOrigin?: string | null
) {
  const bundleHost = /^https?:\/\/([0-9.]+:\d{1,5})$/.exec(
    bundleOrigin ?? ''
  )?.[1];
  // Expo Go may have its own manifest even when the app config lacks hostUri.
  const launchHost = /^exp:\/\/([0-9.]+:\d{1,5})(?:\/|$)/.exec(
    constants.experienceUrl ?? ''
  )?.[1];
  for (const host of [
    constants.expoConfig?.hostUri,
    constants.expoGoConfig?.debuggerHost,
    launchHost,
    bundleHost,
  ]) {
    const address = resolveApi(undefined, true, host);
    if (address) return address;
  }
  return '';
}

const development = typeof __DEV__ !== 'undefined' && __DEV__;
const configured = process.env.EXPO_PUBLIC_API_URL;
function discoverApi() {
  if (!development || configured?.trim())
    return resolveApi(configured, development);
  // Load native modules only in Expo development, keeping Node tests independent.
  const constants =
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    (require('expo-constants') as typeof import('expo-constants')).default;
  const { getBundleOrigin } =
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    require('expo/internal/bundle-origin') as typeof import('expo/internal/bundle-origin');
  return developmentApi(constants, getBundleOrigin());
}

export let api = discoverApi();

// Only allow initial setup before the session provider starts. Never switch
// an existing session to a different server.
export function setDevelopmentHost(host: string) {
  if (
    !development ||
    api ||
    configured?.trim() ||
    !/^[0-9.]+$/.test(host.trim())
  )
    return false;
  const address = resolveApi(undefined, true, host.trim());
  if (!address) return false;
  api = address;
  return true;
}

export class ConnectionFailure extends Failure {}

export async function request(path: string, body?: object, bearer?: string) {
  if (!/^https:\/\//i.test(api) && !(development && /^http:\/\//i.test(api)))
    throw new Failure(
      development
        ? 'Start Expo in LAN mode or set EXPO_PUBLIC_API_URL to a reachable API address.'
        : 'Check the mobile API address. Release builds require HTTPS.'
    );
  const multipart = typeof FormData !== 'undefined' && body instanceof FormData;
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 15000);
  try {
    const res = await fetch(
      api + (path.startsWith('/') ? path : '/auth/' + path),
      {
        method: body
          ? [
              '/internal/consumer-assessment/default',
              '/account/profile',
              '/leaderboard/me',
              '/leaderboard/me/profile',
              '/account/notification-preferences',
            ].includes(path) ||
            /^\/item-bank\/[^/]+$/.test(path) ||
            /^\/assessments\/forms\/(?:[^/]+\/publication|form-items\/[^/]+\/status)$/.test(
              path
            ) ||
            /^\/account\/sessions\/[^/]+\/revoke$/.test(path)
            ? 'PATCH'
            : 'POST'
          : 'GET',
        credentials: 'omit',
        signal: controller.signal,
        headers: {
          Accept: 'application/json',
          ...(body && !multipart ? { 'Content-Type': 'application/json' } : {}),
          ...(bearer ? { Authorization: 'Bearer ' + bearer } : {}),
        },
        body: multipart ? body : body ? JSON.stringify(body) : undefined,
      }
    );
    const data = await res.json().catch(() => null);
    if (!res.ok) {
      const message = data?.message;
      throw new Failure(
        res.status === 429
          ? 'Too many attempts. Wait and try again.'
          : res.status >= 500
            ? 'Service unavailable. Please try again.'
            : typeof message === 'string'
              ? message
              : Array.isArray(message)
                ? message.join(' ')
                : 'Request failed. Check your details.',
        res.status
      );
    }
    if (!data || typeof data !== 'object')
      throw new Failure('Unexpected API response.');
    return data;
  } catch (e) {
    if (e instanceof Failure) throw e;
    throw new ConnectionFailure(
      controller.signal.aborted
        ? 'IQMeridian took too long to respond. Please retry.'
        : 'Cannot reach IQMeridian. Check your connection and retry.'
    );
  } finally {
    clearTimeout(timer);
  }
}
type PublicAction =
  | 'register'
  | 'verify-email'
  | 'resend-email-verification'
  | 'forgot-password'
  | 'reset-password';
export async function submitAction(path: PublicAction, body: object) {
  const result = await request(path, body);
  const expected = path === 'register' ? 'verification_required' : 'ok';
  if (result.status !== expected)
    throw new Failure('Unexpected API response. Please try again.');
}
export function emailToken(value: string, path: string) {
  const raw = value.trim();
  if (!raw.includes('://')) return raw;
  try {
    const url = new URL(raw);
    if (
      url.pathname.replace(/\/$/, '').split('/').pop() !== path &&
      url.hostname !== path
    )
      return '';
    const tokens = url.searchParams.getAll('token');
    return tokens.length === 1 ? tokens[0] : '';
  } catch {
    return '';
  }
}
function nonempty(value: unknown): value is string {
  return typeof value === 'string' && value.trim().length > 0;
}
export function validUser(user: User) {
  return (
    nonempty(user?.id) &&
    nonempty(user.email) &&
    nonempty(user.role) &&
    (user.name === null || typeof user.name === 'string') &&
    user.status === 'ACTIVE'
  );
}
export function validateSession(data: Session) {
  if (
    !validUser(data?.user) ||
    !nonempty(data.accessToken) ||
    !nonempty(data.refreshToken) ||
    !(Date.parse(data.accessTokenExpiresAt) > Date.now()) ||
    !(Date.parse(data.refreshTokenExpiresAt) > Date.now())
  )
    throw new Failure('Invalid session. Sign in again.', 401);
  return data;
}
export function historyError(error: unknown) {
  if (!(error instanceof Failure))
    return 'Could not load your history. Please retry.';
  if (
    error.status === 400 &&
    /property view should not exist/i.test(error.message)
  )
    return 'The API needs an update to load history. Restart the development API and retry.';
  if (error.status === 401)
    return 'Your session has expired. Sign out and sign in again.';
  if (error.status === 403)
    return 'This account cannot access assessment history.';
  if (error.status === 429 || error.status === 0 || error.status >= 500)
    return error.message;
  return (
    'Could not load your history (HTTP ' + error.status + '). Please retry.'
  );
}
export type Assessment = {
  id: string;
  status: string;
  date: string;
  name: string;
};
export type Summary = { message: string } | { metrics: [string, string][] };
export function createClient() {
  let current: Session | null = null;
  let pending: Promise<Session> | undefined;
  let generation = 0;
  function clear() {
    generation++;
    current = null;
    pending = undefined;
  }
  function refresh(token: string) {
    const version = generation;
    pending ??= request('refresh', { refreshToken: token })
      .then(validateSession)
      .then((next) => {
        if (version !== generation) throw new Failure('Session ended.', 401);
        if (current && current.user.id !== next.user.id)
          throw new Failure('Session changed. Sign in again.', 401);
        current = next;
        return next;
      })
      .finally(() => {
        if (version === generation) pending = undefined;
      });
    return pending;
  }
  async function authorized(path: string, body?: object) {
    const version = generation;
    let session = current;
    if (!session) throw new Failure('Sign in again.', 401);
    if (Date.parse(session.accessTokenExpiresAt) <= Date.now() + 30000)
      session = await refresh(session.refreshToken);
    try {
      return await request(path, body, session.accessToken);
    } catch (e) {
      if (
        (path === 'change-password' &&
          e instanceof Failure &&
          e.message === 'Current password is incorrect.') ||
        version !== generation ||
        !(e instanceof Failure) ||
        e.status !== 401 ||
        !current
      )
        throw e;
      const next =
        current === session ? await refresh(session.refreshToken) : current;
      return request(path, body, next.accessToken);
    }
  }
  async function dashboard() {
    if (current?.user.role !== 'CONSUMER')
      throw new Failure('Consumer access required.', 403);
    const { total, resume, result } = await authorized(
      '/sessions?view=dashboard'
    );
    const invalid = new Failure('Unable to read your scores.');
    if (
      !Number.isSafeInteger(total) ||
      total < 0 ||
      typeof resume !== 'boolean'
    )
      throw invalid;
    const stats = { total: total as number, resume };
    if (result === null) return { ...stats, result: null };
    if (
      !result ||
      !Number.isFinite(result.score) ||
      !Number.isFinite(result.average) ||
      !Number.isSafeInteger(result.count) ||
      result.count < 1 ||
      typeof result.practice !== 'boolean' ||
      !nonempty(result.date) ||
      !Number.isFinite(Date.parse(result.date))
    )
      throw invalid;
    const trend: { score: number; date: string }[] = [];
    if (result.trend !== undefined) {
      if (
        !Array.isArray(result.trend) ||
        result.trend.length > 6 ||
        !Number.isFinite(result.best)
      )
        throw invalid;
      for (const point of result.trend) {
        if (
          !Number.isFinite(point?.score) ||
          !nonempty(point.date) ||
          !Number.isFinite(Date.parse(point.date))
        )
          throw invalid;
        trend.push({ score: point.score, date: point.date });
      }
    }
    return {
      ...stats,
      result: {
        ...(trend.length && trend[trend.length - 1].score === result.score
          ? { best: Number(result.best), trend }
          : {}),
        score: Number(result.score),
        average: Number(result.average),
        count: Number(result.count),
        date: String(result.date),
        practice: Boolean(result.practice),
      },
    };
  }
  async function history(page: number) {
    if (current?.user.role !== 'CONSUMER')
      throw new Failure('Consumer access required.', 403);
    const result = await authorized(
      '/sessions?view=history&limit=8&page=' + page
    );
    if (
      !Array.isArray(result.data) ||
      result.meta?.page !== page ||
      !Number.isInteger(result.meta.total) ||
      !Number.isInteger(result.meta.pageCount)
    )
      throw new Failure('Unable to read assessment history.');
    const items: Assessment[] = result.data.map(
      (row: {
        id: string;
        status: string;
        createdAt: string;
        completedAt?: string;
        assessmentForm?: { name?: string };
      }) => {
        const date = row?.completedAt || row?.createdAt;
        if (
          !nonempty(row?.id) ||
          !nonempty(row.status) ||
          !Number.isFinite(Date.parse(date))
        )
          throw new Failure('Unable to read assessment history.');
        return {
          id: row.id,
          status: row.status,
          date,
          name: nonempty(row.assessmentForm?.name)
            ? row.assessmentForm.name
            : 'Assessment',
        };
      }
    );
    return {
      items,
      total: result.meta.total as number,
      pages: result.meta.pageCount as number,
    };
  }
  async function summary(id: string): Promise<Summary> {
    if (current?.user.role !== 'CONSUMER')
      throw new Failure('Consumer access required.', 403);
    const data = await authorized(
      '/sessions/' + encodeURIComponent(id) + '/candidate-summary'
    );
    if (data.visibility === 'hidden')
      return {
        message:
          data.reason === 'not_scored'
            ? 'Your result is not ready yet.'
            : 'This result is not available to view.',
      };
    if (data.visibility !== 'summary')
      throw new Failure('Unable to read the result.');
    const metrics: [string, string][] = [];
    if (Number.isFinite(data.iqScore))
      metrics.push(['IQ score', String(data.iqScore)]);
    if (Number.isFinite(data.iqPercentile))
      metrics.push(['Percentile', String(data.iqPercentile)]);
    for (const [label, value] of [
      ['Overall band', data.overallBand],
      ['Abstract reasoning', data.abstractReasoningBand],
      ['Numerical reasoning', data.numericalReasoningBand],
    ]) {
      if (nonempty(value)) metrics.push([label, value.replaceAll('_', ' ')]);
    }
    return metrics.length
      ? { metrics }
      : { message: 'No summary is available yet.' };
  }
  return {
    async author(path: string, body?: object): Promise<unknown> {
      if (
        (current?.user.role !== 'SUPER_ADMIN' &&
          current?.user.role !== 'PLATFORM_ADMIN') ||
        !/^\/(item-bank|assessments\/forms)(?:[/?]|$)/.test(path)
      )
        throw new Failure('Administrator access required.', 403);
      const version = generation;
      const result = await authorized(path, body);
      if (version !== generation) throw new Failure('Session ended.', 401);
      return result;
    },
    async adminDefault(assessmentFormId?: string) {
      if (
        current?.user.role !== 'SUPER_ADMIN' &&
        current?.user.role !== 'PLATFORM_ADMIN'
      )
        throw new Failure('Administrator access required.', 403);
      const version = generation;
      const result = await authorized(
        '/internal/consumer-assessment/default',
        assessmentFormId === undefined ? undefined : { assessmentFormId }
      );
      if (version !== generation) throw new Failure('Session ended.', 401);
      return result;
    },
    async account(path: string, body?: object): Promise<unknown> {
      const role = current?.user.role;
      const ownSettings =
        [
          '/account/profile',
          '/account/sessions',
          '/account/sessions/revoke-others',
          '/account/notification-preferences',
          'change-password',
        ].includes(path) ||
        /^\/account\/sessions\/[a-zA-Z0-9_-]+\/revoke$/.test(path);
      if (
        role !== 'CONSUMER' &&
        !((role === 'SUPER_ADMIN' || role === 'PLATFORM_ADMIN') && ownSettings)
      )
        throw new Failure('Account access required.', 403);
      const version = generation;
      const response = await authorized(path, body);
      if (version !== generation) throw new Failure('Session ended.', 401);
      return response;
    },
    dashboard,
    history,
    summary,
    async updateName(input: string) {
      const name = input.trim();
      if (name.length < 2 || name.length > 80)
        throw new Failure('Enter a name of 2 to 80 characters.');
      const { user } = await authorized('/account/profile', { name });
      if (!current || !validUser(user) || current.user.id !== user.id)
        throw new Failure('Could not confirm the profile update.');
      current.user = user;
      return user as User;
    },
    clear,
    refresh,
    authorized,
    session: () => current,
    async login(email: string, password: string) {
      const version = generation;
      const next = validateSession(await request('login', { email, password }));
      if (version !== generation) throw new Failure('Session ended.', 401);
      clear();
      current = next;
      return current;
    },
  };
}
