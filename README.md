# ghifariyadi.github.io

Personal site of Muhammad Ghifariyadi. Seven slides over one live 3D scene that changes shape as you scroll:

1. A city of trips with demand columns and CGK airport
2. The same city split into treated and control zones
3. Two ribbons over time: the −42% airport pickup wait
4. A response surface: price and incentive in, completed orders up
5. A globe, Jakarta to Berkeley, with the experience list
6. A drawer of small method glyphs, with the skills list
7. Contact

Live at **https://ghifariyadi.github.io**

- `index.html` for the content, `assets/style.css` and `assets/app.js` for the look and the scene
- Plain WebGL, no libraries, no build step, no tracking
- Land outlines come from Natural Earth (public domain), packed into `app.js` as a 1.5° land mask
- Respects `prefers-reduced-motion`; without WebGL the slides still read as text
- `cv.html` and the PDF resume sit alongside; `ocean.html` and `safari.html` are older versions
- Hosted on GitHub Pages from the `main` branch
