# IQMeridian development status

## CI type checking, 2026-12-30

The delivery review spec in 2e4878c indexed arrays without narrowing missing entries. Added explicit fixture checks. Root typecheck passed for API and web, along with all five delivery review tests. The API build excludes specs. Use the root typecheck before pushing.

## Private assessment graphics, 2026-12-30

Mobile Tests now offers a graphics library and four visual question types with 12 variants each. Creation saves five private assets and opens an editable question. Saving, activation and assignment stay separate. Uploads accept still JPEG, PNG and WebP images up to 5 MB and 25 megapixels. The API re-encodes to WebP and limits output to 250,000 bytes. Candidate delivery resolves only selected graphics and archived references remain readable. No questions were published or changed.

The additive AssessmentGraphic migration ran locally. Verified private uploads and reads against MinIO, anonymous denial, archive behavior, draft references and four rendered choices in a rolled-back transaction. Removed six temporary objects. API build, mobile typecheck, scoped lint and formatting, 25 API tests, 50 mobile tests and both Metro bundles passed. Signed-in physical camera-roll selection, cross-device display and web candidate rendering still need verification. The local development process used console email after SMTP verification timed out. See [environment setup](environment.md).

## Mobile assessment management, 2026-12-29

Platform and super admins now open Tests to view inventory, author and preview four-option questions, filter the question bank, manage form drafts and versions, select the public test or review assigned submissions. Editors support HTTPS diagrams, alternative text, answer images and reviewer explanations. Independent drafts can be activated. Active mappings block retirement and assigned work stays in its review workflow. Mobile-created forms use six sections, a shared practice deadline and equal per-domain quotas. New versions copy structure without mappings. Publish and select are distinct operations.

Local API build, mobile TypeScript, lint, formatting, 19 API tests, 48 mobile tests and both Expo bundles passed. A rolled-back transaction exercised six-domain authoring through publication and version creation, including refusal of incomplete publication and mapped retirement. Database reads found 52 questions, four editable drafts, four forms and no queued submissions. Signed-in device testing, researcher review transitions and real remote image rendering remain pending. No public default or question inventory changes were retained.

## Mobile admin dashboard refinement, 2026-12-29

Home now has shortcuts and a seven-day activity chart. Analytics displays seven daily groups or six five-day groups for a 30-day view, plus a completion breakdown and role distribution. The platform endpoint aggregates UTC calendar days including today and returns zeroes for empty dates. Local PostgreSQL returned 30 ordered days. The development API was restarted and both Metro bundles included the new controls.

Tests resolves checked sources against an exact published delivery configuration. A and B together select the existing six-plus-six configuration. Unsupported combinations cannot be saved. Me shares personal details, session controls, notification preferences, password and appearance panels with consumer settings. Public profile and ranking controls stay consumer-only. Seven API tests and 41 mobile tests passed. Verify signed-in device layout, notification navigation, profile changes, session revocation and checkbox saves on Android and iPhone.

## Mobile staff workspaces, 2026-12-29

Platform and super administrators have Home, Tests, Users, Analytics and Me. Tests retains the public form controls. User search uses the existing paginated directory. Me exposes the signed-in administrator's sessions, revocation of other sessions, appearance, notification preferences and sign-out. The bell opens preferences. There is no staff inbox yet.

Employer administrators have a separate company overview, active candidate and employee counts, recent campaigns and switching for linked companies. Counts describe participant records. Campaigns have no purpose field. Personal completions exclude campaign, invitation and participant links and require a consumer account. Active accounts refer to account status, not recent activity.

Local checks passed for API compilation, mobile TypeScript, scoped lint, seven API and 39 mobile tests, Android and iOS Metro bundles, API health and anonymous denial. Platform role counts reconciled. Direct controller calls inside a rolled-back two-company transaction verified scoped counts, campaigns and denial of another company. No permanent company records were created. Signed-in device and HTTP verification with separate staff accounts remains pending.

## Six-section public practice and mobile administration, 2026-12-29

The local development database now uses Reasoning A + B. A and B have 18 questions each across verbal, numerical, abstract, logical, analytical and spatial reasoning. Twelve questions include PNG diagrams with alternative text. The combined configuration references the original items. Each new attempt draws two per section for 12 questions in 600 seconds. A single bank supplies both, or each bank supplies one. The previous form remains available for rollback. The combined configuration references a fixed set of mappings. Adding items to a source alone does not update that set.

