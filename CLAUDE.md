# CLAUDE.md: Inference guide

Instructions for any assistant (or person) editing this repository.

## Standing rules from the owner

1. **The last page is always the references page.** `sources.md` stays the final entry of `_data/nav.yml`. It is
   generated from `_data/sources.yml`; add a source there and its id to the `src` list of the page that uses it.
2. **The appearance selector is a paint-palette icon, icon only.** Never a label, never "Aa".
3. **Content comes first.** Every chapter has at least one figure or live lab that explains something, a
   "Check yourself", a summary for a ten-year-old with something to try, and its sources.
4. **Nothing appears out of nowhere.** The Big Picture comes first. New terms go in `_data/glossary.yml`.
5. **Numbers are honest.** A number is computed by `assets/js/core.js` (tested), read from PyPI, or cited. Say when
   sources disagree. Speed-ups a project reports about itself are called reports.
6. **Plain words.** Short sentences, no hype, no emoji, no small capital labels over headings.

## Build and check

```bash
bundle exec jekyll build --baseurl /inference     # LC_ALL=C.UTF-8
node tools/test_core.js                           # lab arithmetic and the numbers quoted in chapters
python3 tools/check_site.py                       # structure, ids, links, sources-last, palette icon
node tools/shoot.js http://localhost:4000/inference   # render every page at two widths (Playwright)
python3 tools/pulse.py                            # refresh version numbers from PyPI
```

## Layout

- Pages are Markdown with front matter: `title, dek, hero, quiz, ten, try, src`. The layout adds everything else.
- `_data/nav.yml` order and numbering; `site.yml` themes and fonts; `tools.yml` the Interchange; `chips.yml` the
  hardware table; `pulse.json` versions; `glossary.yml`; `sources.yml`.
- `assets/js/core.js` pure functions; `figs.js` figures (`V.fig`) and labs (`V.lab`); `bigpic.js` the Big Picture;
  `interchange.js` the tool map; `viz.js` and `kit.js` shared helpers and page behaviour.
- `assets/css/kit.css` structure and themes (shared with sibling guides); `site.css` this guide's identity:
  airport wayfinding, yellow plates, Overpass and Gentium. `warmth.js` is shared byte for byte with the other guides.
- File names are URLs. Keep the old numbered names even where the chapter number differs.

## Footer bar and search tags

- `assets/js/footbar.js` adds Star, Bookmark, Share, Cite and the visitor count after the feedback link. The file is the same
  in every guide: change it everywhere at once.
- `_includes/seo.html` writes the canonical address, preview card and citation tags. The preview picture is
  `assets/social.png` (1200 × 630, a screenshot of the home page): retake it after a redesign.
