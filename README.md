# Portfolio photographie printemps 2026

Portfolio photographique immersif de Mathieu Chow, construit comme une traversée visuelle entre noir et blanc, cinéma 35 mm et esthétique franco-chinoise. Les images ont été prises au printemps en Chine et sont présentées dans un site one-page statique, avec une progression verticale puis horizontale.

Site publié : https://oopslurp.github.io/pf-photo-spring26/

## Aperçu technique

- Vite pour le build statique
- GSAP et ScrollTrigger pour la chorégraphie du scroll
- Lenis pour le lissage de navigation
- WebGL pour la transition de brûlure de film entre photogrammes
- Images web optimisées dans `public/photos/`
- Déploiement GitHub Pages via GitHub Actions

## Installation locale

```bash
npm install
npm run dev
```

Le serveur local démarre généralement sur `http://localhost:5173`.

## Build

```bash
npm run build
npm run preview
```

Le build de production est généré dans `dist/`.

Pour reproduire le build GitHub Pages localement :

```bash
$env:GITHUB_PAGES='true'
npm run build
```

## Photos

Les photos publiées vivent dans `public/photos/`. Les originaux haute résolution restent hors dépôt dans `chef-d'oeuvres/`, volontairement ignoré par Git.

Le script suivant régénère les versions web à partir des originaux locaux :

```bash
npm run photos
```

Les sorties sont redimensionnées et réencodées avec Sharp, ce qui évite de publier les originaux et retire les métadonnées embarquées usuelles des fichiers générés.

## Structure

- `index.html` : contenu éditorial, chapitres, sections et footer
- `src/main.js` : orchestration GSAP, Lenis, pellicule et préchargement
- `src/burn.js` : rendu WebGL de la transition film burn
- `src/style.css` : direction visuelle, typographies et responsive
- `scripts/prepare-photos.mjs` : optimisation des photos
- `.github/workflows/deploy.yml` : publication GitHub Pages

## Crédits

Photographies et direction artistique : Mathieu Chow.

Conception et développement assistés avec Claude, avec Codex pour assistance secondaire.

## Licence

Code publié sous licence MIT. Voir `LICENSE`.
