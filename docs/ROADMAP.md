# IQMeridian Web and Mobile roadmap

## Integration checks, 2026-12-30

Verify the feature branch on GitHub Actions with Node 24 before merging. Include the workspace typecheck for API test files alongside the separate mobile TypeScript check.

## Visual authoring, 2026-12-30

Private uploads and illustrated patterns are integrated for mobile administrators. Verify device selection, screen-reader descriptions, image size and session resume on Android, iPhone and web. Before release review distractors and difficulty independently, verify object backup and recovery, monitor unattached objects after interrupted uploads and validate concurrent delivery under load. Next implement safe replacement of questions used by active forms and exposure reporting.

## Mobile assessment management, 2026-12-29

Verify authoring on both phones and run a researcher submission through revision and approval. Validate image rendering on the consumer runner before publication. Next add a managed graphics library, version replacement for live dependencies and question exposure analytics. Published form combinations still require an explicit delivery definition. Keep retake and pricing decisions separate.

## Staff workspaces, 2026-12-29

Mobile admin tabs now include activity charts, shared account settings and form checkboxes for published combinations. The scoped employer overview is integrated. Verify chart selection, empty data and exact source contributions across reloads. Future combinations require reviewed delivery definitions. Verify all five tabs, account switching, preferences, revocation and public-test changes on both devices. Confirm denied access with two real employer memberships through the HTTP guards. Next define hiring and internal assessment purposes with explicit handling for legacy and mixed campaigns. Keep company invitations, result permissions and decisions separate from the personal test and public rankings. Then add campaign drill-down, invitation management and staff notifications.

## Product sequence agreed 2026-12-29

This sequence supersedes the earlier suggestion to move straight from Home to question configuration. The engineering milestones below remain parallel release requirements, including scoring security and automated checks.

| Phase                         | Dependency and exit criterion                                                                                                                                                                                                                   |
| ----------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 1. Product architecture       | Documented after 7bc8297. [Requirements](PRODUCT_REQUIREMENTS.md) map to [screen owners and journeys](MOBILE_NAVIGATION.md). Current navigation remains live.                                                                                   |
| 2. Brand identity             | D3 [Prism](DESIGN_SYSTEM.md) integrated on mobile after 7bc8297. Both bundles and asset checks passed. Verify installed icons, splash and scaled headers on devices. Web adoption pending.                                                      |
| 3. Design system and shell    | Prism themes, shared controls, consumer header and five destinations integrated. Inset active pill and in-tab readiness implemented after 7bc8297. Verify first and last tabs, navigation history, large text and timed transitions on devices. |
| 4. Identity and account       | Mobile settings integrated after 7bc8297. Client and bundle checks passed. Verify authenticated editing, privacy, security and account isolation on both devices. Direct photo upload pending.                                                  |
| 5. Home                       | Approved Home and Me design implemented after 7bc8297. Comparable trend and best verified through the service. Verify layout and account switching on phones.                                                                                   |
| 6. Assessment governance | Two six-section banks, combined draw, selected-item scoring requests and mobile admin selection verified locally at service level. Next verify device and browser attempts through Python scoring, then item retirement and version replacement. |
| 7. Analytics                  | Verify history migration, comparable trends and accessible domain displays against approved data.                                                                                                                                               |
| 8. Rankings                   | Verify consent, eligibility, withdrawal and public privacy. Global list connected. Verify visibility changes between devices.                                                                                                                   |
| 9. Training                   | Separate practice items, support permitted explanations and verify progress across restarts.                                                                                                                                                    |
| 10. Rewards and notifications | Verify deduplication, preferences, schedules and authorized deep links.                                                                                                                                                                         |
| 11. Membership                | Requires approved commercial policy. Verify free access, server entitlements, restoration and ranking independence.                                                                                                                             |
| 12. Reports and release       | Require validated claims, authorized sharing, revocation and all engineering release gates.                                                                                                                                                     |

### Engineering milestones

Proposed sequence based on the [2026-12-28 baseline](DEVELOPMENT_STATUS.md). These milestones complement the existing numbered QA documents. They do not authorise implementation, deployment or changes to assessment policy. Follow [AGENTS.md](../AGENTS.md) for every batch. Record passing evidence and unresolved exceptions in both records before advancing a milestone.

