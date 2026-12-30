# IQMeridian mobile navigation

## Visual question creation

Tests opens Visual question and Graphics library. Choose a pattern type and variation to generate a diagram and four answers, then preview and save. The question editor also opens the library for the diagram and each answer. Upload requires a name and image description. Archive hides an asset from new selections while preserving its existing uses.

## Mobile assessment management, 2026-12-29

Tests opens inventory and links to Question bank, Assessment forms, Public test and Review queue. Create question opens a draft editor with preview. Assessment forms owns section selection, assignment, structure versions and publication. Public test retains checkbox selection for supported configurations. The back control and Android device back return to the previous view.

## Staff navigation

Platform tabs share the consumer navigation style. Home shows platform counts, Tests controls public delivery, Users searches accounts, Analytics separates campaign and personal completions, and Me manages sessions, preferences and appearance. Employer admins use a separate company overview with authorised company switching. Candidate and employee counts reflect participant types.

Phase 1 architecture, 29 December 2026. Applies to signed-in consumers on Android and iOS. Requirement IDs refer to [product requirements](PRODUCT_REQUIREMENTS.md). Screen names below are product destinations. Only the migration table describes current Expo routes.

## Five primary destinations

| Tab       | User question                        | Owns                                                              | Shortcuts                                                |
| --------- | ------------------------------------ | ----------------------------------------------------------------- | -------------------------------------------------------- |
| Home      | How did I do and what can I do next? | Private overview and next action                                  | Profile, notifications, history, latest result, practice |
| Analytics | How has my performance changed?      | History, results, comparisons and reports                         | Start another test, recommended training                 |
| Test      | What can I take now?                 | Personal assessments, practice, training and eligible invitations | Access options, completed result                         |
| Rankings  | Where do I stand?                    | Leaderboard, rank and public discovery                            | Public profiles, participation settings                  |
| Profile   | What do I share and control?         | Identity, achievements, membership, settings and help             | Public preview, personal ranking                         |

Use five visible, labelled tabs when all five destinations work. Analytics includes History as a first-level view. Test opens instructions or resume without starting a new clock. Profile contains Account. Public comparison has its own privacy boundary. Notifications open from the bell and settings open from Profile. Keep the bar out of timed delivery, authentication and sensitive confirmation screens.

## Screen and action inventory

Each row gives the owning screen. A shortcut opens the same screen with the same access checks. Child screens support back, cancellation and retry where appropriate. Expose only actions valid for the current state.

| Owner and child screen               | Information and controls                                                                                                                                                                                   | Requirements  |
| ------------------------------------ | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------- |
| Entry / Welcome                      | Brand, sign in, create account, terms, privacy                                                                                                                                                             | R01, R02      |
| Entry / Authentication               | Show or hide password, register, verify email, resend, forgot password, reset password, return to sign-in. Offer Apple or Google only after provider integration                                           | R02           |
| Shared header                        | Logo, personal avatar opens Profile, bell opens Notifications with unread count. Avoid repeating the avatar on Profile                                                                                     | R01, R08, R10 |
| Home / Overview                      | Name, latest score and date, comparable average, completed count, best and change when supported. Tap score for detail, rank for My rank, trend for Analytics, View history for History                    | R03, R05      |
| Home / Next action                   | Resume test, Take a test, Take another test or View availability. Show one primary action. Secondary shortcuts may show a daily challenge or recent achievement when available                             | R03, R04, R12 |
| Analytics / Overview                 | Time range, latest, previous, average, best and date, progression, consistency, accuracy, speed, completion time, weekly and monthly summaries, compare results                                            | R05, R06      |
| Analytics / Cognitive insights       | Domain bands, radar and accessible table, strengths, improvement areas, relevant reference group, recommendations, readiness where supported, practice selected skill                                      | R06, R09      |
| Analytics / History                  | Refresh, browse pages, filter by date, score, type and status, sort by date or score, clear filters, open attempt, resume where eligible, export permitted history                                         | R05           |
| Analytics / Result                   | Score, date, duration, classification, authorized percentile, interval and domain breakdown, scoring explanation, compare, retry pending retrieval, report issue, take another test                        | R05, R06      |
| Analytics / Reports and certificates | View, download PDF, share authorized report or result card, certificate history, issue date, number, QR verification, revoke share                                                                         | R13           |
| Test / Assessments                   | Automatically resolve unfinished attempts or the configured assessment, refresh, eligibility, free date, early access options, instructions and permitted familiarization material                         | R04, R12      |
| Test / Instructions                  | Scope, number of questions, time, difficulty if available, scoring use, consent, start or return. Confirm before starting the server timer                                                                 | R04           |
| Test / Active attempt                | Timer, warnings, question progress, accessible media, select or revise answer, saving state, retry save, previous, next, flag, question grid, report issue, leave and resume subject to deadline           | R04           |
| Test / Review and finish             | Flagged and unanswered counts, return to permitted questions, confirm submission, automatic expiry, pending receipt, open result, return Home                                                              | R04, R05      |
| Test / Practice and training         | Daily challenge, question of the day, quick session, category, difficulty, timed or untimed mode, personalized exercises, permitted explanations, goals, streak and practice history                       | R09, R10      |
| Test / Invitations                   | Pending, accepted and expired invitations, employer, deadline, accept, consent, supported device handoff, resume and permitted result                                                                      | R14           |
| Rankings / Leaderboard               | Global list, podium, top users, my position and best eligible score, nearby ranks, movement, search, refresh and eligibility rules. Region, country, friends and period filters only for supported cohorts | R07           |
| Rankings / My rank                   | Rank history, qualification status, join or leave via Privacy, public profile preview. Keep personal scores private when unranked                                                                          | R07, R08      |
| Rankings / People                    | Open public profile, follow, request or remove friend, compare shared results, challenge, manage private competitions, block and report                                                                    | R08, R16      |
| Profile / My profile                 | Photo, name, display name, user ID, email, verification, membership date, country, achievements, public preview, settings and sign out                                                                     | R08, R11      |
| Profile / Edit profile               | Upload, replace or remove photo, edit name, headline, bio, quote, location, website and display name. Save, cancel, preview, copy link or share published profile                                          | R08           |
| Profile / Achievements               | Badge collection, criteria, progress, personal bests, streaks, category and ranking milestones, weekly goals, monthly challenges, share permitted achievement                                              | R10           |
| Profile / Account and security       | Change or verify email, change password, two-factor authentication, biometric unlock or PIN, login activity, trusted devices, remove device, sign out everywhere                                           | R02, R11      |
| Profile / Privacy and data           | Public visibility, leaderboard participation, visible fields, result and achievement sharing, shared links, consent, export data, deactivate, reactivate, delete or cancel deletion where allowed          | R07, R08, R11 |
| Profile / Membership                 | Free access, compare plans, upgrade, manage subscription, restore purchases, invoices, receipts, promotions, referral invites and access history                                                           | R12, R16      |
| Profile / Preferences                | Light, dark or device theme, language, text size, reduced motion, sound, vibration, accessibility, clear cache, restore preferences. Preserve sessions and unsent answers                                  | R01, R11      |
| Profile / Notification settings      | Channel switches for push, email and in-app reminders, daily schedule, quiet hours, time zone, permission recovery and category preferences                                                                | R10           |
| Shared / Notifications               | Unread and all, open, mark read, mark all read. Results, reminders, goals, bests, rank changes, badges, challenges, reports, invitations, new content, security and announcements                          | R10           |
| Profile / Help and about             | FAQ, score interpretation, methodology, limitations, ranking and community rules, assessment guidance, support requests, bug reports, feedback, app rating, version, updates, terms and privacy            | R06, R11      |
| Web administration                   | Item review and retirement, form versions, publication, defaults, scoring governance, access policies and audit history. No consumer admin shortcuts                                                       | R15           |

