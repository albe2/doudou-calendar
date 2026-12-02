# Doudou Calendar

Calendrier de l'avent : 24 cases, 6 mini-jeux, des bons à gagner. Site statique, contenu chiffré par un code secret.

## Remplir le contenu

Tout est dans `content/` (et les originaux dans `doudou-assets/`), **jamais** envoyés sur GitHub : pense à en garder une copie. S'il n'existe pas : `cp -R content.example content`.

1. **`content/textes.md`** : le seul fichier à modifier. Il contient le code secret, les 24 cases (photo, légende, petit mot, bon, jeu, effet), les questions du quiz, les fausses options de la roue, les messages moqueurs, les photos secrètes et tous les textes affichés par les jeux. Les explications sont dans le fichier, sur les lignes qui commencent par `>`.
2. **`content/photos/`** : JPG, PNG, HEIC, ou vidéo MOV/MP4 courte (10 s au plus). Le nom doit correspondre à `photo` dans `textes.md`.
3. **`content/heads/`** : les têtes détourées en PNG transparent (6 ou plus pour le memory).
4. **`content/doudous/`** : les doudous détourés en PNG transparent. Le nom du fichier est le nom du doudou (`dragono.png` → « Dragono ») ; ses phrases sont dans la section `## Doudous` de `textes.md`.

En cas d'erreur, `npm run build` indique la ligne de `textes.md` à corriger.

## Construire et tester

```sh
npm run build   # vérifie textes.md et chiffre vers docs/data/ (macOS, utilise swift ; retire la position GPS)
npm run serve   # http://localhost:4173
```

- `http://localhost:4173` : le vrai calendrier, exactement comme elle le verra (vraie date).
- `http://localhost:4173/?date=2026-12-10` : simuler un jour, uniquement sur l'ordi.
- `http://localhost:4173/games` : page de test, chaque jeu, effet et case, sans rien enregistrer. Elle n'est jamais publiée.

## Publier

Modifier `textes.md` ne change rien en ligne tout seul. Il faut :

```sh
npm run build
git add -A && git commit -m "Mise à jour du calendrier" && git push
```

À chaque push sur `main`, l'action `.github/workflows/pages.yml` publie `docs/` sur GitHub Pages (en une minute environ). Réglage à faire une seule fois sur GitHub : Settings → Pages → Source : « GitHub Actions ».

Sa progression et son code mémorisé sont conservés, sauf si le code change (elle devra le ressaisir).

## Limites

- Le contenu chiffré est public : sa protection dépend de la longueur du code.
- Avec le code, une personne qui programme pourrait lire les jours à venir.
- La progression est sur son téléphone : lui faire ajouter la page à l'écran d'accueil avant la première case.
