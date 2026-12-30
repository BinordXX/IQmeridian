import Link from 'next/link';
import { redirect } from 'next/navigation';

import { auth } from '@/auth';
import { getApiBaseUrl } from '@/lib/api-base-url';

import { setConsumerDefaultAssessmentAction } from './actions';

type InternalAssessmentForm = {
  id: string;
  name?: string | null;
  isActive?: boolean;
  status?: string | null;
  createdAt?: string;
  updatedAt?: string;
};

type DeliveryReview = {
  sourceIds?: string[];
  id: string;
  name: string;
  version: number;
  available: number;
  questionCount: number;
  durationSeconds: number | null;
  issues: string[];
  randomizeItems: boolean;
  randomizeOptions: boolean;
  sections: {
    title: string;
    domain: string;
    available: number;
    requested: number | null;
    seconds: number;
  }[];
};
type ConsumerDefaultSetting = {
  review?: {
    forms: DeliveryReview[];
    inventory: { domain: string; status: string; count: number }[];
  };
  isConfigured: boolean;
  isEnabled: boolean;
  assessmentFormId: string | null;
  assessmentForm: InternalAssessmentForm | null;
  updatedByUserId: string | null;
  updatedAt: string | null;
};

type PageProps = {
  searchParams?: Promise<{
    updated?: string;
    error?: string;
  }>;
};

const getAccessToken = async () => {
  const session = await auth();

  if (
    session?.user.role !== 'SUPER_ADMIN' &&
    session?.user.role !== 'PLATFORM_ADMIN'
  ) {
    redirect('/internal');
  }

  if (!session.accessToken) {
    redirect('/staff/login?callbackUrl=/internal/admin/consumer-assessment');
  }

  return session.accessToken;
};

const requestApi = async <T,>(path: string): Promise<T> => {
  const accessToken = await getAccessToken();

  const response = await fetch(`${getApiBaseUrl()}${path}`, {
    headers: {
      Authorization: `Bearer ${accessToken}`,
    },
    cache: 'no-store',
  });

  if (!response.ok) {
    throw new Error(`Internal request failed for ${path}.`);
  }

  return response.json() as Promise<T>;
};

const formatDate = (value?: string | null) => {
  if (!value) return 'Not available';

  return new Intl.DateTimeFormat('en', {
    dateStyle: 'medium',
    timeStyle: 'short',
  }).format(new Date(value));
};

