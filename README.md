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
2. Copier `.env.example` vers `.env` et renseigner `DATABASE_URL` (pooler), `DIRECT_URL` (connexion directe pour les migrations) et un secret aléatoire.
3. Installer les dépendances : `npm install`
4. Générer le client Prisma : `npm run db:generate`
5. Appliquer les migrations : `npm run db:migrate`
6. Démarrer : `npm run dev`

La commande de build (`npm run build`) génère également le client Prisma avant `next build`, ce qui évite de dépendre d'un hook d'installation implicite sur l'hébergeur.

## API disponible
- `GET /api/health` — sonde de disponibilité du processus (liveness), sans exposer de secrets.
- `GET /api/ready` — vérifie l'accès PostgreSQL et renvoie HTTP 503 si la base est indisponible.
- `POST /api/v1/auth/register` — crée un utilisateur, son organisation propriétaire et une session.
- `POST /api/v1/auth/login` — ouvre une session.
- `GET /api/v1/auth/me` — retourne l'utilisateur connecté.
- `POST /api/v1/auth/logout` — révoque la session.
- `GET /api/v1/organizations` — liste les organisations de l'utilisateur.
- `POST /api/v1/organizations` — crée une organisation et attribue le rôle OWNER.
- `GET /api/v1/catalog` — retourne les services actifs, avec filtres facultatifs `platform`, `category` et `q`.
- `POST /api/v1/orders` — crée une demande de commande à partir d'une prestation active (authentification, appartenance à l'organisation et clé d'idempotence obligatoires).
- `GET /api/v1/orders?organizationId=...` — liste les 50 dernières commandes d'une organisation accessible.
- `GET /api/v1/orders/:orderId?organizationId=...` — détail et historique d'une commande, avec vérification d'appartenance.
- `PATCH /api/v1/orders/:orderId/status` — transition administrative réservée aux rôles OWNER, ADMIN et MANAGER ; chaque changement est historisé atomiquement.

Le catalogue est volontairement vide au départ. Les nouveaux services sont créés en statut `DRAFT` et ne deviennent visibles que lorsqu'ils sont validés puis activés. Les services associés à une plateforme inactive ou à une catégorie inactive restent masqués. Les prix sont stockés en décimal exact et renvoyés sous forme de chaîne pour éviter les erreurs d'arrondi JavaScript.

Le modèle sépare les plateformes, les catégories et les prestations. Chaque prestation possède un type métier, un mode d'exécution (`MANUAL` ou `API`), une devise, un prix de base facultatif, des quantités minimales/maximales et des conditions. Le cycle de vie est `DRAFT` → `ACTIVE` → `PAUSED` ou `ARCHIVED`. Aucun service n'est préchargé ni affiché automatiquement.

## Sécurité et règles de catalogue
- Les cookies de session sont HTTP-only, SameSite=Lax et Secure en production.
- Les mots de passe sont hachés avec bcrypt (coût 12). Les sessions peuvent être révoquées côté serveur.
- Les organisations sont isolées par appartenance et les rôles sont stockés en base.
- Vérifier les règles officielles de chaque plateforme avant d'activer une prestation. Ne pas publier de services de faux abonnés, faux likes, vues artificielles ou engagement manipulé lorsqu'ils sont interdits.
- Ne pas connecter les paiements ni les fournisseurs SMM avant validation contractuelle, sécurité et conformité.
- Ne jamais publier de secrets dans Git ou dans le frontend.

## Avant une mise en production
- Configurer un rate limiter distribué (Redis/Upstash ou WAF) sur inscription et connexion.
- Ajouter vérification d'e-mail, MFA pour les comptes privilégiés et récupération de mot de passe.
- Ajouter des tests automatisés, une politique de sauvegarde/restauration et une supervision.
- Ajouter un contrôle RBAC systématique à chaque nouveau module et une journalisation d'audit.
- Définir les règles de rétention, confidentialité et conformité selon les pays desservis.

## Commandes
Une demande de commande est créée au statut `PENDING_REVIEW` et conserve un instantané du service, du prix unitaire, de la quantité, de la plateforme et de la catégorie au moment de la demande. Les montants sont stockés en décimal exact. Chaque création exige un en-tête `Idempotency-Key` : une répétition identique renvoie la commande existante, tandis qu'une réutilisation de la clé avec un contenu différent est rejetée. Les commandes et leur historique sont isolés par organisation.

