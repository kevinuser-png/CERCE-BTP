# Atelier Démo : version Supabase (connexion obligatoire)

## Mise en place (≈ 15 min)
1. Créez un projet gratuit sur supabase.com.
2. SQL Editor : exécutez `schema.sql`, puis (optionnel) `seed.sql` pour les 6 villas de départ.
3. Project Settings → API : copiez *Project URL* et la clé *anon public* dans `config.js`.
4. Authentication → Providers → Email : pour tester vite, désactivez « Confirm email » (à réactiver ensuite).
5. Servez le dossier en local (certains navigateurs bloquent Supabase en `file://`) :
   `python3 -m http.server 8000` dans le dossier, puis ouvrez http://localhost:8000
6. Créez votre compte sur la page de connexion, puis dans SQL Editor :
   `update public.profiles set role = 'admin' where id = (select id from auth.users where email = 'ton@email.com');`
   Déconnectez-vous et reconnectez-vous : vous arrivez dans l'administration.

## Structure
| Fichier | Rôle |
|---|---|
| `index.html` | Connexion / inscription (seule page publique) |
| `client.html` + `client.js` | Espace client : bâtiments, plan sur mesure, discussion, avis |
| `admin.html` + `admin.js` | Administration : demandes, bâtiments, avis, messagerie |
| `common.js` | Garde d'accès : sans session, retour à la connexion ; mauvais rôle, redirection |
| `api.js` | Tous les échanges avec Supabase |
| `schema.sql` | Tables, rôles et règles de sécurité (RLS) |

## Sécurité
Le vrai contrôle est dans la base (RLS) : même en trichant dans le navigateur, un client ne peut lire que ses
propres demandes et messages et ne peut pas devenir admin. N'utilisez jamais la clé `service_role` dans le site.

## Pas encore dans cette version
Import des plans privés et envoi d'aperçus dans le chat (fonctions prêtes dans `api.js`), filtres de la galerie,
statistiques détaillées.

## Paiements
1. Exécutez `paiements.sql` après `schema.sql`.
2. Vérifiez les numéros et noms de compte dans `paiement-config.js`.
3. Parcours : demande du client → devis (admin) → paiement et preuve (client) → vérification sur votre compte → validation avec le fichier du plan → accès client.
Aucun argent ne transite par le site. Ne validez qu'après avoir vu la somme sur votre compte.
