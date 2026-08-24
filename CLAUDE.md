# Portfolio photo de Mathieu Chow — guide pour l'assistant

Site one-page « Awwwards » : blanc papier → noir cinéma, scroll vertical puis horizontal,
transition « film burn » WebGL. Direction artistique **validée par le propriétaire — ne pas la réinterpréter**.

## Règles d'or (à respecter avant toute modification)

1. **Noir & blanc par défaut.** Une photo n'est en couleur QUE si on le demande explicitement.
   Mécanisme couleur : classe `is-color` sur la `<figure>` (chapitres, portrait) ; propriété
   `color: true` dans le tableau `FILM` (pellicule). Ne pas inventer d'autre mécanisme.
2. **La lenteur du burn est voulue.** Réglages validés par l'utilisateur : `scrub: 1.4`,
   `1.6` hauteur d'écran par transition, `HOLD = 0.38` (dans `src/main.js`, section pellicule).
   Ne pas « optimiser » ni accélérer sans demande explicite.
3. **`chef-d'oeuvres/` contient les originaux : ne JAMAIS les modifier, renommer ou supprimer.**
   Ce dossier est exclu du watch Vite (`vite.config.js`) — ne pas retirer cette exclusion.
4. **Ne pas toucher `src/burn.js`** (shader WebGL) sauf demande explicite sur l'effet de brûlure.
5. Ne pas renommer les classes/ids CSS : `main.js` s'appuie sur `.ch-word`, `.ph`, `.mask`,
   `.strip-inner`, `.perfs`, `.film-title`, `.film-counter`, `#burn-canvas`, `#nuit`, `#pellicule`, etc.
6. Palette : papier `#f5f1ea`, noir `#0a0a0a`, rouge cinabre `#b3271e` (sceau uniquement —
   ne pas ajouter d'autres couleurs d'interface). Typos via variables dans `src/style.css`.
7. Identité : le site est au nom de **Mathieu Chow**, sceau 周. Le footer renvoie vers le dépôt du site et le profil GitHub, sans adresse e-mail publique.

## Recette : ajouter une photo

