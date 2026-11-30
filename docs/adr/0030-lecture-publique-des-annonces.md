# ADR 0030 — Lecture publique des annonces et des catégories

- Statut : acceptée
- Date : 2026-11-30
- Remplace : `docs/cadrage.md` §1.1 point 6 (liste réservée aux membres) ; restreint la règle « tout `/api/**` exige un
  jeton » de `SecuriteConfig`
- Source : décision du Lead Developer du 30/11/2026 ; `docs/sujet/contexte.md` §2 ; US1a ; ADR 0011, 0023, 0027

## Contexte

- L'accueil doit montrer les annonces à tout visiteur, sans compte.
- Le cadrage réservait la liste aux membres, en citant `contexte.md` §2. Le sujet dit seulement « News et articles de
  fond accessibles à tout internaute » ; il place la **proposition** d'articles dans l'espace authentifié, et
  n'interdit pas leur **lecture** publique. La restriction était une déduction du cadrage, pas une exigence du sujet.
- La sécurité est une contrainte forte (`contexte.md` §2) : l'ouverture doit être la plus étroite possible.
- `GET /annonces` renvoyait `auteurId`, le `sub` Keycloak de l'auteur. Public, cet identifiant stable permettrait à tout
  internaute de relier entre elles les annonces d'un même membre.

## Décision

1. `GET /api/troc/annonces` et `GET /api/troc/categories` sont publics : **ces deux chemins exacts, cette seule
   méthode**, sans joker. Tout le reste de `/api/**` exige toujours un jeton (publication, `/moi`, centres d'intérêt,
   notifications).
2. La liste renvoie une vue publique **sans `auteurId`**, avec ou sans jeton. La réponse de `POST /annonces` le garde :
   elle n'est rendue qu'à l'auteur.
3. Un jeton présenté est toujours vérifié : invalide ou expiré, il donne 401, même sur ces deux lectures.
4. Front : l'accueil, `/annonces` et `/statut` n'ont plus de guard ; `/annonces/nouvelle`, `/centres-interet` et
   `/notifications` le gardent.
5. Ordre de livraison (ADR 0027) : `troc-service` d'abord, puis le front, puis le parcours E2E du visiteur.

## Alternatives écartées

| Alternative | Raison |
|---|---|
| Garder la liste réservée aux membres | l'accueil d'un visiteur resterait vide |
| Ouvrir `GET /api/troc/**` | ouvrirait `/moi` et toute route ajoutée plus tard |
| Retirer `auteurId` aussi de la réponse du `POST` | aucun gain (seul l'auteur la reçoit), et un test d'acceptation à changer |
| Laisser `auteurId` dans la liste | pseudonyme, mais permet de suivre un membre d'une annonce à l'autre |

## Conséquences

- Le titre, la description et la photo d'une annonce sont lisibles par tous. La photo est envoyée telle quelle
  (cadrage §1.1 point 3) : ses métadonnées EXIF, **position GPS comprise**, peuvent être lues par tout internaute à
  partir de `photoUrl`. Le risque, déjà au plan de remédiation (cadrage §8), pèse davantage.
- Deux routes sont appelables sans compte, sans limite de débit : le rate limiting du cadrage (§1.4 point 14, « Could »)
  ne vise que `POST /annonces`. La liste reste bornée à 50 annonces ; l'étendre à ces deux lectures est à évaluer.
- Les campagnes de charge (`load/`) envoient un jeton valide : elles ne changent pas. La réponse perd un champ,
  `auteurId`, que `load/` ne lit pas.
- Le contrat de l'événement `AnnoncePubliee` (ADR 0020) ne change pas : il garde `auteurId`, jamais exposé au public.
