# Formations : STE Bac Soutien et PFE Lab

Sites statiques hébergés sur GitHub Pages, avec un petit serveur Google Apps Script qui enregistre les formulaires et les visites dans une feuille Google Sheets privée.

| Adresse | Contenu |
| --- | --- |
| `/ste/` | Site STE Bac Soutien |
| `/pfe/` | Site PFE Lab |
| `/admin/` | Tableau de bord (protégé par la clé admin) |
| `/config.js` | Adresse du serveur Apps Script |
| `/backend/Code.gs` | Code du serveur, à coller dans Apps Script |

## Mise en service du serveur (une seule fois)

1. Créer une feuille Google Sheets nommée « Formations — inscriptions ».
2. Extensions > Apps Script, coller `backend/Code.gs`, enregistrer.
3. Exécuter `setup()` et autoriser l'accès. Le journal affiche la **clé admin** : la garder secrète.
4. Déployer > Nouveau déploiement > Application Web : exécuter en tant que « Moi », accès « Tout le monde ».
5. Copier l'URL qui finit par `/exec` dans `config.js`, puis publier sur GitHub.

Tant que `config.js` est vide, les formulaires fonctionnent quand même : la demande est copiée et envoyée par Messenger.

## Suivre les demandes

- Tableau de bord : `/admin/`, avec la clé admin. Filtres par site et par période, export Excel.
- Le statut d'une demande (Nouveau, Contacté, Inscrit…) se change dans la colonne « statut » de la feuille.
- Liens de suivi pour Facebook : ajouter `?utm_source=facebook&utm_campaign=semaine1` à l'adresse du site.