SUPER_ADMIN and PLATFORM_ADMIN can review sections and switch the default on mobile at /account or on the web at /internal/admin/consumer-assessment. Scoring requests use the session selection. These practice estimates remain uncalibrated and excluded from rankings.

The compiled API, mobile and web type checks, focused lint, 14 API tests, four bank checks, 39 mobile tests and both Metro bundles passed. A rolled-back PostgreSQL preview exercised nine draws, stable resume, source counts and scoring payloads. After installation the API reported 12 questions and 600 seconds. Anonymous administration returned 401.

For local verification build the API, then from apps/api run `node --env-file=../../.env.api prisma/install-reasoning.mjs`. Preview rolls back. On a development database with the original practice publisher and default, adding `--apply` installs and selects both banks. Existing installations preserve the admin selection. Requires installed web dependencies for PNG generation.

Pending signed-in device and browser checks, end-to-end Python scoring, review of item difficulty and accessibility, retirement and version replacement.

## Phase 6 consumer delivery review, 2026-12-29

Working tree on feature/mobile-foundation after 7bc8297. The web admin consumer assessment page now lists inventory by status and domain and reviews form coverage, mapping eligibility, clock and selection settings. The internal default endpoint includes this review for platform and super admins. Consumer metadata contains effective question count, first-section duration where predictable and the existing practice classification. Mobile instructions use those fields. Session creation and first start check configuration again. Already running attempts retain the existing resume path.

Local compiled services read six active questions and two drafts per domain for abstract and numerical reasoning. The sole form passed with twelve questions and 600 seconds. No items or settings were modified. API build, web and mobile typechecks, focused ESLint, 14 API tests and 35 mobile tests passed. Signed-in administrative use and device rendering remain pending.

Scoring still reads every active mapping. Until scoring uses the actual delivered set, rotating surplus banks fail the new consumer check. Configuration checks are point-in-time reads. Concurrent author edits and historical scoring recovery still need version protection. No calibration or retirement workflow change was made.

## Test preparation and tab highlight, 2026-12-29

After 7bc8297, iPhone screenshots showed rectangular selection backgrounds outside the curved bar. The tab bar now draws the selected pill inside a clipped container. Test, Home and Practice lead to the same in-tab instructions and readiness steps. Back returns to instructions or the previous tab. Preparation reads availability only. Active sessions take precedence, followed by existing unstarted sessions and the configured default. Only explicit start or resume opens the full-screen runner. Leaving requires confirmation and does not pause time.

All 34 mobile Node tests passed including read-only preparation and attempt priority. Confirm end-tab clipping, direct entry, Android back, iOS safe-area spacing, leave, resume and completion on devices. The consumer default provides question count. Duration is shown when supplied in the published title format. Other forms need structured timing metadata for exact pre-start time estimates.

## Approved Home and Me design, 2026-12-29

On feature/mobile-foundation after 7bc8297, five destinations replace the previous shell. Home uses the signed-in identity, optional photo, score masking, latest and average cards, comparable best, change since the previous eligible personal result and up to six attempts in chronological order. The chart indexes attempts rather than evenly spaced dates. Insights retains history and includes dated scores. Test opens protected delivery. Rankings uses the public list and private participation summary. Me uses account creation year, completed count and grouped settings sheets.

The dashboard query uses the same owner, assessment and scoring version filters for average, maximum and trend. The compiled service read two points from the local consumer history and the newest matched the displayed score. API build, five focused session tests, 33 mobile tests and Android and iOS Metro bundles passed. Verify on phones with zero, one and many results, masked values, photo fallback, modal keyboard, tab switching, score refresh after submission and large text. Existing account and native release checks remain outstanding. Next review question governance and form configuration before changing content.

## Mobile account settings, 2026-12-29

On feature/mobile-foundation after 7bc8297, Profile separates personal details, public identity, ranking privacy, passwords, signed-in devices, notification preferences and appearance. Public preview shows only public fields. Username maps to the existing profile slug and country uses the free-text location. Leaderboard participation and profile enablement are independent. The server decides actual visibility. Session management lists active sessions among the latest 25 and supports individual or bulk revocation. Sign-out requires confirmation.

