# Backend Laravel - GED

API Laravel 13 avec authentification Sanctum et SQLite pour le développement local.

## Démarrage

Depuis ce dossier, installez les dépendances, configurez `.env` pour SQLite, puis lancez :

```powershell
composer install
php artisan migrate --seed
php artisan serve --host=127.0.0.1 --port=8000
```

Le frontend à la racine utilise `VITE_USE_MOCK=false` et `VITE_API_URL=http://localhost:8000/api/v1`.
Les comptes de démonstration sont créés par le seeder; leur mot de passe est `password`.

## Contrat API

- Les routes sont préfixées par `/api/v1`.
- Les réponses utilisent `{ "data": ..., "message": ... }`.
- L'authentification repose sur les jetons Sanctum.
- Les contrôleurs appliquent les rôles, l'isolation départementale, les autorisations temporaires et les statuts GED.
- Les demandes d'accès inter-départementales restent masquées au niveau des documents jusqu'à l'approbation du Super Administrateur; une approbation départementale crée un droit temporaire.
- Le détail du contrat est disponible dans [../docs/API_CONTRACT.md](../docs/API_CONTRACT.md).

Lancer les tests backend avec `php artisan test`.
