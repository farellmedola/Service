# FARELL BOOST

Plateforme SaaS internationale de croissance digitale, gestion social media, campagnes et acquisition clients. Produit de Farell Industry.

## Stack
- Next.js 14 / React 18 / TypeScript
- PostgreSQL + Prisma ORM
- Authentification par cookie HTTP-only, JWT signé et session révocable en base
- Validation d'entrée avec Zod, hachage des mots de passe avec bcrypt
- API REST versionnée sous `/api/v1`

## Démarrage local
1. Installer Node.js 20 LTS.
2. Copier `.env.example` vers `.env` et renseigner PostgreSQL + un secret aléatoire.
3. Installer les dépendances : `npm install`
4. Générer le client Prisma : `npm run db:generate`
5. Appliquer les migrations : `npm run db:migrate`
6. Démarrer : `npm run dev`

## API disponible
- `POST /api/v1/auth/register` — crée un utilisateur, son organisation propriétaire et une session.
- `POST /api/v1/auth/login` — ouvre une session.
- `GET /api/v1/auth/me` — retourne l'utilisateur connecté.
- `POST /api/v1/auth/logout` — révoque la session.
- `GET /api/v1/organizations` — liste les organisations de l'utilisateur.
- `POST /api/v1/organizations` — crée une organisation et attribue le rôle OWNER.

### Exemple d'inscription
```json
{
  "name": "Nom utilisateur",
  "email": "user@example.com",
  "password": "une-phrase-de-passe-longue",
  "organizationName": "Mon agence"
}
```

Les cookies de session sont HTTP-only, SameSite=Lax et Secure en production. Les mots de passe sont hachés avec bcrypt (coût 12). Les sessions peuvent être révoquées côté serveur. Les organisations sont isolées par appartenance et les rôles sont stockés en base.

## Avant une mise en production
- Configurer un rate limiter distribué (Redis/Upstash ou WAF) sur inscription et connexion.
- Ajouter vérification d'e-mail, MFA pour les comptes privilégiés et récupération de mot de passe.
- Ajouter des tests automatisés, une politique de sauvegarde/restauration et une supervision.
- Ajouter un contrôle RBAC systématique à chaque nouveau module et une journalisation d'audit.
- Définir les règles de rétention, confidentialité et conformité selon les pays desservis.
- Ne pas connecter les paiements ni les fournisseurs SMM avant validation contractuelle, sécurité et conformité.
- Ne jamais publier de secrets dans Git ou dans le frontend.

## Données de démonstration
Les métriques du tableau de bord actuel sont fictives et ne sont pas reliées à l'API. Aucun paiement, commande fournisseur ou compte social réel n'est activé.
