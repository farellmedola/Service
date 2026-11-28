# FARELL BOOST

Plateforme SaaS de croissance digitale, gestion social media, campagnes et acquisition clients. Produit de Farell Industry.

## Stack initiale
- Next.js 14 / React 18 / TypeScript
- Tailwind CSS
- Framer Motion
- Recharts
- Architecture modulaire préparée pour un backend NestJS et PostgreSQL

## Démarrage local
```bash
npm install
npm run dev
```

Puis ouvrir http://localhost:3000.

## État du produit
Cette branche pose le socle frontend et le premier espace de pilotage. Les indicateurs visibles dans cette première interface sont des données de démonstration clairement localisées dans le code ; ils ne représentent pas des performances réelles. Les intégrations, paiements et commandes ne sont pas encore activés.

## Principes
- Pas de vente d'engagement artificiel ni de manipulation de métriques.
- Intégrations sociales par API officielles et autorisations explicites.
- Paiements confirmés côté serveur, webhooks vérifiés et opérations idempotentes.
- Modules métier séparés pour permettre l'évolution sans microservices prématurés.
