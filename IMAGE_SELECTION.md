# Choose the opening images

The portfolio opening is `opening.html`. The opening card images are replaceable files in the `images` folder:

- `images/perseus-pixel-art.png`
- `images/chromostereo-02.png`
- `images/chromostereo-03.png`

Replace those files with your own images, keeping the same filenames, and the cards will update automatically. Portrait or square images work best. `images/perseus-pixel-art.png` is a crisp red-and-blue pixel-art conversion with a transparent background. The portfolio uses `images/perseus-pixel-hero.png` behind the entrance text and `images/chromostereo-01.png` through `images/chromostereo-03.png` as section accents. Use images you own or have permission to publish.

The `index.html` terminal intro leads to `opening.html`; the opening page continues to `portfolio.html` after eight seconds, or visitors can use the **CONTINUE TO PORTFOLIO** link. You can change that timing in `opening.html` by editing the `content="8;url=portfolio.html"` value in its meta refresh tag, or remove that tag to leave the page open until the visitor continues.

## Entrance background

The terminal entrance in `index.html` uses a procedural animated dotted wave, recolored in electric blue to match the portfolio. It does not use the three selectable portrait images above.
