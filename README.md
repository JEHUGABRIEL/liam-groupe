# LIAM Groupe — Site web React

Site web fidèle à la maquette fournie (organisation LIAM Groupe — Bangui,
République Centrafricaine), développé en **React + Vite + React Router +
Tailwind CSS**.

## Tests end-to-end

Les parcours Playwright et leur environnement dédié sont documentés dans le [guide E2E](e2e/README.md).

## Démarrer le projet

```bash
npm install
npm run dev
```

Le site sera accessible sur `http://localhost:5173`.

Pour générer une version de production :

```bash
npm run build
npm run preview   # pour prévisualiser le build de production
```

## Structure du projet

```
src/
  data/
    siteData.js      # Tout le contenu du site (domaines, événements,
                      # actualités, équipe, partenaires, témoignages…)
    domainIcons.js    # Mapping icône <-> domaine
  components/         # Composants réutilisables (Navbar, Footer, cartes…)
  pages/              # Une page par route
  App.jsx             # Déclaration des routes
```

## Pages / routes

| Route                     | Page                                   |
|----------------------------|-----------------------------------------|
| `/`                        | Accueil                                 |
| `/a-propos`                 | À propos (mission, équipe)             |
| `/domaines`                 | Liste des domaines                      |
| `/domaines/:slug`           | Détail d'un domaine (g-fitness, ogab, entrepreneuriat, formation, communication, evenementiel) |
| `/evenements`               | Événements (filtres Tous / À venir / Passés) |
| `/actualites`               | Actualités                             |
| `/partenaires`              | Partenaires                            |
| `/contact`                  | Contact                                |

## Modifier le contenu

Tout le texte (titres, descriptions, dates, chiffres clés, équipe,
partenaires, témoignages…) se trouve **dans un seul fichier** :
`src/data/siteData.js`. Modifier ce fichier suffit à mettre à jour
l'ensemble du site sans toucher aux composants.

## Images

⚠️ Les visuels utilisés dans ce projet sont des **images de
substitution** générées via `picsum.photos` (placeholder libre, sans
copyright), car les captures d'écran fournies ne contenaient pas les
fichiers image sources. Elles sont toutes centralisées via la fonction
`img(seed, largeur, hauteur)` dans `src/data/siteData.js`.

Pour les remplacer par les vraies photos de LIAM Groupe :
1. Placez vos images dans `src/assets/` (ou `public/images/`).
2. Remplacez les appels `img("seed", w, h)` correspondants par le chemin
   de votre image (`import logo from "../assets/xxx.jpg"` puis
   `heroImage: logo`).

## Palette & typographie

- Violet principal : `#9C05FA`
- Corail / rouge CTA : `#F5323D`
- Fond sombre (bandeaux stats / footer) : `#130025`
- Titres : police **Baloo 2** (Google Fonts)
- Texte courant : police **Poppins** (Google Fonts)

## Notes de fidélité à la maquette

- La barre de navigation est transparente (texte blanc, bouton CTA
  corail) lorsqu'elle survole le hero plein écran, puis devient blanche
  (texte sombre, bouton CTA violet) au scroll — comportement observé sur
  la maquette d'origine.
- Le menu « Domaines » ouvre un sous-menu déroulant vers les 6 pages de
  domaine, chacune suivant le même gabarit (Objectifs → Programmes →
  Statistiques → Galerie → Appel à l'action).
- La page Événements reproduit le filtre à trois onglets (Tous / À
  venir / Passés) avec bouton « S'inscrire » uniquement sur les
  événements à venir.


## Back-office métier

Se connecter sur `/admin` avec un compte Supabase disposant du rôle `ADMIN` dans Spring Boot. La rubrique **Exploitation** regroupe les commandes boutique et OGAB, les formules et abonnements GFitness, ainsi que les éditions et candidatures Miss Centrafrique. La connexion et les opérations utilisent les URL et clés du même environnement.

## Recette manuelle des parcours Spring Boot

Utiliser un backend de recette avec une base Neon dev ou staging et un projet Supabase de test. Renseigner `NEXT_PUBLIC_API_URL` avant le build du site. Renseigner dans `LIAM_CORS_ALLOWED_ORIGINS` les origines exactes du site, au format d’une liste séparée par des virgules. Pour les tests locaux, l’API écoute normalement sur le port 8080, et Next.js sur le port 3000 ou 3001.

- **Boutique** — Ouvrir le catalogue, placer un produit dans le panier, renseigner le nom et le téléphone puis commander. Vérifier que WhatsApp s’ouvre avec le numéro de commande et que le suivi affiche son statut.
- **O’GAB** — Ajouter un plat au panier, passer une précommande avec un numéro de table puis refaire le test sans table. Vérifier la référence OGAB, le lien WhatsApp et le suivi. Tester aussi un panier mixte. Chaque enseigne conserve sa propre commande.
- **GFitness** — Choisir une formule en mode invité. Vérifier le passage par `/login`, la reprise de la formule sélectionnée, la confirmation et l’affichage de l’abonnement actif. Une seconde inscription pour un compte déjà abonné doit afficher le message de conflit.
- **Miss Centrafrique** — Ouvrir une édition de test depuis l’API admin. Depuis la page du concours, envoyer une candidature invitée avec une photo de test. Vérifier le dépôt dans `pageant-photos`, la référence de candidature et le rejet d’un doublon. Après approbation dans l’API admin, vérifier que la liste publique affiche uniquement le nom, la ville, la photo et la motivation.
- **Administration catalogue** — Connecter un compte de test portant le rôle `ADMIN`, éditer un produit et un plat dans les écrans existants, puis vérifier la mise à jour des catalogues publics.
- **Session et erreurs** — Vérifier qu’un jeton expiré déclenche un rafraîchissement et un seul nouvel appel. Un échec sur une route protégée ramène vers `/login`. Vérifier les messages 400, 409 et 422.

Lancer `npm test` avec Node.js 22.18 ou supérieur pour les tests du client HTTP. Les écrans éditoriaux et les formulaires de contact restent sur leur source actuelle pendant cette étape.