1. Déposer le JPG/PNG dans `chef-d'oeuvres/` (l'utilisateur le fait en général lui-même).
2. `npm run photos` → génère `public/photos/<nom>.jpg` (1800 px, originaux intacts).
3. **Pellicule** : ajouter UNE ligne dans le tableau `FILM` en tête de `src/main.js` :
   `{ src: assetPath('/photos/xxx.jpg'), title: 'Titre français poétique', color: true|absent }`.
   Tout le reste est automatique : vignette du bas, compteur, numéral romain (I, II… sans
   limite), transition film burn, N&B ou couleur selon le drapeau. NE RIEN modifier d'autre.
4. **Chapitre** : copier ce gabarit EXACT dans la `.ch-photos` d'un chapitre de `index.html` :

   ```html
   <figure class="ph ph--b" data-speed="0.94">
     <span class="mask"><img src="/photos/img_xxxx.jpg" alt="Description en français" /></span>
     <figcaption><span class="micro">№ xxxx</span><span class="micro">Chine</span></figcaption>
   </figure>
   ```

   Tous les effets s'appliquent automatiquement par les classes : révélation rideau
   (le `<span class="mask">` est OBLIGATOIRE, sans lui pas d'animation), zoom doux,
   parallaxe (`data-speed` ≠ 1 ; entre 0.9 et 1.12), N&B (ajouter `is-color` sur la
   `<figure>` UNIQUEMENT si la photo doit rester en couleur).
   Tailles : `ph` (grande), `ph--b` (moyenne, opposée), `ph--c` (petite). Ne pas mettre
   plus de 3–4 photos par chapitre : le vide fait partie du style.
5. Vérifier (voir ci-dessous), puis committer.

## Recette : créer un nouveau chapitre entier

Dupliquer une `<section class="chapitre">` complète dans `index.html` (alterner la
variante `chapitre--inv` pour inverser la composition). Fournir dans la copie :
`ch-num` (« Chapitre 04 »…), `ch-word` (UN mot français évocateur), `ch-cn` (sa
traduction chinoise, 1–2 caractères, en filigrane vertical), `ch-cursive` (2–4 mots
poétiques en minuscules — référence lettrée bienvenue, cliché interdit), et des figures
au gabarit ci-dessus. Toutes les animations (lettres du mot, filigrane, cursive, photos)
se branchent automatiquement par les classes — ne pas ajouter de JavaScript.

## Conventions du projet

- Versions retouchées d'une photo : suffixe `_retouched` dans `chef-d'oeuvres/`
  (ex. `IMG_0644_retouched.png`) ; elles gardent leurs couleurs (`is-color` / `color: true`).
- Seules les photos artistiques (paysages, scènes, matières) vont sur le site — les photos
  souvenir (restaurants : img_0701, img_0705…) restent hors site sauf demande explicite.
- Titres de la pellicule : français, courts, évocateurs (« La montagne avalée »), jamais
  descriptifs plats ni anglais.

## Git — protocole

Le dépôt est versionné (v1 = commit racine `a8664e8`). Après chaque ajout **vérifié** :
un commit descriptif en français. Ne jamais réécrire l'historique ni forcer quoi que ce
soit ; pour restaurer un fichier cassé : `git checkout main -- <fichier>`.
`chef-d'oeuvres/` est volontairement hors git (originaux lourds).

## Vérification obligatoire après toute modification

```bash
npm run build   # doit passer sans erreur
npm run dev     # http://localhost:5173 — vérifier dans le navigateur :
```
- le préchargeur se termine (ne reste pas bloqué) ;
- la console navigateur n'affiche pas « Photo introuvable » ;
- la section pellicule brûle bien d'une photo à l'autre au scroll.

Le code est déjà tolérant : une photo manquante affiche un photogramme noir et une erreur
console claire, sans bloquer le site — mais il faut corriger le chemin, pas ignorer l'erreur.

## Carte des fichiers

| Fichier | Rôle | Risque |
|---|---|---|
| `index.html` | contenu : textes, photos des chapitres, bio, liens GitHub | faible |
| `src/main.js` | tableau `FILM` (photos pellicule) + chorégraphie GSAP/Lenis | moyen — ne toucher que `FILM` pour ajouter une photo |
| `src/style.css` | palette, typos, tailles des photos (`.ph`, `.ph--b`, `.ph--c`) | faible |
| `src/burn.js` | shader film burn WebGL | élevé — ne pas toucher |
| `scripts/prepare-photos.mjs` | optimisation sharp → `public/photos/` | faible |
| `vite.config.js` | exclusion du watch sur `chef-d'oeuvres/` | ne pas retirer |
| `chef-d'oeuvres/` | originaux de l'utilisateur | INTERDIT en écriture |

## Croquis baimiao (dessins au trait dans les vides)

Deux SVG inline dans `index.html`, animés par `initCroquis()` dans `src/main.js` :
lotus qui fleurit + goutte d'eau (hero), iris de Mallarmé qui se dessine puis s'efface
(chapitre Silence, avec la légende cursive « l'absente de tous bouquets »).
Style : trait fin `stroke-width 1.3`, aucun remplissage, couleur `currentColor`, opacité ≤ 0.6.
Chaque `<path>` porte `pathLength="1"` (obligatoire pour l'animation de tracé).
Si on ajoute un croquis : même sobriété, jamais de couleur, masqué sous 820 px.

## Contexte design (pour ne pas dénaturer)

65 % élégance française (Didone Playfair, cursive Monsieur La Doulaise, rigueur type cynx.io) /
35 % mystique chinoise (vide 留白, calligraphie verticale Ma Shan Zheng, sceau 周).
Mots-chapitres type linkaproduction.com : Liberté 自由, Silence 静, Lumière 光.
Cinéma : grain, perforations, compte à rebours d'amorce, burn entre photogrammes.