## Journeys and edge cases

1. **First visit.** Welcome → register → verify → sign in → Home → Take a test → instructions → start. Empty Home shows the next action without invented metrics. Recovery links open the matching flow and return to authentication.
2. **Returning user.** Restore session → Home → Resume test when available. Otherwise show eligibility, then Take another test. When restricted, show the next free date and free practice. Display purchase options only for approved offers. Cancel returns without consuming an attempt.
3. **Interrupted test.** Wait for server acknowledgement or offer retry before leaving. Explain that time continues. On foreground or restart reload the server deadline and saved answers. On expiry recover final state before offering another submission. An uncertain payment or submission requires reconciliation before retry.
4. **Result.** Submission → permitted result or pending receipt → Analytics or Home. Refresh both views on focus. Pending scoring keeps the previous dated score visible. Withheld results never leak through chart, notification, export or share.
5. **Review.** Home → View history → filter → result → compare compatible attempts → insights → practice. Back restores filters and scroll position. An insufficient series shows existing values and explains what is needed.
6. **Public participation.** Rankings → eligibility → Privacy → choose public identity → preview → confirm → My rank. Withdrawal removes visibility. A shared profile link must recheck publication on open.
7. **Reminder.** Bell or notification → authenticate if necessary → check ownership and availability → open destination. Expired invitations or removed content return safely to the inbox. Never resume a timer automatically from a notification.
8. **Sign-out.** Profile → Sign out → warn about an active deadline → clear credentials, account state and navigation history → Welcome. Back and account switches must not reveal the previous person's details.

## Migration and acceptance

| Current route                                                       | Target behavior                                                                                                                         |
| ------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------- |
| /home                                                               | Retain as the consumer landing screen. Route shortcuts to their owner.                                                                  |
| /history                                                            | Keep old links working by opening Analytics with History selected. Preserve pagination and visibility rules.                            |
| /assessment                                                         | Keep existing start and resume links. Launch protected full-screen delivery from Test or Home without creating duplicate attempts.      |
| /profile                                                            | Profile groups personal details, public identity, ranking privacy, password, devices, notifications, appearance and confirmed sign-out. |
| /account                                                            | Platform and super admins enter /admin/home. Employer admins open a scoped company overview. Other staff retain the account fallback.                      |
| /login, /register, /verify-email, /forgot-password, /reset-password | Keep public authentication links, secure recovery handling and protected-route redirects.                                               |

The approved design now uses Home, Insights, Test, Rankings and Me. Insights owns the existing /history route. Use view=scores for trends and view=list for history. Test opens /test with the bar visible through instructions, readiness and results. /assessment redirects to /test. The timed runner covers the bar until completion or confirmed exit. Rankings uses /rankings. Me retains /profile and opens settings as full-screen sheets. Explore stays disabled.

Before release, exercise all eight journeys on Android and iPhone. Check Android back, iOS swipe back, cold and warm links, large text, screen readers, loss of connectivity, expired sessions, account switching and unauthorized roles. Verify a private user can use assessments without appearing publicly. The current implementation still needs device verification.