Aucune commande n'est débitée, transmise à un fournisseur ou déclarée payée par cette API. Les responsables peuvent faire progresser les commandes selon une machine à états stricte ; les statuts PAID et REFUNDED sont interdits à cette API et réservés aux futurs webhooks de paiement/remboursement vérifiés. Chaque transition autorisée est enregistrée dans la même transaction que le changement de statut, avec protection contre les mises à jour concurrentes.

## État fonctionnel
Les indicateurs de commandes du tableau de bord proviennent des commandes réellement enregistrées pour l'organisation active ; aucun chiffre de démonstration n'est injecté. Les modules Campagnes, Calendrier, Comptes sociaux, Audience & leads, Facturation et Analyses restent en préparation et sont désactivés dans la navigation. Aucun paiement, fournisseur SMM ou compte social réel n'est activé.

## Administration globale du catalogue

- `GET /api/v1/admin/catalog` — inventaire complet réservé aux comptes globaux STAFF/ADMIN, avec journal des 30 dernières modifications.
- `POST /api/v1/admin/catalog` — crée une ressource avec `kind: "platform" | "category" | "service"` et un objet `data`.
- `PATCH /api/v1/admin/catalog` — met à jour une ressource avec `kind`, `id` et `data`.
- Les rôles globaux `CUSTOMER`, `STAFF` et `ADMIN` sont distincts des rôles OWNER/ADMIN/MANAGER des organisations clientes. Être administrateur d'une organisation ne donne aucun accès au catalogue global.
- Toute mutation du catalogue est enregistrée dans `CatalogAdminAudit` dans la même transaction.
- Une prestation est créée en brouillon avec le statut de conformité `PENDING`. Seul le rôle global ADMIN peut enregistrer une décision `APPROVED` ou `REJECTED`, avec une note de contrôle d'au moins 10 caractères. L'approbation exige l'URL officielle des politiques et les conditions de prestation. L'activation est bloquée tant que la conformité n'est pas `APPROVED`, même si les autres champs sont remplis. Toute décision est conservée dans le journal d'audit.

Pour promouvoir le premier compte ADMIN, utiliser exclusivement le script hors ligne depuis un environnement de confiance, après vérification de l'identité et de l'adresse e-mail vérifiée :
`ADMIN_EMAIL=admin@exemple.com CONFIRM_ADMIN_PROMOTION=YES npm run admin:promote`
Le script refuse les comptes inexistants ou non vérifiés. Il n'existe aucune route HTTP de promotion ADMIN. Ne jamais exposer cette opération dans une API publique ni utiliser les rôles d'organisation pour la simuler.


## Équipe et invitations
- Les propriétaires et administrateurs d’une organisation peuvent consulter ses membres, inviter une adresse e-mail et révoquer une invitation non utilisée.
- Les rôles invitables sont MANAGER, MEMBER et BILLING. Le rôle OWNER ne peut pas être attribué par invitation.
- Les invitations expirent après 7 jours. Seul le condensat SHA-256 du jeton est stocké en base ; le jeton brut n’est renvoyé qu’une fois à la création.
- L’acceptation exige une session active dont l’adresse e-mail correspond exactement à l’adresse invitée. Le jeton est à usage unique et son activation est transactionnelle.
- Aucun e-mail n’est envoyé automatiquement à ce stade : l’administrateur doit transmettre le lien d’invitation par un canal approprié. Le lien est un secret de type bearer et doit être partagé uniquement avec son destinataire.


## Profil du compte
- `GET /api/v1/profile` retourne les informations de profil de la session active.
- `PATCH /api/v1/profile` permet de modifier le nom affiché, avec validation Zod et protection Same-Origin.
- L’adresse e-mail et le rôle système restent non modifiables depuis cette interface.
- Interface disponible sur `/settings/profile`.


## Paramètres de l’organisation
- `GET /api/v1/organizations/:organizationId` vérifie l’appartenance avant de retourner les informations de l’espace et le rôle du membre.
- `PATCH /api/v1/organizations/:organizationId` autorise uniquement OWNER et ADMIN à modifier le nom ; l’identifiant interne reste stable.
- Interface disponible sur `/settings/organization`.