Avatar editing supports public HTTPS photo links and removal. Existing relative web uploads and sharing need an HTTPS EXPO_PUBLIC_WEB_URL. The upload action belongs to the web application. Direct gallery uploads remain pending. Notification preferences persist via NestJS. Push delivery is separate.

Mobile TypeScript, ESLint, 33 Node tests and Android and iOS Metro bundles passed. Five anonymous GETs for account and leaderboard settings returned 401. Request tests used mocked responses. Verify private editing, profile visibility and withdrawal, photo loading, duplicate usernames, account switching, password changes and revocation between two devices with isolated users. No live account changes were performed.

## Prism mobile shell, 2026-12-29

After 7bc8297, Home, History and Profile share a themed header. The avatar opens Profile. The bell fetches the current consumer dashboard and first history page on demand. It shows up to three recent completions and a resume shortcut when applicable. No push, durable inbox or unread tracking is implied. Appearance follows the device by default and supports saved light and dark overrides. The shell uses existing routes and authorization. No API or database change.

Both Metro bundles include the new controls and both sets of logos. Mobile TypeScript, ESLint and 28 mobile tests passed, including mode selection and palette contrast checks. Verify Android and iPhone with large text, screen readers, theme changes during an attempt, cold start, failed connectivity, retry, sign-out and account switching. Next expand account controls using existing authorized contracts.

## Prism identity, 2026-12-29

After 7bc8297, D3 was selected. [Prism guidelines](DESIGN_SYSTEM.md) cover artwork, palette and typography. Mobile welcome, authentication, consumer and assessment headers use the new identity. Expo configuration resolves the new iOS, Android and splash files. The Next.js site remains unchanged.

Mobile TypeScript, scoped ESLint and 25 mobile tests passed. Both Metro bundles returned 200 with both logos. Verified artwork dimensions, transparency and adaptive bounds. Check device rendering, release launch and launcher masking before sign-off. Next extend shared components and plan web adoption.

## Product architecture, 2026-12-29

On feature/mobile-foundation after 7bc8297, [requirements](PRODUCT_REQUIREMENTS.md) and [navigation](MOBILE_NAVIGATION.md) establish five target destinations, screen ownership and eight journeys. Live tabs remain Home, History and Account. Branding is next. No commercial policy, publication, retirement or scoring changes were applied.

Mobile assessment selection, instructions and history display the existing published practice name as Reasoning practice with its duration and question count. Instructions and completion explain the uncalibrated estimate and ranking exclusion. This presentation mapping uses the existing title prefix. Move to explicit form metadata before supporting renamed practice versions. Stored titles and web presentation remain unchanged.

Mobile TypeScript, ESLint and 25 Node tests passed. Android and iOS Metro bundles returned HTTP 200 with the new title and without the previous internal notice. Physical rendering and admin retirement workflows remain unverified. Confirm eligibility, history preservation and device access before navigation rollout.

Snapshot taken 2026-12-28 on feature/mobile-foundation at 7bc8297 plus local edits. See the [workflow](../AGENTS.md) and [roadmap](ROADMAP.md). This is a working-tree assessment. A clean checkout of this revision excludes the untracked mobile application.

## Mobile login follow-up, 2026-12-28

On feature/mobile-foundation after 7bc8297, an empty EXPO_PUBLIC_API_URL prevented requests before fetch. The development client now infers port 3001 from the private IPv4 Metro host when no explicit address is set. Public hosts and tunnels require explicit configuration. Releases still require HTTPS. Both Android and iOS Metro bundles served the updated client. A Node check supplied the actual Metro manifest in place of native Constants and confirmed that a synthetic invalid login reached the live NestJS API and returned 401. All 10 mobile tests passed. The user confirmed successful sign-in on a physical iPhone in Expo Go. The protected account screen displayed the role and Sign out button. Session restoration, refresh, actual sign-out and Android sign-in remain unverified. The LAN commands below are optional overrides for a different API host or port.

## Consumer dashboard, 2026-12-28

Working tree on feature/mobile-foundation after 7bc8297. The protected account route now shows consumers paginated assessment history, a refresh action, per-assessment summaries, profile name editing and sign-out under My account. Other roles keep the original account view. Deploy the updated API with mobile. GET /sessions?view=history selects only personal history fields, while GET /sessions/:id/candidate-summary controls score visibility. PATCH /account/profile accepts the trimmed name. Native assessment delivery remains out of scope.

