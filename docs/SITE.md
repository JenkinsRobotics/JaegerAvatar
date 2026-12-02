# Jaeger Avatar project website

`docs/index.html` is the Jaeger ecosystem's standard site template (from
Jaeger-Template's `docs/index.html`) filled for Jaeger Avatar. All CSS and
JavaScript are inline; keep the template's CSS variables, sections and scripts
as they are and change content only. Add or remove feature cards, architecture
boxes, install steps and roadmap milestones as the content needs.

Canonical source: `docs/index.html` on `master`, edited on `dev`. The existing
`gh-pages` branch publishes `index.html`, `assets/`, `.nojekyll` and `SITE.md`
at its root. Keep that one publishing route; do not also enable a Pages Actions
workflow or switch the source to `master/docs` without an explicit deployment
change.

Site URL: https://jenkinsrobotics.github.io/JaegerAvatar/

## Content rules

Every claim on the page comes from `README.md` and
`dev/docs/reality/STATUS.md`. Commands match `run.sh`. Things that are not done
stay in the dashed `feature dev` cards and in roadmap milestones marked
planned; do not move one into the main feature grid until it is in a release.

## Preview and check

```sh
python3 -m http.server 8898 --bind 127.0.0.1 --directory docs
python3 scripts/check_site.py
git diff --check
```

Open http://127.0.0.1:8898/ . Check the navigation anchors, a phone-width
viewport (no sideways page scroll; long commands scroll inside their box) and
reduced-motion mode.

## Publish

Commit the checked source on `dev` and release it to `master`. Update the
existing `gh-pages` branch with the same `index.html`, `assets/`, `.nojekyll`
and `SITE.md` at the branch root. Never overwrite the branch from a stale head;
use a fast-forward or an expected-head check. Look at the public page after
GitHub's Pages build: preparing the source does not prove it was published.