## File interne de traitement des commandes
- `GET /api/v1/admin/orders` est réservé aux rôles système STAFF et ADMIN. La file retourne les 100 commandes les plus anciennes, avec organisation, demandeur, lignes et derniers événements.
- `PATCH /api/v1/admin/orders` permet les transitions internes autorisées avec comparaison atomique du statut et événement d’audit.
- Les statuts PAID et REFUNDED ne sont jamais modifiables manuellement : ils sont réservés à de futurs webhooks de paiement vérifiés.
- Interface interne disponible sur `/admin/orders`.


## Frontières fournisseurs et paiements

- Les contrats TypeScript des fournisseurs sont définis dans `lib/providers/contracts.ts`. Ils standardisent la soumission, le suivi et l'annulation éventuelle d'une commande ainsi que les clés d'idempotence.
- Le registre `lib/providers/registry.ts` ne contient aucun fournisseur préconfiguré : aucune commande ne peut partir tant qu'un adaptateur réel n'a pas été intégré et explicitement enregistré.
- Les contrats de paiement sont isolés dans `lib/payments/contracts.ts`. Aucun prestataire de paiement n'est configuré et aucun paiement n'est simulé.
- Les secrets d'intégration ne doivent jamais être enregistrés en clair dans PostgreSQL, exposés au navigateur ou commités dans Git. Les futures connexions devront utiliser un gestionnaire de secrets et des webhooks signés, idempotents et vérifiés.


## Vérification des adresses e-mail

Les invitations d’équipe ne peuvent être acceptées que par un compte dont l’adresse e-mail a été vérifiée et correspond exactement à l’adresse invitée. L’inscription et la connexion sont disponibles, mais le flux de vérification et l’envoi transactionnel d’e-mails ne sont pas encore activés : ils nécessitent un fournisseur d’e-mail réel et ses identifiants. En attendant cette intégration, l’acceptation des invitations échoue volontairement pour les comptes non vérifiés ; ne pas contourner cette vérification en production.


## Réseaux sociaux — contrats d’intégration

- `lib/social/contracts.ts` définit les contrats communs pour OAuth, profil de compte, publication et lecture des statistiques.
- `lib/social/registry.ts` est vide par défaut ; aucune connexion sociale ni publication n’est simulée.
- Les futures intégrations devront utiliser les API officielles, les permissions OAuth minimales, le contrôle des scopes, le chiffrement des jetons au repos, la rotation/révocation et les limites propres à chaque plateforme.
- Une intégration ne sera activée qu’après configuration des identifiants développeur, validation OAuth par la plateforme et tests sur un compte autorisé. Aucun mot de passe de réseau social ne doit être demandé aux utilisateurs.


## Calendrier éditorial

- Les brouillons et publications planifiées sont enregistrés par organisation dans PostgreSQL.
- Les entrées sont cloisonnées par appartenance à l'organisation et les mutations sont protégées contre les requêtes cross-origin.
- Les statuts « Planifié » et « Brouillon » décrivent le planning éditorial uniquement : aucune publication n'est envoyée à un réseau social tant qu'une intégration OAuth officielle n'est pas configurée.
- Les statuts « Publié » et les métriques ne sont pas falsifiés ou modifiables depuis ce module.
- API : `GET/POST /api/v1/content`, `PATCH/DELETE /api/v1/content/:contentId`.


## Campagnes marketing (planification)

- Les campagnes sont des briefs de planification enregistrés par organisation : objectif, canaux, budget prévisionnel, dates et destination.
- Les modifications sont réservées aux rôles OWNER, ADMIN et MANAGER de l'organisation.
- Les états DRAFT, READY et ARCHIVED ne signifient jamais qu'une campagne publicitaire est diffusée ou qu'un budget a été dépensé.
- Aucune dépense, portée, conversion ou performance n'est inventée. L'activation réelle nécessitera une intégration officielle et les autorisations du compte publicitaire.
- API : GET/POST /api/v1/campaigns, PATCH/DELETE /api/v1/campaigns/:campaignId.


## Connexion des comptes sociaux — socle OAuth

