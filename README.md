# myWishlist

Wishlist perso (un seul utilisateur), pour téléphone et ordinateur. Hébergée sur Vercel, données dans un store Vercel Blob privé.

## Structure

```
public/index.html            appli complète (HTML + CSS + JS, sans build)
public/manifest.webmanifest  écran d'accueil (standalone, thème #2F5D50)
public/icon*.png, icon.svg   icônes (apple-touch-icon.png : fond carré, iOS arrondit seul)
api/login.js                 POST {code} : pose le cookie de session
api/items.js                 GET / PUT de items.json
api/photo.js                 POST / GET ?id= / DELETE ?id= pour photos/<uuid>.jpg
api/_lib.js                  vérification du cookie (partagé, pas une route)
vercel.json                  pas de framework, sortie = public/, fonctions à Paris (cdg1)
```

## Réglages Vercel

| Variable | Origine |
| --- | --- |
| `BLOB_READ_WRITE_TOKEN` | ajoutée automatiquement en connectant le store Blob privé au projet |
| `WISHLIST_CODE` | code à 6 chiffres, à saisir soi-même, puis redéployer |

Changer `WISHLIST_CODE` invalide toutes les sessions (le cookie est un HMAC du code).

Protection du code à 6 chiffres : 1 s d'attente par erreur, 5 erreurs par IP et 20 au total
par tranche de 15 min (mémoire de l'instance), plus une règle de pare-feu Vercel
(limite de débit sur `/api/login`).

## Stockage et quota

- `items.json` : lu avec `useCache: false`, réécrit en entier (1 seul `put` par sauvegarde, jamais de `list()`).
- Photos réduites dans le navigateur (900 px max, JPEG 0.8) avant envoi.
- Supprimer un article supprime sa photo une fois le délai d'annulation (4 s) écoulé.
- Deux appareils qui écrivent en même temps : la dernière écriture gagne.