## 1. Secure scoring and restore automated checks | Next

**Dependencies.** Current NestJS and FastAPI clients, isolated fixtures, generated Prisma Client and reproducible pnpm installation.

**Deliverables.** Apply internal authentication consistently to scoring. Check that API and Python configuration resolve the same secret without exposing it. Retain the intended liveness behavior. Repair Jest ESM handling, controller providers and stale test expectations. Add explicit test jobs for API unit and RBAC, Python, mobile auth and mobile typecheck. Review the untracked mobile source and workspace lockfile together so CI can reproduce local results.

**Acceptance.** Missing and invalid service credentials are denied. Valid NestJS requests succeed for baseline and IRT fixtures. Invalid authenticated payloads fail validation. No score drift occurs on approved fixtures. API unit, role, isolated e2e and Python checks pass. A clean checkout runs the intended CI checks and detects a failing test.

## 2. Verify identity across web and both phones | Implemented in part

**Dependencies.** Development mailbox, test accounts and roles, reachable API and web origins, Expo Go compatible with SDK 58. Device QA can begin alongside milestone 1. Use the [LAN runbook](DEVELOPMENT_STATUS.md#next-verification-run).

**Progress, 2026-12-28.** [Mobile login follow-up](DEVELOPMENT_STATUS.md#mobile-login-follow-up-2026-12-28) verified LAN address discovery and live credential rejection. The user confirmed iPhone sign-in and the protected role display on feature/mobile-foundation after 7bc8297. Next, verify cold-start restoration and sign-out on iPhone, then repeat the full flow on Android.

**Follow-up, 2026-12-29.** [iPhone connectivity](DEVELOPMENT_STATUS.md#iphone-connectivity-follow-up-2026-12-29) was restored after a restart. The user confirmed consumer login on iPhone. Next verify cold-start session restoration and sign-out on both platforms.

**Deliverables.** Exercise the existing flows before adding features. Resolve discrepancies in validation, verification replay, refresh and session revocation. Add web journey coverage and mobile session lifecycle tests. Decide whether production links will use verified HTTPS associations and configure signed builds and a controlled domain if selected.

**Acceptance.**

- Register separate consumers on web, Android and iPhone. Reject login before verification. Resend, verify once and handle invalid, expired and reused links. Confirm role and destination from the API.
- In Expo Go paste full verification and reset URLs. Check both flows independently, including a wrong-flow link. Test browser completion as a fallback. Test signed-build link dispatch separately where configured.
- Confirm wrong credentials, generic recovery responses, password mismatch and reset. Verify the old password fails and the new one works. Verify revoked sessions cannot resume.
- Confirm cold restart, foreground refresh after expiry, temporary network loss, expired refresh, sign-out and storage deletion failure. A signed-out user cannot reopen protected content by back navigation or direct link. Check role and tenant denial with real fixtures. Record results separately for each platform.

## 3. Prove web assessment delivery and scoring | Pending integration evidence

**Dependencies.** Milestones 1 and 2, controlled assessment forms and versions, candidate invitations, consumer accounts and known scoring fixtures. Reconcile [API contracts](api/phase-6-api-contract.md), [phase 6 checks](phase-6-completion-checklist.md) and [candidate QA](phase-7-candidate-flow-qa.md) with current code.

**Deliverables.** Automate invitation and consumer entry, instructions, item presentation, response saving, timing, section transitions, recovery, submission, scoring and result display. Define recovery for completed sessions with missing scores. Document authoritative score and visibility sources.

**Acceptance.** Run abstract and numerical reasoning journeys. Refresh, disconnect and resume without lost acknowledged answers or extended time. Repeated finalisation and scoring retries produce consistent results. Simulate scoring outage and recovery. Check completion messaging, visible and withheld scores, and owner-only report access. Preserve unsupported-device restrictions.

## 4. Validate web dashboards, governance and storage | Pending journey tests

**Dependencies.** Stable assessment fixtures, test organisations and roles, reviewed object-store configuration and [storage strategy](docs/storage-strategy.md).

**Deliverables.** Verify consumer history and leaderboard privacy, employer participant and campaign workflows, invitations, staff and administrator controls, item review, research access and audit events. Trace report metadata to actual deliverables and implement missing scoped file handling where required.

**Acceptance.** Test allowed and denied actions per role across two organisations. Verify direct API access and UI navigation independently. Confirm leaderboard opt-out, report visibility, private file retrieval, denied cross-tenant access, missing-object handling and audit records. Exercise keyboard and responsive browser journeys.

## 5. Extend mobile beyond authentication | Consumer delivery in device QA

**Development bank, 2026-12-29.** The [local practice form](DEVELOPMENT_STATUS.md#development-assessment-bank-2026-12-29) is the active consumer default. The isolated service test verified scoring, recovery, access and ranking exclusion. Next complete physical Android, iPhone and web consumer journeys. Shared practice timing was verified at 600 seconds. Review active mapping versus delivered item counts and general timing policy before expanding to rotating or calibrated forms.

**Progress, 2026-12-29.** [Mobile consumer assessment delivery](DEVELOPMENT_STATUS.md#mobile-consumer-assessment-delivery-2026-12-29) now supports personal multiple-choice assessments using the server deadline. An isolated two-section service test passed through scoring and timeout. The development default is now configured. Run the device matrix before release. Verify readability, timing fairness and accessibility alongside the web reference. Employer invitations retain their existing delivery restrictions.

**Progress, 2026-12-28.** [Consumer dashboard](DEVELOPMENT_STATUS.md#consumer-dashboard-2026-12-28) implemented in the feature/mobile-foundation working tree. Focused client and API checks and both development bundles passed. Verify live history, summary visibility, profile updates and account switching on both platforms. The next entry on consumer delivery supersedes the original pending scope decision.

**Follow-up, 2026-12-29.** [Android history](DEVELOPMENT_STATUS.md#android-history-follow-up-2026-12-29) reached the signed-in dashboard but failed to load history. The development API was refreshed and the query tested with a synthetic owner. A subsequent Android screenshot confirmed the empty state. [Consumer navigation](DEVELOPMENT_STATUS.md#consumer-navigation-2026-12-29) now exposes Home, History and Account. Verify tab switching, Android back behavior, sign-out and populated results on devices.

**Dependencies.** Verified identity and stable authorised dashboard and results contracts. Native assessment delivery additionally requires a decision on supported forms, screen sizes, timing, accessibility and psychometric comparability.

**Deliverables.** Prioritise protected account, history and permitted results using the existing NestJS API. Implement only approved native assessment journeys. Retain the existing desktop eligibility policy until approved alternatives are validated.

**Acceptance.** Android and iOS show the same permitted data as web for the same account. Verify empty, loading, offline, retry and revoked-access states, accessibility and private data cleanup. For approved testing flows, repeat milestone 3 on both platforms including background interruptions. Otherwise provide clear eligibility guidance.

## 6. Release readiness | Pending earlier milestones

**Dependencies.** Accepted web and supported mobile journeys, reviewed production configuration, deployment targets, signed mobile builds and responsible release owners.

**Deliverables.** Prepare staging smoke tests, HTTPS and email-link verification, secret and log review, performance checks, observability, backup restoration, migration and rollback rehearsals in isolated environments. Document release and support procedures.

**Acceptance.** Reproduce builds and automated checks from a clean checkout. Record browser and physical device results, confirm private storage and internal service access controls, exercise recovery and document remaining risks with owners. Obtain explicit release approval before publishing.

## Keeping the roadmap current

For each verified batch, update the affected milestone with the date, revision or working-tree context, evidence link, remaining acceptance criteria and next dependency. Keep proposed scope distinct from accepted delivery. Reopen a milestone if a regression invalidates its evidence.

## Mobile Home and question configuration, 2026-12-29

After 7bc8297 the score-first Home passed focused checks. Confirm the latest score and matching average after two completions on each platform. Next review existing question inventory, answer options, domain coverage, publishing controls and versioning. Verify that changes to a draft preserve published attempts and keep practice estimates separate from calibrated results.
