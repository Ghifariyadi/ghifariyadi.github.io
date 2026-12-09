# ghifariyadi.github.io

Personal site of Muhammad Ghifariyadi. Seven slides over one live 3D scene that changes shape as you scroll:

1. Everyone: one lit 3D pillar of dots, like a strip plot column; dots keep climbing and drifting off the top while idle
2. A random sample flows out of it into a treated pillar and a control pillar
3. What would have happened vs with the forecast: two pillars on one baseline (an illustration, not real data)
4. Two sliders, price and incentive: the knobs search, the completed-orders pillar grows, and they settle on the best setting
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
