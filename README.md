# dominikbucher12.github.io

Personal site and portfolio of Dominik Bucher — a Jekyll site served by GitHub Pages.
No theme, no CSS framework, no JavaScript dependencies.

## Editing content

| What | Where |
| --- | --- |
| Name, tagline, e-mail, social links, "available for freelance" badge | `_config.yml` |
| Career timeline | `_data/career.yml` |
| "What I can do" cards | `_data/services.yml` |
| Technology marquee | `_data/stack.yml` |
| Hero, intro paragraph, project cards, contact section | `_includes/home/*.html` |
| Blog posts | `_posts/` |
| Shared privacy policy for the apps (`/privacy/`, Czech at `/privacy/cs/`) | `privacy.md`, `privacy-cs.md` |
| Walkdrobe privacy policy and support page (`/walkdrobe/privacy/`, `/walkdrobe/privacy/cs/`, `/walkdrobe/support/`) | `walkdrobe/` |

The privacy and support pages are public but deliberately not linked from the rest of the site, and `noindex: true`
in their front matter keeps them out of search engines.

## How it is built

- `assets/css/site.css` — all styles, plain CSS.
- `assets/js/site.js` — a small scroll engine. Elements marked with `data-progress`
  receive a `--p` custom property (0 → 1) as they scroll, and CSS turns that into motion.
  With JavaScript disabled or `prefers-reduced-motion` set, every section falls back
  to its finished state.

## Running locally

```sh
bundle install
bundle exec jekyll serve
```
