# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Stack

Static HTML/CSS/JS (user's choice, 23. 11. 2026). Separate `.html` pages, one shared stylesheet and one shared script, no build step. Colors and fonts live in CSS custom properties in one place so the final VF identity can replace them.

## Users

- **Major donors, companies, foundations** (priority 2027): evaluating whether to give a significant gift; need trust, clarity on where money goes, a personal contact.
- **Smaller donors** (from 2028): want to give any amount quickly, later buy a step ("Schody do nebe").
- **Public and future visitors**: follow the project for six years until opening; sign up for news, leave a message in the time capsule.
- **Stakeholders and opinion makers**: need facts, team, financing transparency, press materials.

## Product Purpose

Website of Nadační fond Vltavské filharmonie (vltavskafilharmonie.foundation) plus campaign landing page vydrzte.cz. School project (UTB) based on the NFVF brief. Launches 04/2027; construction starts 2028, trial operation 2033, first season 2034. Job: keep people's relationship with the project alive for six years and support fundraising. Success: donations, partner meetings, newsletter and campaign contacts (vydrzte.cz KPI = contacts, it collects no donations).

## Positioning

The foundation's site carries relationship, values, story and support; the city's vltavskafilharmonie.cz carries facts, construction, technology. Core story "Stavíme spolu" (the building rises before our eyes, everyone can own a stone in it); for 2027 "Čas jako hodnota" (timeline, countdown, time capsule). Key message: donations go directly to construction, they do not pay for quality and give no influence over programme or operation.

## Capabilities and Constraints

- Content, structure, menu, section order and copy are final and approved: source `../nfvf-web/podklady/NFVF-obsah-a-struktura-v3.md`. Copy is Czech, verbatim. Communication about the project is Slovak.
- Pages: Úvod, Příběh, Cesta, Partnerství, Magazín, Galerie, Kontakt, Podpořte (header CTA), Děkujeme, Ochrana osobních údajů, 404; separate vydrzte.cz with its own header and tone.
- One home per topic (Transparentnost → Příběh, Kdo podporuje → Partnerství, Časová schránka → Cesta, Deník stavby → Magazín, Pro média → Galerie).
- "od 2028" / "od 2031" content is shown now as an inactive preview.
- Donation stream in hero is a simulation; payment gateway, transparent account number, fundraising goal, annual report are pending from the client.

## Brand Commitments

- Logo: Vltava Philharmonic Hall Prague, blue (`img/logo-vfh-modra.png`), no Prague logo. Final VF identity (logo, type, colors) not yet delivered.
- Accent: VF blue, working value `#0096ff` (also evokes the Vltava); ~3:1 on light, never for body text.
- Character (from the brief): light, calm, material, contemporary. A cultivated cultural institution with technological detail; not an official/government site, not an e-shop. Depth from light, shadow and frosted glass, not from colour. Photo colour: stone, concrete, wood, water, Prague, Vltava.
- Rules: glass only over photo/image, never over an empty background; neumorphism only on controls; "Partitura" motif (dots as notes, lines) only as detail.
- Rejected, do not repeat: radial-blur cursor, "scroll down" arrow in hero, blue second sentence of H1, white logo over video, "DOKONČENÍ" label at 2033, point-cloud/gaussian-splat hero, full-column white strips behind text, fonts Doto, Sentient, Rowan.
- Fonts: free to propose new (user, 23. 11. 2026).

## Evidence on Hand

- Hero video `fotky/hero-vf.mp4` + poster `fotky/hero-vf-poster.jpg` (evening square, people).
- Visualisations (BIG): river views at dusk/fog/night (`fotky/VLF-Pohled-z-Hlavkova-mostu…jpg`, `hero-vf-hmla.jpg`, `hero-vf.jpg`, `big-vltava…jpeg`).
- 24 small (520 px) photos in `fotky/os/`: exteriors, foyer, main and school hall, public space, competition announcement, site visits, public participation. Rights to be verified.
- Real quotes (Hrůša, Netopil, Řehák, Ingels, Tůma, Hanč) and ResSOLUTION 1/2026 survey figures in the content source.
- Absent, must not be fabricated: supporter logos/names, construction photos, team portraits, article images, magazine covers.

## Product Principles

1. Trust before the ask: every request for money sits next to where the money goes.
2. Time is part of the story: the six-year wait is shown, counted and shared, not hidden.
3. The building is the hero; people make it. Real visualisations, real people, Prague and the Vltava.
4. One place per topic; other pages link, never duplicate.
5. Future features appear honestly as previews with their year.

## Accessibility & Inclusion

WCAG AA (text contrast 4.5:1), legible element borders, `prefers-reduced-motion` respected, mobile equal to desktop.
