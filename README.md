# SHIFT-KF — static build

A flat copy of the SHIFT-KF site: plain HTML, CSS, images and a little
JavaScript, with no PHP, no database and no server-side anything. It is here so
the site can be shown on GitHub Pages, which only serves files.

## Publishing it

GitHub gives each **account** exactly one user site, at `<username>.github.io`,
and that one is taken by the portfolio. There are two ways around that, and the
choice changes how this build must be made:

| Route | URL | `--base` to build with |
|---|---|---|
| **Organisation site** (recommended) | `https://<org>.github.io/` | `/` — what this copy already uses |
| Project site | `https://<username>.github.io/<repo>/` | `/<repo>/` |

The organisation route is better here. It serves from the root, so nothing has
to be rewritten; the name belongs to the project rather than to one person's
account, which matters for a university partnership that will be handed on; and
a free organisation can hold as many sites as the project ever needs.

### Organisation route

1. github.com → **+** → **New organization** → **Free** plan, name it e.g. `shift-kf`
2. In that organisation, create a **public** repository named exactly
   `shift-kf.github.io` (the repository name *is* the domain)
3. Push this directory to it:

   ```bash
   git remote add origin git@github.com:shift-kf/shift-kf.github.io.git
   git branch -M main
   git push -u origin main
   ```

4. Repository → **Settings** → **Pages** → Source **Deploy from a branch**,
   branch `main`, folder `/ (root)`

It is live at `https://shift-kf.github.io/` a minute or two later.

### Project site route

Same, but the repository can be called anything, it lives under your own
account, and the build has to be redone with the repository name as the base
path or every link and stylesheet will 404:

```bash
python3 ../drupal/scripts/build-static.py --out . --base /shiftkf/
```

## Rebuilding after a content change

Content is edited in Drupal and exported again. There is no way to edit the
published site itself — see the limits below.

```bash
# 1. serve the Drupal site locally
cd ../drupal/web
php -S 127.0.0.1:8080 -t . .ht.router.php

# 2. export over this directory
cd ../..
python3 drupal/scripts/build-static.py --out static-site --base /

# 3. publish
cd static-site && git add -A && git commit -m "Rebuild" && git push
```

## What this build cannot do

Going static costs three things. Two are replaced here; the third is not
replaceable and is the reason to keep the Drupal site alive somewhere.

1. **No admin interface.** Nobody can log in and publish a news item or a call
   on the published site. Every change happens in Drupal and is re-exported.
   This is the real trade-off: the editorial workflow built for the project
   does not exist on GitHub Pages.
2. **The filters are reimplemented in the browser.** News by category, and
   resources by type and free text, were Drupal views filters needing a server.
   They now filter the markup already on the page, so they behave the same way
   and work offline. Only what was exported can be filtered.
3. **The contact form needs a third party.** A static host cannot receive a
   POST. The form is wired for [Formspree](https://formspree.io) (free tier,
   50 submissions a month): make an account, make a form, and replace
   `FORMSPREE_ID` in `contact/index.html` with the id it gives you. Until then
   the page hides the form and shows the project email address instead, so a
   visitor is never left with a form that silently fails.

Also gone: site search, the sitemap's usefulness for a blocked site, and any
page that only existed behind a login.

## robots.txt

Set to `Disallow: /` on purpose. The copy is still placeholder text and the
photographs are stock images, so this should not be indexed yet. Delete those
two lines when the real content and licensed photographs are in.