Checks passed for 13 mobile tests, 10 API history and role tests, 28 RBAC integration tests and both Metro development bundles. All three live routes denied anonymous access. Still needed on iPhone and Android with signed-in consumer fixtures: empty and multi-page history, visible and withheld summaries, profile persistence, restart, sign-out and a second account. The previous iPhone login report predates this dashboard.

## Android history follow-up, 2026-12-29

On feature/mobile-foundation after 7bc8297, the phone showed the authenticated dashboard but history failed. The NestJS process on port 3001 predated the new history query. It was restarted with the updated build. The exact mobile query passed the strict validation pipe and the compiled service read an empty page for a synthetic owner against local PostgreSQL. Anonymous history still returned 401. The original authenticated HTTP status was unavailable, so confirm the cause by retrying on the phone. History now distinguishes version, authentication, permissions and connection errors. All 14 mobile tests and 3 focused history tests passed. If a local API process predates a DTO change, restart the API from apps/api with corepack.cmd pnpm run start:dev and check /health before retrying.

## Consumer navigation, 2026-12-29

The Android screenshot confirmed a successful personal history response with zero assessments after the API restart. On feature/mobile-foundation after 7bc8297, consumers now have protected Expo Router tabs for Home (two most recent assessments), History (paginated results) and Account (profile editing and sign-out). Existing account links redirect consumers to Home. Other roles retain the account screen. Both development bundles include the tabs and all 14 mobile client tests passed. Verify the menu on phones, Android back navigation, profile editing, sign-out and populated history.

## iPhone connectivity follow-up, 2026-12-29

The user reported a subsequent iPhone connection or API-address failure while Android sign-in worked. On feature/mobile-foundation after 7bc8297, development builds now check Expo Go debuggerHost and the private IPv4 Expo launch host when hostUri is missing. Explicit configuration still wins and release builds require HTTPS. Added iOS LAN troubleshooting on transport errors. Both bundles served the change, 16 client tests passed, and a Node simulation using the iOS manifest without hostUri reached NestJS login validation. Safari reached the API, but the homepage reported no configured address. Added a private LAN fallback using the Metro bundle origin and a development-only manual setup screen before session restoration. The user confirmed successful iPhone consumer login after restarting Expo Go. The exact discovery source used on the device was not observed. All 17 client tests passed. A separate Node simulation reached live API validation after manual setup. Manual configuration lasts only for the current app process.

## Mobile consumer assessment delivery, 2026-12-29

Working tree on feature/mobile-foundation after 7bc8297. Home opens a protected assessment screen. Consumers can select the configured public default or their own unfinished personal sessions. GET /sessions?view=attempts excludes invitations, campaigns and inactive or nonpublic forms. The mobile flow uses the existing start, resume, response, finalise and candidate-summary contracts. Multiple-choice answers are sent immediately, with navigation blocked during a save or until an unconfirmed answer is retried. Only acknowledged answers are recoverable. The API serializes writes with session closure, checks its deadline and verifies public session tokens as well as signed-in ownership.

- Passed 23 mobile tests, 16 focused API tests and 28 RBAC integration tests, plus API and mobile typechecks, targeted lint and both Expo development bundles.
- A temporary PostgreSQL 16 instance with a synthetic two-section form exercised the mobile delivery functions against compiled NestJS services and the scoring pipeline. Verified revision, restoration, completion, persisted summary access, unrelated-user denial, timeout and late-write denial. This used a service adapter and synthetic identity, without the HTTP login or phone UI. The temporary database was removed.
- Local development database inspection found zero assessment forms and no default. An administrator needs to publish an approved active form and select it at /internal/admin/consumer-assessment. No live form or default was created. Test Home > Open assessments on Android and iPhone, including empty availability, recovery, backgrounding, interrupted saves, image readability, final submission and History.
- Timing follows the existing server contract. NestJS starts one deadline using the first selected section and closes the session at expiry on a subsequent server check. Section changes do not grant more time. Separate section clocks, offline answer queues, invited mobile delivery and psychometric equivalence across devices remain outside this implementation. The Python service authentication blocker remains open.

## Development assessment bank, 2026-12-29

