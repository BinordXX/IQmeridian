# IQMeridian product requirements

## Staff boundaries

Platform administration covers public test delivery, platform statistics, account lookup and personal security settings. Employers review their authorised organisations only. Hiring and internal workforce assessments require separate journeys. Participant types distinguish people, while campaign purpose requires explicit data. Do not infer hiring decisions from a test score or expose employer results through the consumer dashboard.

Phase 1 decision record, 29 December 2026. [Mobile navigation](MOBILE_NAVIGATION.md) assigns screens and actions. [Development status](DEVELOPMENT_STATUS.md) records implementation evidence. A requirement here describes the intended product. Show a feature only when its data, permissions and actions work end to end.

## Product promise

People can complete an assessment, understand their result privately, track comparable attempts and choose whether to appear in rankings. Practice stays available independently of ranking. Android and iOS share the same rules as the web for ownership, timing, results and eligibility. NestJS enforces those rules.

Use the person's real data and the published assessment instructions. Never ship fabricated scores, sample ranks, development labels, unfinished buttons or simulated purchases. When there is no result, explain what is available next. Preserve material limitations in plain language. Keep internal release names in administration and audit records. Use stable identifiers and explicit assessment metadata for policy decisions.

## Requirements and acceptance

| ID  | Capability                | Acceptance condition                                                                                                                                                                                                                                                                                         |
| --- | ------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| R01 | Brand and accessibility   | Logo, icon, splash, type, colour, charts, loading and error states share a design system. Light, dark and device themes preserve readable contrast. Support text scaling, screen readers, reduced motion, safe areas and non-colour cues.                                                                    |
| R02 | Identity                  | Registration, verification, recovery, sign-in, refresh and sign-out preserve role boundaries. Secure storage and account switching leave no previous user's data on screen. Relaunch and expired links have recovery paths.                                                                                  |
| R03 | Personal overview         | Show the latest scored personal completion by completion time, its date, comparable average, sample count and completed total. Resume takes priority over starting another attempt. Exclude invitations and employer results.                                                                                |
| R04 | Assessment delivery       | Show real availability, scope, instructions, duration and consent before starting. Persist acknowledged responses, respect the server deadline across interruptions and recover safely from uncertain submission. No answer keys on scored forms.                                                            |
| R05 | Results and history       | History includes permitted attempts with status, date and details. Distinguish pending, unavailable and withheld results. Enforce the same visibility on detail, export, sharing and notifications.                                                                                                          |
| R06 | Analytics                 | Compare only compatible scales and versions. Label practice separately. Show progression with two or more comparable points. A radar chart requires at least three supported comparable numeric domains. Offer a labelled table and retain bands when only bands exist. Never infer a missing value as zero. |
| R07 | Rankings                  | Opt-in only. Use the server's best eligible score and rank. Explain unranked and private states. Exclude practice. Withdrawal removes public exposure. Purchases cannot buy rank or override ranking restrictions.                                                                                           |
| R08 | Profile                   | Private identity and public display fields have separate edit and preview controls. Never publish private email, employer data or assessment history by default. Validate public media and links.                                                                                                            |
| R09 | Training                  | Separate practice material from secure assessment items. Allow explanations only where permitted. Daily goals and recommendations respect accessibility, time zone and available content.                                                                                                                    |
| R10 | Rewards and notifications | Award milestones once per qualifying event. Deduplicate notices, respect channel preferences and quiet hours, and recheck access when opened. Keep sensitive results out of lock-screen text.                                                                                                                |
| R11 | Account and privacy       | Users can manage credentials, sessions, privacy, data requests, accessibility and support. Require renewed authentication and explicit confirmation for sensitive changes. Explain deletion consequences and retention.                                                                                      |
| R12 | Access and payments       | First personal assessment free. Show server-provided next free date and available practice. Paid early access remains a proposal. Before charging, disclose price, currency, scope and renewal terms. Verify purchases server-side and recover interrupted transactions without double charging.             |
| R13 | Reports and recognition   | Issue reports only for authorized results. Certificates require validated assessment, issuer approval, verification and revocation. Expired or revoked shares reveal no private data.                                                                                                                        |
| R14 | Invitations               | Keep employer invitations distinct from personal tests. Verify identity, consent, expiry, device eligibility and disclosure policy before delivery. Route restricted assessments to the supported web journey.                                                                                               |
| R15 | Administration            | Authorized staff manage question and form versions through web administration. Platform and super admins can also review delivery and choose the default on mobile. Retirement prevents new use while preserving audit evidence, historical scoring and applicable in-flight session policy.                                                                                                      |
| R16 | Community                 | Public discovery, friends, challenges and sharing require explicit visibility rules, blocking, reporting and moderation before exposure.                                                                                                                                                                     |

## Score interpretation

Home uses the latest available personal score. The arithmetic mean includes that attempt and other scored attempts with matching form, form version, version label and scoring version. Completed count includes personal completions awaiting a score. The date belongs to the displayed score. Show a pending notice when a newer completion awaits scoring. Never use a personal average as a leaderboard score.

The current reasoning practice estimate is uncalibrated. Do not call it a verified IQ, diagnose ability or imply a change in intelligence from a score difference. Official comparisons, population percentiles, confidence intervals and certificates need appropriate psychometric evidence and approved interpretation. Validate domain coverage, item exposure, retest effects, fairness, reliability and norms before those claims.

## Administrative lifecycle

1. Staff review item content, alternatives, correct key, rationale, assets, domain, difficulty and exposure rules. Keep keys and secure material out of consumer payloads.
2. Assemble a versioned form with item mappings, delivery count, ordering, timing, scoring and reporting rules. Review and publish through authorized web controls. Select the consumer default separately.
3. Before retiring an item or withdrawing a form, identify affected live forms, default assignment and active sessions. Ensure a replacement or an explicit unavailable state. Block new starts against withdrawn content. Never silently substitute items during an attempt.
4. Preserve original snapshots, scoring versions and decisions. Audit actor, timestamp, reason and affected versions. Verify active-session handling and historical result access before rollout. Changing the default must not rewrite prior results.

The API exposes item retirement, form publication, activation and versioning. Verify the full administrative journey and retirement dependencies before claiming these safeguards are complete. No automatic publishing or retirement during application startup.

## Decisions reserved for approval

- Retake interval, when the interval starts, treatment of timeouts, early access fee, subscription tiers, allowances, regions, refunds and premium boundaries. No default waiting period or price is approved. Preserve existing access until policy is enabled.
- Eligibility windows, retest limits, tie handling, ranking groups and minimum population sizes for public comparisons.
- Official assessment validation, certificates, employer device support, social moderation, data retention and age eligibility. Each requires a separate readiness review.
