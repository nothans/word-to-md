# Vendored libraries

Pinned copies, served from this repo so the page needs no CDN and keeps working offline.
To update one, download the new version from the same path, rename the file with its version, update the `<script>` tags in `index.html` and `test/index.html`, and run the tests.

| File | Library | Version | License | Source |
|---|---|---|---|---|
| `turndown-7.2.5.js` | Turndown | 7.2.5 | MIT | https://cdn.jsdelivr.net/npm/turndown@7.2.5/dist/turndown.js |
| `turndown-plugin-gfm-1.0.2.js` | turndown-plugin-gfm | 1.0.2 | MIT | https://cdn.jsdelivr.net/npm/turndown-plugin-gfm@1.0.2/dist/turndown-plugin-gfm.js |
| `marked-18.3.0.umd.js` | Marked | 18.3.0 | MIT | https://cdn.jsdelivr.net/npm/marked@18.3.0/lib/marked.umd.js |
| `purify-3.5.0.min.js` | DOMPurify | 3.5.0 | MPL-2.0 or Apache-2.0 | https://cdn.jsdelivr.net/npm/dompurify@3.5.0/dist/purify.min.js |

Turndown and its GFM plugin are by Dom Christie (https://github.com/mixmark-io/turndown), Marked by the MarkedJS team (https://github.com/markedjs/marked), DOMPurify by Cure53 (https://github.com/cure53/DOMPurify).