On feature/mobile-foundation after 7bc8297 the local default is now **Development practice (12 questions, 10 minutes)**. This supersedes the empty database observation above. The local setup used the item bank, form publication, audit and consumer-default services in a serializable transaction. It created a disabled, passwordless attribution record (dev-practice-publisher-v1, PLATFORM_ADMIN) with no sign-in or session. No existing account was changed. Review the default at /internal/admin/consumer-assessment.

- Eight original abstract and eight numerical questions. Six per section are active and mapped. Four remain draft reserves. The scoring builder currently reads all active mappings, so keep the active map count equal to the number delivered. Item order is fixed. The existing timer starts once and continues across both sections. Each section carries 600 seconds because the initial section supplies the deadline. The scoring request for this practice version uses the single 600-second budget with no individual domain deadlines. A regression test checks the normal timing path remains unchanged.
- The version label dev-practice-v1 is reserved for uncalibrated development material. Persistence excludes this label from leaderboard eligibility. The mobile introduction and completion views display a practice notice. Never interpret these results as validated IQ measurements.
- Verified publication and repeat execution locally. An isolated PostgreSQL 16 test used mobile delivery functions, NestJS services and the scoring pipeline. It verified 12/12 for the keyed answers, both domains, no answer keys in the candidate payload, saved revisions, resume, finalisation, timeout, owner-only summary and ranking exclusion. Checked 27 Node tests and 16 focused API tests. Both Expo bundles contained the notice. The test used a service adapter, not an authenticated phone or web browser.
- From apps/api after compiling the API, run `node --env-file=../../.env.api prisma/development-assessment.mjs` for a read-only check. Only to provision an approved local development database, append `--apply`. The script refuses a different or disabled default and checks an existing practice installation without overwriting it. Run `node --test --test-isolation=none prisma/practice-bank.test.mjs` for bank checks. Keep the general seed separate.
- Device QA still pending. On Android and iPhone open Home > Open assessments, read instructions, begin, change an answer, leave after a confirmed save, resume, submit and check History. Test another attempt through timeout and verify the web dashboard sees the same history.

## Decision for the next batch

Prioritise the internal scoring authentication gap and restore a trustworthy API test baseline. Physical mobile authentication QA can proceed independently with a development mailbox. No production release or full end-to-end completion is claimed.

## Evidence from this review

| Area           | Observed result                                                                                                                                       | Boundary                                                                                                                                                        |
| -------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| TypeScript     | API, web and mobile tsc checks completed without diagnostics                                                                                          | No browser or device execution implied                                                                                                                          |
| API Jest       | 16 tests passed in role guard and internal tooling permissions suites. One controller suite failed to load                                            | Overall unit command failed                                                                                                                                     |
| API RBAC       | 28 integration tests passed                                                                                                                           | Test controllers and identities exercise role enforcement. Real tenant data still needs coverage                                                                |
| Mobile         | All 8 Node auth tests passed                                                                                                                          | Mock HTTP and pure client behavior, including concurrency, expiry, link parsing, logout and retry limits                                                        |
| Psychometrics  | 12 pytest tests passed with one warning                                                                                                               | Checked-out sources mounted read-only into an isolated container using the existing service image. Covers health, production configuration and scoring fixtures |
| Local services | Compose listed postgres, redis, minio and psychometrics running. API health reported database and Redis connected. Object-store liveness returned 200 | No authenticated file transfer or recovery exercise                                                                                                             |
| Access checks  | Anonymous API /auth/me and Python /health returned 401                                                                                                | No successful live login or internal scoring request in this review                                                                                             |

The previous mobile pass also passed Prettier, ESLint, Expo typecheck and lint, plus Android and iOS production exports. The workstation reached the running API on loopback and its LAN address. Empty bodies returned 400 on seven public auth POST routes. Anonymous logout and profile requests returned 401. Those checks covered routing and rejection behavior only.

## Implementation traced in source

