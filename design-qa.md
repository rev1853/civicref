# CivicRef prototype design QA

Source design: [CivicRef · Ruang Referensi PPKn](https://stitch.withgoogle.com/projects/8599168900715076134), the most recently updated CivicRef project in Stitch.

| State | Stitch capture | Chromium capture |
| --- | --- | --- |
| Desktop search, filtered result, empty collection | `/tmp/civicref-stitch/{0,1,2}.png` | `/tmp/civicref-stitch/desktop-{search,results,empty}.png` |
| Course context, template choice, ATP editing | `/tmp/civicref-stitch/{3,17,18}.png` | `/tmp/civicref-stitch/desktop-{context-empty,templates,atp-edit}.png` |
| Mobile filters, loading, evidence | `/tmp/civicref-stitch/{22,23,24}.png` | `/tmp/civicref-stitch/mobile-{filters,loading,evidence}.png` |

Desktop implementation captures use a 1280 × 960 CSS viewport at 1×. The first four desktop Stitch captures are 1280 × 960 pixels. The template choice and ATP captures are 2560 pixels wide and were compared at half scale before fitting the combined view. Mobile implementation captures use a 390 × 884 CSS viewport at 1×. The mobile Stitch exports are 780 pixels wide and were normalized to a 390-pixel width. Loading and evidence have different source scroll positions, so the comparison used the visible controls and content in each state.

Side-by-side evidence is in `/tmp/civicref-stitch/desktop-compare-final.jpg`, `workspace-compare-final.jpg`, and `mobile-compare-final.jpg`. The mobile comparisons focus on the filter actions, loading feedback, and evidence sheet.

## Findings

- The prototype uses Merriweather and Plus Jakarta Sans from the Stitch design system. The desktop heading is bolder, and form labels, journal metadata, and article titles remain legible at the checked widths.
- The search form retains the original question and filter hierarchy. The desktop sidebar exposes course context, and sample articles provide a starting point before the first search. The cream canvas, green controls, light borders, and amber evidence accents carry through the four areas.
- The interface uses the same Material Symbols icon family as the mobile design and includes locally bundled fonts. The archive icon is also used for the favicon. The views use text and controls for the article and draft content.
- The initial mobile comparison showed that the search button sat above the expanded filter fields and that there was no direct clear action. The revised capture shows clear and apply actions after the fields, with an applied-filter count in the collapsed control. Both actions passed the interaction check.
- The ATP and Modul Ajar editors use editable fields, a simulated KKO review, and a plain-text export. The reviewed draft and its optional APA 7 reference are available after reopening the editor.

## Browser checks

Chromium passed search with and without filters, loading, no results, simulated interruption and retry, evidence and DOI links, citation and quote copying, collection persistence, course-context validation and ranking, both template drafts, KKO review, and plain-text download. The standalone file entry also passed a search. Mobile widths of 390 and 320 pixels and tablet widths of 736, 820, and 920 pixels fit without horizontal overflow in the checked views. No page-console errors remained after adding the favicon.

final result: passed
