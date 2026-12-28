# PhotoSwipe 5.4.4

Source: the unmodified files bundled with this site's `hugo-theme-reimu` at
`static/resources/photoswipe@5.4.4/dist/`. Those correspond to the npm package
`photoswipe@5.4.4`, the version previously loaded by `hugo-theme-stack` from
`https://cdn.jsdelivr.net/npm/photoswipe@5.4.4/dist/`.

Vendored files:

- `photoswipe.css`
- `photoswipe.esm.min.js`
- `photoswipe-lightbox.esm.min.js`

The original version and copyright headers remain in the distributed files.
PhotoSwipe is by Dmytro Semenov (https://photoswipe.com) and is distributed
under the MIT License. See `LICENSE` in this directory.

The Stack integration override at
`layouts/_partials/article/components/photoswipe.html` uses Hugo's asset
pipeline to fingerprint and serve these files locally. Its dynamic imports and
on-demand stylesheet behavior are intentionally unchanged.