- **Identity and access.** NestJS 11, Prisma 7, PostgreSQL and ioredis underpin users, organisations, invitations, audit and session handling. Next.js 16.2.4 with React 19 and next-auth 5 beta uses credentials and refresh in apps/web/src/auth.ts. The verification route forwards tokens to NestJS. Successful email delivery, replay handling, multi-role redirects and tenant isolation still need live tests.
- **Mobile.** Expo SDK 58, React Native 0.88 and Expo Router provide the welcome screen, login, consumer registration, verification and resend, forgot/reset password and a guarded account screen. The server assigns the consumer role. See apps/mobile/src/app/\_layout.tsx and src/auth/{client.ts,screen.tsx,session.tsx}. SecureStore holds the native refresh token. The access token stays in memory. Startup refresh, foreground profile checks, pre-expiry refresh, one retry after 401, sign-out and failure states are wired. NestJS currently reuses the refresh token. A prior fix makes deletion failure retry sign-out without restoring the saved token. No native assessment journey has been verified.
- **Delivery and results.** The web assessment client and live shell use session access, save and finalisation paths. NestJS sessions and responses implement start, resume, finalise, access checks and transactional writes. Finalisation attempts psychometric scoring on a best-effort basis. Python dispatches baseline or IRT scoring. NestJS also has separate score and report upserts and candidate result visibility logic. Verify which persisted result each screen consumes, especially after scoring failure.
- **Other product surfaces.** API modules and web routes cover consumer dashboards, leaderboard preferences, employer campaigns, participant access, invitations, item governance, internal administration and reports. Permission tests cover a subset. Exercise actual workflows before marking these complete. The storage strategy describes file delivery, but a persisted report record alone cannot confirm PDF generation or retrieval.

## Known defects and coverage gaps

1. **Release blocker.** apps/psychometrics/app/routers/system.py requires an internal token. The scoring router lacks that dependency and tests/test_scoring.py accepts valid unauthenticated requests with HTTP 200. The NestJS scoring client already sends an internal header. Review token configuration across services and enforce it for scoring. This finding concerns the checked-out service, not a claim about public deployment exposure.
2. **API test baseline.** Jest cannot parse the ESM export from jose 6.2.3 when app.controller.spec.ts loads the JWT guard. That unit fixture also lacks Prisma and Redis providers for AppService. Both the unit and app.e2e-spec.ts still expect Hello World! while the service returns IQMeridian API is running. E2E was not run. Repair the harness without weakening real guards.
3. **Automation.** CI uses Node 24 and pnpm 10.33.3, generates Prisma Client and runs lint, typecheck and build. It has no explicit test step. Web has no test script. Mobile has no package test or typecheck script. Turbo alone misses Python and mobile checks. Web build, browser QA and full repository lint were outside this records review.
4. **Devices.** Android platform tools were unavailable. Physical Android testing remains pending. The iPhone result above supersedes the initial device baseline. The mobile environment file was empty at the previous check. Use temporary shell variables. Expo Go supports pasting full email links in the implemented forms. OS-level link association remains unverified. Reset is capped at 128 characters on mobile to match login even though the reset DTO accepts 160. Reconcile limits across clients and API.

## Work preserved for review

Before the records were added, the working tree contained a repeated-token guard in apps/web/src/app/verify-email/email-verification-panel.tsx, a switch to pgsty/silo for the minio service in docker/docker-compose.dev.yml, changes to pnpm-lock.yaml and the untracked apps/mobile directory. Review image compatibility, lockfile changes and all mobile source and asset inclusions before staging. Keep local environment and generated files excluded.

## Next verification run

Use the [roadmap acceptance criteria](ROADMAP.md). For mobile, start the development API if needed with `corepack.cmd pnpm --filter api run start:dev`. On both phones open the API root using the computer's current LAN IPv4 address on the same trusted Wi-Fi. In PowerShell replace the placeholder with that address and use the actual API and web ports.

```powershell
$env:EXPO_PUBLIC_API_URL = 'http://<LAN-IP>:3001'
$env:EXPO_PUBLIC_WEB_URL = 'http://<LAN-IP>:3000'
corepack.cmd pnpm --filter mobile exec expo start --go --lan
```

Scan with Android Expo Go or the iPhone Camera and allow local network access. Use SDK 58-compatible clients and development accounts. Record OS, app revision, device, test result and redacted failure details. Keep real links and credentials out of the records. Update this page and the roadmap after verification.

## Score-first mobile Home, 2026-12-29

Working tree after 7bc8297. User confirmed the practice test works. Home now shows identity, latest scored personal completion, date, average across the matching form and scoring version, completed count, start or resume action and history. The consumer-only dashboard query excludes invitations and campaigns. Practice estimates remain uncalibrated. The local compiled service returned numeric practice values. API build, mobile typecheck, scoped lint, 24 mobile tests, 5 session tests and both Metro bundles passed. Verify signed-in rendering, a second attempt, resume and account switching on Android and iPhone.