export default async function ConsumerAssessmentAdminPage({
  searchParams,
}: PageProps) {
  const resolvedSearchParams = await searchParams;

  const defaultSetting = await requestApi<ConsumerDefaultSetting>(
    '/internal/consumer-assessment/default'
  );
  const review = defaultSetting.review;
  const forms = review?.forms ?? [];
  const activeForms = forms.filter((form) => !form.issues.length);
  const current = forms.find(
    (form) => form.id === defaultSetting.assessmentFormId
  );

  return (
    <section className="space-y-6">
      <header className="relative overflow-hidden rounded-[2rem] border border-cyan-300/15 bg-[#07142f]/90 p-6 shadow-[0_24px_70px_rgba(0,0,0,0.28)]">
        <div
          aria-hidden="true"
          className="absolute inset-0 bg-[radial-gradient(circle_at_top_left,rgba(34,211,238,0.14),transparent_34%),radial-gradient(circle_at_90%_10%,rgba(59,130,246,0.14),transparent_30%)]"
        />

        <div className="relative">
          <p className="text-xs font-black uppercase tracking-[0.28em] text-cyan-300">
            Consumer assessment
          </p>

          <h1 className="mt-3 text-3xl font-black tracking-tight text-white">
            Consumer assessments
          </h1>

          <p className="mt-4 max-w-3xl text-sm leading-7 text-slate-300">
            Review question coverage and timing before selecting a form for new
            consumer tests.
          </p>
        </div>
      </header>

      {resolvedSearchParams?.updated ? (
        <div className="rounded-2xl border border-emerald-300/20 bg-emerald-400/10 p-4 text-sm font-bold text-emerald-100">
          Consumer default assessment updated.
        </div>
      ) : null}

      {resolvedSearchParams?.error ? (
        <div className="rounded-2xl border border-red-300/20 bg-red-400/10 p-4 text-sm font-bold text-red-100">
          The consumer default assessment could not be updated.
        </div>
      ) : null}

      <article className="rounded-[2rem] border border-white/10 bg-[#07142f]/90 p-6 shadow-[0_24px_70px_rgba(0,0,0,0.24)]">
        <h2 className="text-xl font-black text-white">Current default</h2>
        {current && (
          <p className="mt-3 text-sm text-cyan-200">
            {defaultSetting.isEnabled && !current.issues.length
              ? 'Available for new tests'
              : 'Unavailable for new tests'}{' '}
            · Version {current.version}
          </p>
        )}

        {defaultSetting.assessmentForm ? (
          <dl className="mt-5 grid gap-4 text-sm md:grid-cols-2">
            <div className="rounded-2xl border border-white/10 bg-[#020817]/70 p-4">
              <dt className="font-bold text-slate-400">Assessment form</dt>
              <dd className="mt-2 font-black text-white">
                {defaultSetting.assessmentForm.name ??
                  defaultSetting.assessmentForm.id}
              </dd>
            </div>

            <div className="rounded-2xl border border-white/10 bg-[#020817]/70 p-4">
              <dt className="font-bold text-slate-400">Status</dt>
              <dd className="mt-2 font-black text-white">
                {defaultSetting.assessmentForm.isActive ? 'Active' : 'Inactive'}
              </dd>
            </div>

            <div className="rounded-2xl border border-white/10 bg-[#020817]/70 p-4">
              <dt className="font-bold text-slate-400">Form ID</dt>
              <dd className="mt-2 break-all font-mono text-xs text-cyan-100">
                {defaultSetting.assessmentFormId}
              </dd>
            </div>

            <div className="rounded-2xl border border-white/10 bg-[#020817]/70 p-4">
              <dt className="font-bold text-slate-400">Updated</dt>
              <dd className="mt-2 font-black text-white">
                {formatDate(defaultSetting.updatedAt)}
              </dd>
            </div>
          </dl>
        ) : (
          <p className="mt-4 rounded-2xl border border-white/10 bg-[#020817]/70 p-4 text-sm text-slate-400">
            No consumer default assessment has been selected yet.
          </p>
        )}
      </article>

      <article className="rounded-[2rem] border border-white/10 bg-[#07142f]/90 p-6 shadow-[0_24px_70px_rgba(0,0,0,0.24)]">
        <h2 className="text-xl font-black text-white">Question bank</h2>
        {!review ? (
          <p role="alert">
            The delivery review is unavailable. Reload before selecting a form.
          </p>
        ) : (
          <>
            <p className="mt-2 text-slate-300">
              Inventory across all versions. Only active questions assigned to a
              section can be delivered.
            </p>
            <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
              {review.inventory.map((item) => (
                <div
                  className="rounded-xl bg-white/5 p-4"
                  key={item.domain + item.status}
                >
                  <p className="text-sm capitalize text-slate-300">
                    {item.domain.toLowerCase().replaceAll('_', ' ')}
                  </p>
                  <p className="text-2xl font-bold text-white">
                    {item.count}{' '}
                    <span className="text-sm capitalize text-cyan-200">
                      {item.status.toLowerCase().replaceAll('_', ' ')}
                    </span>
                  </p>
                </div>
              ))}
              {!review.inventory.length && <p>No questions in the bank.</p>}
            </div>
            <h2 className="mt-8 text-xl font-black text-white">
              Delivery checks
            </h2>
            <p className="mt-2 text-sm text-slate-300">
              The first delivered section sets the timer for the whole test.
              Checks cover delivery configuration only. Review scoring validity
              separately.
            </p>
            {forms.map((form) => (
              <details
                key={form.id}
                open={form.id === defaultSetting.assessmentFormId}
                className="mt-4 rounded-2xl border border-white/15 p-4 text-sm text-slate-200"
              >
                <summary className="cursor-pointer font-bold">
                  {form.name} · v{form.version} ·{' '}
                  {form.issues.length
                    ? 'Needs review'
                    : 'Delivery checks passed'}
                </summary>
                <p className="mt-4">
                  {form.sourceIds?.length === 2 && (
                    <>
                      {form.sourceIds
                        .map(
                          (id) =>
                            forms.find((f) => f.id === id)?.name ??
                            'Unavailable source'
                        )
                        .join(' + ')}{' '}
                      - One question per source in each section. <br />
                    </>
                  )}
                  {form.available} eligible · {form.questionCount} requested ·{' '}
                  {form.durationSeconds === null
                    ? 'Time depends on the first selected section'
                    : form.durationSeconds + ' seconds'}{' '}
                </p>
                <p className="mt-2">
                  Questions {form.randomizeItems ? 'shuffled' : 'in order'} ·
                  Options {form.randomizeOptions ? 'shuffled' : 'in order'}
                </p>
                <ul className="my-3 divide-y divide-white/10">
                  {form.sections.map((section, index) => (
                    <li key={index} className="py-2">
                      {section.title} · {section.available} active ·{' '}
                      {section.requested === null
                        ? 'Form-wide selection'
                        : section.requested + ' requested'}{' '}
                      · {section.seconds}s
                    </li>
                  ))}
                </ul>
                {form.issues.map((issue, i) => (
                  <p key={i} className="mb-2 text-amber-200">
                    {issue}
                  </p>
                ))}
                <Link
                  href={
                    '/internal/admin/assessment-forms/' +
                    encodeURIComponent(form.id)
                  }
                  className="font-bold text-cyan-200 underline"
                >
                  Review form
                </Link>
              </details>
            ))}
          </>
        )}
      </article>
      <article className="rounded-3xl border border-white/10 bg-[#07142f] p-6">
        <h2 className="text-xl font-black text-white">Set consumer default</h2>

        {activeForms.length > 0 ? (
          <form action={setConsumerDefaultAssessmentAction} className="mt-5">
            <label
              className="block text-sm font-bold text-slate-300"
              htmlFor="assessmentFormId"
            >
              Active assessment form
            </label>

            <select
              className="mt-2 min-h-12 w-full rounded-2xl border border-white/10 bg-[#020817] px-4 text-sm font-bold text-white outline-none transition focus:border-cyan-300/50"
              defaultValue={current && !current.issues.length ? current.id : ''}
              id="assessmentFormId"
              name="assessmentFormId"
              required
            >
              <option disabled value="">
                Select an active form
              </option>

              {activeForms.map((form) => (
                <option key={form.id} value={form.id}>
                  {form.name} · v{form.version}
                  {form.sourceIds?.length === 2 ? ' (6 from each form)' : ''}
                </option>
              ))}
            </select>

            <button
              className="mt-5 rounded-2xl border border-cyan-300/25 bg-cyan-400/15 px-5 py-3 text-sm font-black text-cyan-50 transition hover:bg-cyan-400/20"
              type="submit"
            >
              Save consumer default
            </button>
          </form>
        ) : (
          <p className="mt-4 rounded-2xl border border-white/10 bg-[#020817]/70 p-4 text-sm text-slate-400">
            No forms have passed the delivery checks. Review the configuration
            above.
          </p>
        )}
      </article>
    </section>
  );
}