- Interface disponible sur \`/social\` ; les comptes et autorisations sont isolés par organisation.
- Le démarrage OAuth utilise un état aléatoire à usage unique, valable 10 minutes, et PKCE S256.
- Les jetons d’accès, jetons de renouvellement et vérificateurs PKCE sont chiffrés côté serveur avec AES-256-GCM.
- Variables requises : \`APP_URL\` (HTTPS en production) et \`SOCIAL_TOKEN_ENCRYPTION_KEY\` (clé aléatoire de 32 octets encodée en base64 ; génération : \`openssl rand -base64 32\`). Ne jamais commiter ces secrets.
- Le registre des adaptateurs reste vide par défaut. Les connexions ne sont pas simulées et restent désactivées jusqu’à l’intégration réelle d’une API officielle et la validation de ses accès.
- API : \`GET/POST /api/v1/social/connections\`, \`GET /api/v1/social/oauth/:platform/callback\`, \`DELETE /api/v1/social/connections/:connectionId\`.
- La suppression retire les jetons stockés dans l’espace. La révocation auprès du fournisseur dépendra de l’API officielle et devra être implémentée dans chaque adaptateur.

## Revue de sécurité — état et limites

Mesures présentes dans le socle :
- Limitation atomique des tentatives de connexion et d'inscription, partagée entre instances grâce à PostgreSQL ; les identifiants réseau sont hachés avant stockage.
- Sessions serveur révocables, cookie HttpOnly/SameSite, validation JWT et expiration en base.
- Contrôles d'appartenance à l'organisation sur les ressources métier ; les modifications de contenus vérifient aussi le propriétaire ou un rôle responsable.
- Mutations API protégées par contrôle Same-Origin et validation stricte des entrées.
- Transitions de commandes contrôlées avec comparaison atomique et journal d'événements.
- État OAuth à usage unique, expiration courte, PKCE S256, liaison à la session initiatrice et chiffrement AES-256-GCM des secrets.
- En-têtes HTTP de protection : anti-framing, nosniff, HSTS, Referrer-Policy et Permissions-Policy.
- Nettoyage opportuniste des états OAuth expirés/consommés.

Points à traiter avant une mise en production ouverte :
- Connexion et inscription disposent désormais d'une limitation distribuée PostgreSQL atomique (10 tentatives de connexion / 15 min ; 5 inscriptions / heure par adresse réseau). Les autres endpoints sensibles et invitations doivent encore être couverts ; prévoir aussi une purge périodique des buckets expirés et vérifier la configuration du proxy de confiance.
- Ajouter vérification d'adresse e-mail, récupération de compte et notifications de sécurité avec un fournisseur transactionnel.
- Configurer sauvegardes PostgreSQL, restauration testée, supervision, alertes et journalisation d'audit centralisée.
- Ajouter une politique CSP adaptée à l'application après inventaire des scripts/styles nécessaires et tests en mode report-only.
- Intégrer le stockage média privé (fichiers, antivirus/validation MIME, limites de taille, URLs signées et suppression) avant d'autoriser les téléversements.
- Implémenter et tester les adaptateurs officiels OAuth/publication/renouvellement/révocation ; le registre est vide et aucune publication réelle n'est activée.
- Effectuer un audit indépendant et des tests d'intrusion avant d'accueillir des données clients réelles.

Ne pas considérer la plateforme comme prête à recevoir des paiements ou à publier automatiquement tant que ces dépendances et contrôles ne sont pas validés.


## CRM — prospects et pipeline commercial

- Interface disponible sur `/leads`, accessible depuis « Audience & leads ».
- `GET /api/v1/leads?organizationId=...` liste les prospects de l'organisation active.
- `POST /api/v1/leads` crée un prospect ; un e-mail ou un téléphone est requis.
- `PATCH /api/v1/leads/:leadId?organizationId=...` met à jour ses coordonnées, sa source, sa valeur estimée, son statut et sa prochaine relance.
- `DELETE /api/v1/leads/:leadId?organizationId=...` supprime un prospect.
- Les données sont cloisonnées par organisation ; seules les personnes OWNER, ADMIN et MANAGER peuvent créer, modifier ou supprimer les prospects.
- Le pipeline suit les étapes NEW, CONTACTED, QUALIFIED, PROPOSAL, WON et LOST. Les valeurs sont conservées en devise d'origine et agrégées séparément par devise dans l'interface.
- Le CRM stocke uniquement les informations commerciales saisies par l'équipe. Il ne collecte pas automatiquement des données depuis les réseaux sociaux et n'envoie pas de messages commerciaux.
- Les équipes doivent respecter les règles de consentement, de prospection et de conservation des données applicables.
