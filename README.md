# MarketGen AI — Création intelligente de contenu marketing

Plateforme SaaS full-stack qui aide les entreprises et les entrepreneurs à **créer, évaluer, visualiser et planifier** des contenus marketing personnalisés pour Instagram, LinkedIn, Facebook, TikTok et le Web.

Elle combine un **LLM (Google Gemini)**, un **moteur RAG**, un **score NLP explicable** et un **modèle de Machine Learning (RandomForest)**.

---

## Démarrage rapide

Prérequis : **Node.js 20+** et **Python 3.10+**.

```bash
npm install                 # dépendances web
npx prisma generate         # client base de données
npm run setup               # service IA Python + base de données + données de démo
npm run dev:all             # lance le service IA (8000) ET l'application (3000)
```

Ouvrez ensuite **http://localhost:3000**.

| Compte démo | |
|---|---|
| Email | `demo@marketgen.ai` |
| Mot de passe | `demo1234` |

Sur la page de connexion, le bouton **« Explorer avec le compte démo »** connecte en un clic.

### Activer Google Gemini (optionnel)
1. Créez une clé gratuite sur [Google AI Studio](https://aistudio.google.com/apikey).
2. Ajoutez `GEMINI_API_KEY="votre-clé"` dans `.env`.
3. Relancez `npm run dev:all`.

Sans clé, la plateforme fonctionne en **mode démo local** : la génération utilise le moteur RAG, et le score NLP et le ML restent actifs.

---

## Fonctionnalités

- **Accueil public, inscription et connexion** : pages dédiées, validation des formulaires, indicateur de robustesse du mot de passe.
- **Brand Kit et catalogue produits** : identité de marque pré-remplie par l'IA.
- **Studio IA multi-plateformes** : posts, slogans, fiches produits et scripts vidéo, avec les méthodes AIDA, PAS, Storytelling et Hook-Valeur-CTA, et jusqu'à 3 variantes par plateforme.
- **Affinage en 1 clic**, avec le **score recalculé automatiquement**.
- **Score qualité explicable** : détail des 6 critères, conseils d'amélioration et référence RAG utilisée.
- **Visuels** : photos HD au bon format, affiche exportable en PNG, aperçu réaliste par réseau social, storyboard vidéo avec voix off.
- **Bibliothèque, calendrier et campagnes** : plan de campagne généré automatiquement (en parallèle), export CSV.
- **Tableau de bord** : indicateurs, avancement des campagnes et **carte « Transparence IA »** avec les métriques réelles du modèle.

---

## Architecture

```
Navigateur (React 19)
      │
      ▼
Next.js 15 ── middleware (sessions) ── API REST ── Prisma ── SQLite
      │  HTTP JSON + en-tête X-Internal-Token
      ▼
Microservice Python FastAPI (port 8000)
  ├─ RAG hybride TF-IDF (scikit-learn)       → publicité de référence
  ├─ Google Gemini (ou moteur local démo)    → variantes créatives
  ├─ Score NLP à 6 critères                  → note explicable /100
  ├─ RandomForestRegressor (scikit-learn)    → prédiction d'engagement
  └─ visual_engine.py (Gemini image / Pexels / Unsplash / Openverse) → visuel par publicité
```

| Couche | Technologies |
|---|---|
| Front-end | Next.js 15 (App Router), React 19, TypeScript, Tailwind CSS 4, lucide-react, Canvas, Web Speech API |
| Back-end web | API Routes Next.js, Prisma 6, zod, bcryptjs, sessions HMAC-SHA256 (Web Crypto) |
| Service IA | FastAPI, Pydantic, google-genai, scikit-learn, numpy, joblib, httpx, BeautifulSoup |
| Base de données | SQLite (5 tables : User, BrandProfile, Product, Campaign, MarketingContent) |

---

## Intelligence artificielle

### 1. RAG hybride (`ai_service/rag_engine.py`)
- Base de **24 publicités de référence**, une par secteur (`ai_service/ads_dataset.json`).
- Score = 0,55 × cosinus(TF-IDF sur les mots, 1-2 grammes) + 0,45 × cosinus(TF-IDF sur les caractères, 3-5 grammes).
- Expansion de requête par synonymes métier, avec gestion des pluriels.

### 2. LLM Google Gemini (`ai_service/main.py`)
- Prompt système « directeur de création », 4 directions créatives, règles par plateforme, liste de clichés interdits.
- Sortie **JSON stricte**, liste de modèles de secours, puis moteur local en dernier recours.
- **Protection contre l'injection de prompt** : les données utilisateur sont neutralisées et isolées entre balises.

### 3. Score NLP explicable (`ai_service/nlp_scorer.py`)

| Critère | Points |
|---|---|
| Impact de l'accroche | 25 |
| Originalité (anti-clichés) | 20 |
| Lisibilité et structure | 20 |
| Force de l'appel à l'action | 20 |
| Stratégie de hashtags (selon la plateforme) | 10 |
| Cohérence de marque | 5 |

Il n'y a pas de plancher artificiel : un texte faible reçoit une note faible et des conseils.

### 4. Machine Learning (`ai_service/ml_engagement_model.py`)
- **12 variables** extraites du texte : longueurs, question, chiffre, interpellation, structure, CTA, hashtags, clichés, emojis, plateforme.
- Découpage 80/20, **GridSearchCV** (validation croisée 5 plis), comparaison avec une référence naïve et une régression linéaire.
- Métriques sauvegardées dans `ai_service/model_metrics.json` :

| Modèle (jeu de test) | MAE | R² |
|---|---|---|
| Référence (moyenne) | 10,76 | 0,00 |
| Régression linéaire | 6,75 | 0,59 |
| **RandomForest** | **6,12** | **0,67** |

> **Note méthodologique.** Faute de données publiques d'engagement réel en français, le modèle est entraîné sur un **jeu simulé documenté** (`ai_service/data/training_dataset.csv`, 2 000 lignes). La cible y est générée par des règles issues des bonnes pratiques marketing, avec des interactions selon la plateforme et un bruit gaussien. Le pipeline accepte un **vrai jeu de données** sans modification de code :
> `npm run ai:train -- --data chemin/vers/posts.csv` (colonnes : `hook, body, cta, hashtag_count, platform, engagement_score`).

Score final affiché = 50 % score NLP + 50 % prédiction ML.

---

## Sécurité

- Mots de passe hachés avec **bcrypt** (coût 12) ; validation **zod** côté serveur.
- Sessions signées **HMAC-SHA256**, qui **expirent après 7 jours**, dans un cookie `httpOnly` et `sameSite=lax`.
- **Middleware** : toutes les pages et API de l'application exigent une session valide (redirection vers `/login`).
- **Limitation des tentatives** de connexion (5 par 15 minutes) et messages qui ne révèlent pas si un compte existe.
- Redirection après connexion limitée aux chemins internes.
- Service Python : **jeton interne obligatoire**, **CORS restreint**, entrées bornées par Pydantic.

---

## Tests

```bash
npm test          # vérification TypeScript + 18 tests Python
npm run test:ai   # tests Python seuls (score, ML, RAG, sécurité de l'API, mode démo)
```

---

## Scripts utiles

| Commande | Rôle |
|---|---|
| `npm run dev:all` | Lance le service IA et l'application (développement) |
| `npm run build && npm run start:all` | Lance la version de production |
| `npm run ai:train` | Ré-entraîne et ré-évalue le modèle ML |
| `npm run db:studio` | Explore la base de données |

---

## Limites connues et pistes d'évolution

- Entraîner le modèle sur des données d'engagement réelles (API Meta ou LinkedIn).
- RAG à base d'embeddings sémantiques quand la base de références grandira.
- Publication automatique sur les réseaux sociaux (aujourd'hui : planification et export).
- Base PostgreSQL et limiteur de débit partagé (Redis) pour un déploiement multi-instances.

## Visuels publicitaires

Chaque publicité reçoit son propre visuel, choisi par cette chaîne :
1. **Image générée par Gemini**, si le compte Google a la facturation activée (sinon ignorée automatiquement) ;
2. **Pexels** (`PEXELS_API_KEY`, gratuit) ou **Unsplash** (`UNSPLASH_ACCESS_KEY`) ;
3. **Openverse** (sans clé) : photos libres de droits, avec le crédit affiché sous la publicité.

Le visuel est ensuite mis en page selon la direction créative (Meta Ads, Premium, Viral, B2B) et peut être téléchargé en PNG.
