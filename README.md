# seen-share

Static landing page for Seen share links, served by GitHub Pages at **https://share.seenappsa.com**.

- If the viewer has Seen, tapping **Open in Seen** opens the item in the app (`seenapp://…`). The page never redirects on its own.
- If they don't have it, they see a simple bilingual (Arabic/English) card and an "App Store — coming soon" note.

**No secrets.** This repo holds no app source code, no API keys and no Supabase keys, and it makes no API calls. The only external request is an optional poster image from `image.tmdb.org`.

## Files

- `index.html`, `404.html`: the same page. GitHub Pages serves `404.html` for every path that doesn't exist as a file, which is how `/movie/123` etc. reach the router. `404.html` is marked `noindex`.
- `app.js`, `style.css`: the router and the styles. No build step, no frameworks.
- `CNAME`: the custom domain.
- `.nojekyll`: stops Jekyll from dropping `.well-known/`.
- `.well-known/apple-app-site-association`: the universal-links file. It does nothing until an app build ships `applinks:share.seenappsa.com` in its Associated Domains entitlement.

## Link mapping

| Web path | Opens in the app |
|---|---|
| `/movie/<id>` | `seenapp://movie/<id>` |
| `/tv/<id>` | `seenapp://tv/<id>` |
| `/tv/<id>/season/<n>/episode/<m>` | `seenapp://tv/<id>/season/<n>/episode/<m>` |
| `/person/<id>` | `seenapp://person/<id>` |
| `/u/<username>` | `seenapp://user/<username>` |
| anything else | generic landing page, no button |

IDs must be numeric. Usernames must match `^[A-Za-z0-9_.-]{1,40}$`.

## Optional rich card (for a future app build)

An app build can add these query parameters to share URLs:

- `t`: the title. Shown with `textContent` only and trimmed to 120 characters.
- `p`: a TMDB poster path such as `/abc123.jpg`, matching `^/[A-Za-z0-9_-]+\.(jpg|png)$`. It is loaded from `https://image.tmdb.org/t/p/w342`.

Example: `https://share.seenappsa.com/movie/550?t=Fight%20Club&p=/pB8BM7pdSp6B6Ih7QZ4DrQ3PmJK.jpg`

Link previews in chat apps (Open Graph tags) are the same generic card for every link, because a static host can't produce per-item tags. iMessage can still show a rich preview if the app attaches its own preview metadata when sharing.
