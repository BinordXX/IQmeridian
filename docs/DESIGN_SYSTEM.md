# IQMeridian · Prism

![Prism primary and horizontal signatures, light and dark](prism-review.png)

## Identity

The selected D3 mark pairs two faceted meridians with a four-point star. The opening between them stays transparent. The geometric wordmark uses custom outlines with a diagonal Q. Preserve the exact IQMeridian capitalization in text and accessibility labels.

Use the [primary signature](../apps/mobile/assets/prism/primary-on-dark.svg) for the welcome screen, the [horizontal signature](../apps/mobile/assets/prism/horizontal-on-dark.svg) for navigation and the [symbol](../apps/mobile/assets/prism/symbol-on-dark.svg) for compact spaces. Each has an on-light companion. Choose by background. The dark-surface artwork uses brighter facets. Use SVG for scalable artwork and transparent PNG for native display.

Keep one quarter of the symbol height clear on all sides. Preserve proportions, facet colours and spacing. Avoid shadows, outlines, added text or busy backgrounds. Use the symbol alone below 128 logical pixels of available horizontal space. Aim for at least 24 logical pixels for the symbol alone. Provide a separate accessible label for interactive controls.

## Colour and type

| Role     | Colour  | Use                                                  |
| -------- | ------- | ---------------------------------------------------- |
| Midnight | #061326 | Dark canvas, text on light surfaces, icon background |
| Pearl    | #F8FAFC | Wordmark and main text on dark surfaces              |
| Sapphire | #005CC4 | Primary light-surface blue and prism facets          |
| Cyan     | #00CDEA | Star on white                                        |
| Ice      | #16E4F7 | Star on midnight                                     |
| Action   | #22D3EE | Primary button with midnight text                    |
| Link     | #67E8F9 | Links and emphasis on midnight                       |

Keep cyan decorative on white. Use native system fonts with scaling enabled for interface text. Use 32–36 bold for page headings, 18–20 bold for sections, 16–17 regular with 23–25 line height for body text and 14 for supporting labels. Use tabular numerals for scores and clocks. Keep all functional text outside artwork.

## Asset production

Run `node apps/mobile/scripts/prism.mjs` from the installed workspace to regenerate the six vector masters, transparent PNGs and platform assets. The generator resolves Sharp through the web workspace's Next installation. No runtime image processing or external font is required. Keep the generated assets under `apps/mobile/assets/prism`.

Use the opaque square icon for iOS, separate adaptive foreground and white alpha mask over midnight for Android, and the transparent symbol on midnight for native launch. Leave corner masking to the OS. Validate the installed icon, themed icon and cold launch on both platforms in release builds. Check the header, back link, welcome and assessment screens with large text and narrow widths.

## Mobile shell

Use Profile > Appearance to select Device, Light or Dark. The default follows the operating system. The saved preference belongs to the installation and survives sign-out. Native storage uses a dedicated SecureStore key separate from credentials. The Expo web target uses browser local storage. If storage fails, the current selection remains usable and the picker reports the problem.

Use the semantic colours in apps/mobile/src/components/palette.ts through usePrism. Canvas and surface distinguish the page from its cards. Use accent for links, action with onAction for primary controls, and danger for failures. Themed style sheets are constructed once per palette. Use Action for primary and secondary operations, card for grouped information and Brand for the correct contrast variant. Buttons have at least 48 logical pixels of height. Keep recovery actions next to the failed operation.

The header bell opens recent assessment activity only. Fetch it on demand and close on navigation. Never infer unread status or claim a pending score is ready. The initial avatar leads to Profile. Keep timed delivery separate from the tab shell.

## Consumer navigation and score cards

Use charcoal #101114 and #202328 surfaces for dark consumer screens. Midnight remains the launcher background. Use paired cyan and sky cards with dark ink for the latest estimate and matching average. Maintain a legible practice disclosure. Keep the primary action above the shortcut row. In Me, center the portrait and group settings by purpose. Keep scroll content clear of the floating tab bar and bottom safe area.

The selected tab uses a rounded 56-point-high touch target inside a clipped bar with five points of inset on every side. Keep this bar visible during instructions and readiness. Present the timed runner full screen only after explicit confirmation.
