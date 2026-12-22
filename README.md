# Croix

Carnet de grimpe en Next.js. On y note ses séances de bloc et de voie, même sans réseau au pied des rochers, et on suit sa progression cotation par cotation.

> « Faire une croix », c’est enchaîner un bloc ou une voie, et la noter dans son carnet.

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="docs/ordinateur-sombre.webp">
  <img src="docs/ordinateur-clair.webp" alt="Un site de bloc sur ordinateur : le topo du secteur, une pastille numérotée par ligne, et la liste avec la date de chaque croix">
</picture>

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="docs/telephone-sombre.webp">
  <img src="docs/telephone-clair.webp" alt="Quatre écrans sur téléphone : le profil, une falaise, le carnet et la progression">
</picture>

Le dossier de projet, avec l’analyse et les choix techniques, est dans [docs/dossier-croix.pdf](docs/dossier-croix.pdf). Le texte de présentation pour le portfolio, en français et en anglais, est dans [docs/portfolio.md](docs/portfolio.md).

## Pourquoi

- Je grimpe surtout en bloc, en milieu naturel. Au pied des blocs, il n’y a souvent pas de réseau : l’app doit marcher hors ligne et synchroniser au retour.
- Le bloc et la voie n’ont ni la même échelle de cotation ni les mêmes styles. Un seul outil pour les deux, sans jamais mélanger les cotations.
- Un carnet papier ne dit pas si je progresse. Je veux voir ma pyramide et l’évolution de mon niveau max.

<p align="center">
  <img src="docs/hors-ligne.webp" width="320" alt="Sans réseau, une séance commence, une ligne se choisit sur la photo du secteur et sa croix se trace ; le réseau revenu, tout part et la croix est dans le carnet">
</p>

Les captures montrent les données de démonstration : sites et lignes sont inventés, les topos sont dessinés.

## Vocabulaire

|                       | Bloc                                                                            | Voie                                                                                 |
| --------------------- | ------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------ |
| Ce qu’on grimpe       | un bloc (un « problème »), quelques mètres, sans corde, au-dessus de crash pads | une voie, souvent 15 à 35 m, encordé, en mousquetonnant des dégaines jusqu’au relais |
| Échelle               | Fontainebleau, en majuscules : 5+, 6A, 6B+, 7A                                  | française, en minuscules : 5c, 6a, 6b+, 7a                                           |
| Styles d’enchaînement | flash, après travail                                                            | à vue, flash, après travail                                                          |
| Mode                  | sans objet                                                                      | en tête, en moulinette                                                               |
| Infos utiles          | hauteur, départ assis, circuit (couleur et numéro, comme à Bleau)               | hauteur, nombre de dégaines                                                          |
| En salle              | couleur des prises                                                              | couleur des prises                                                                   |

- **À vue** : réussie au premier essai, sans aucune information préalable (voie seulement : en bloc, on regroupe à vue et flash sous « flash »).
- **Flash** : réussie au premier essai, en ayant vu quelqu’un la grimper ou avec des conseils.
- **Après travail** : réussie après un ou plusieurs essais ratés, dans la séance ou avant.
- **Pas enchaînée** : essayée, pas encore réussie, donc sans style. Ces essais comptent pour savoir si une croix future est un flash ou non.
- **Croix** : le premier enchaînement d’une ligne. Les suivants sont des **répétitions** : ils restent dans le carnet mais ne comptent pas dans la pyramide.

Lieux : un site (falaise, site de bloc ou salle) contient des secteurs, qui contiennent des lignes. Une ligne est soit un bloc, soit une voie. Chaque site a un secteur « Général », créé avec lui, pour ne pas avoir à en saisir un en salle ou sur un petit spot.

## Fonctionnalités

### Version 1

**Comptes** : connexion avec Better Auth, par code à usage unique envoyé par e-mail. Le code se saisit dans l’app : sur iPhone, un lien magique s’ouvrirait dans Safari, qui ne partage pas ses cookies avec l’app installée. Les sessions durent 90 jours, on ne se reconnecte pas au pied d’un bloc. Chaque grimpeur ne voit que ses données. Un serveur personnel peut fermer les inscriptions : les comptes existants se connectent, une adresse inconnue ne reçoit aucun e-mail, et la page l’annonce sans dire qui a un compte.

**Compte démo** : en lecture seule, avec des données réalistes, pour voir le carnet et la progression sans créer de compte. Deux secteurs y ont leur topo, dessiné en SVG (`public/topos`) pour n’emprunter la photo de personne, avec des lignes placées et quelques tracés.

**Profil** : l’accueil présente le grimpeur, son prénom et depuis quand il grimpe, puis ses croix et son niveau max en bloc et en voie, la carte de ses sites en extérieur (une salle n’en a pas besoin), ses lieux récents et ses derniers blocs et voies. Un compte vide affiche à la place les trois premiers pas : ajouter un site, commencer une séance, noter ses essais. Les réglages (prénom, thème, carnet en CSV, compte) ont leur propre page.

**Sites, secteurs, lignes** : création rapide depuis le terrain. Type de site, adresse et position facultatives ; une salle n’en a pas besoin, elle reste hors des cartes et sa page n’a pas d’onglet Infos. Sans carte, c’est la photo qui retrouve une ligne de salle : sa page la demande en grand. Une étoile met un site en favori : il passe en tête de liste, et quand plus de huit sites sont placés, la carte du profil ne garde que les favoris. En V1, un site et tout ce qu’il contient restent privés à celui qui l’a créé.

**Spots connus** : en créant un site, l’app propose ceux qu’OpenStreetMap connaît à moins de 20 km, autour du téléphone ou d’une commune, du plus proche au plus loin et sans ceux déjà notés. En choisir un remplit le nom, le type et la position ; tout reste modifiable avant d’ajouter.

**Carte** : un site se place de trois façons, qui se complètent : chercher son adresse, prendre la position du téléphone une fois sur place, puis ajuster l’épingle à la main (le parking, le pied des voies). Les sites placés apparaissent sur une carte, et « Y aller » ouvre l’itinéraire dans l’application de cartes du téléphone. Dehors, chaque bloc et chaque voie se place aussi sur la carte du site, au pied : la position du téléphone une fois devant, puis la pastille à ajuster du doigt. La carte du site les montre tous ; de loin ce sont des points, en zoomant chacun affiche sa cotation. La page d’une ligne la centre parmi ses voisines, dit à quelle distance elle est du point du site, et « Y aller » y mène.

**Pluie** : sur un site en extérieur placé sur la carte, la pluie des dernières 48 heures, heure par heure, et le temps écoulé depuis la dernière averse. Le grès de Fontainebleau est fragile mouillé : sur un site de bloc, l’app rappelle d’attendre qu’il ait séché. Les données viennent d’Open-Meteo.

**Photos et topo** : jusqu’à six photos par ligne. La première sert de topo : on y trace la ligne au doigt, du départ à la sortie. Le tracé est stocké en points de 0 à 1 et simplifié, il tombe juste à toutes les tailles d’écran. Le téléphone réduit la photo avant l’envoi, le serveur la réencode et retire ses métadonnées EXIF, position GPS comprise. Chaque secteur a aussi sa photo, la paroi ou le rocher en entier, où ses lignes viendront se placer ; sur un site d’un seul secteur, c’est la photo du site. Elle s’affiche en entier, sans recadrage, en tête de ses lignes ; une nouvelle remplace l’ancienne. Chaque bloc ou voie y garde sa place, en x et y de 0 à 1 comme le tracé : un téléphone qui l’ignore ne l’efface pas en renvoyant la ligne, et elle se perd quand la ligne change de secteur. Elle se pose depuis l’onglet Infos de la ligne : un toucher sur la photo, puis la pastille à faire glisser jusqu’au départ, ou les flèches au clavier ; les voisines déjà placées servent de repères. Sur la page du site, les lignes placées apparaissent sur la photo de leur secteur, chacune avec sa cotation, et s’ouvrent d’un toucher : en salle, c’est le plan du mur.

**Grandes voies** : une voie peut se découper en longueurs, chacune avec sa cotation, du bas vers le haut. Elle prend la cotation de sa longueur la plus dure, celle qui compte dans la pyramide et le niveau max. Les essais et la croix se notent sur la voie entière.

**Séance** : je choisis le site (le dernier fréquenté est proposé d’office), puis j’ajoute les lignes tentées (recherche, pastille sur la photo du secteur ou création à la volée). Une séance peut mélanger bloc et voie, comme souvent en salle : la discipline se choisit par ligne, et l’app propose celle du type de site (bloc pour un site de bloc, voie pour une falaise, la dernière utilisée en salle). En choisissant une ligne, je vois si je l’ai déjà essayée. Pour chaque ligne : nombre d’essais, enchaînée ou non, style, mode en voie, ressenti de cotation (plus facile, juste, plus dur).

**Carnet** : toutes mes croix et répétitions, filtrables par discipline, site, plage de cotations, style et période.

**Carnet en CSV** : depuis les réglages, tout le carnet s’exporte en un fichier, une ligne par passage (date, site, secteur, ligne, cotation, longueurs d’une grande voie, couleur des prises, essais, style…), séparé par des points-virgules pour s’ouvrir tel quel dans un tableur réglé en français. Le même format s’importe : sites, secteurs, lignes et séances manquants sont créés, un passage déjà noté n’est pas ajouté deux fois, et chaque ligne fautive est signalée avec son numéro sans bloquer les autres. L’import passe par les opérations de la synchro, donc par les mêmes règles : un flash sur une ligne déjà essayée redevient après travail.

**Partage d’une séance** : depuis une séance, un lien public en lecture seule, à envoyer à ceux qui grimpaient avec soi. Il montre le site, la date, les lignes, les essais, les croix et les répétitions, mais ni les notes, ni l’adresse du site, ni le compte. Le lien ne s’ouvre que si on le connaît, n’est pas indexé, et cesse de marcher dès qu’on arrête le partage ; repartager en crée un nouveau.

**Progression** : en tête, le mois en cours dessiné en croix, une par ligne enchaînée avec sa cotation, toutes disciplines confondues. Puis une vue par discipline :

- pyramide des croix par cotation (flash et à vue d’une couleur, après travail d’une autre), où chaque ligne compte une fois ;
- cotation max par mois ;
- volume par séance : lignes tentées, enchaînées ou non.

La moulinette est exclue par défaut des vues voie, avec une case pour l’inclure. Les lignes sans cotation (certaines salles) n’entrent pas dans les statistiques.

**Hors ligne (PWA)** : installable sur le téléphone. Une séance complète se saisit sans réseau et se synchronise au retour, sans doublon.

### Ensuite

- Profil public. C’est là que la visibilité publique d’un site servira.

## Règles métier

| Règle                                                                                                                                                                             | Où elle est vérifiée                                                                        |
| --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------- |
| La cotation appartient à l’échelle de la discipline (6A+ pour un bloc, 6a+ pour une voie)                                                                                         | schéma Zod partagé client et serveur                                                        |
| La cotation est obligatoire, sauf pour une ligne de salle                                                                                                                         | Zod                                                                                         |
| La couleur des prises ne se note qu’en salle                                                                                                                                      | Zod, construit selon le type du site                                                        |
| Une grande voie a au moins deux longueurs et prend la cotation de la plus dure                                                                                                    | Zod                                                                                         |
| Une ligne est placée sur la photo de son secteur en entier ou pas du tout, entre 0 et 1, et perd cette place en changeant de secteur                                              | Zod, contrainte CHECK en base, et la synchro pour le changement de secteur                  |
| À vue n’existe qu’en voie                                                                                                                                                         | schéma Zod de la tentative, construit selon la discipline de la ligne                       |
| Le mode (tête ou moulinette) est obligatoire en voie, absent en bloc                                                                                                              | schéma Zod de la tentative, construit selon la discipline de la ligne                       |
| Le style est renseigné si et seulement si la ligne est enchaînée                                                                                                                  | Zod                                                                                         |
| Plus d’un essai pour réussir donne forcément « après travail »                                                                                                                    | Zod                                                                                         |
| À vue et flash exigent un seul essai et aucune tentative antérieure sur cette ligne                                                                                               | fonction du domaine appelée par les Server Actions et par `/api/sync`, avec tests unitaires |
| Une tentative est antérieure si sa séance a une date plus ancienne, ou la même date et a été créée avant                                                                          | même fonction                                                                               |
| Un flash reçu par la synchro qui viole cette règle (essai raté saisi ailleurs, séance plus ancienne saisie après coup) est requalifié en après travail, et l’interface le signale | `/api/sync`, avec tests unitaires                                                           |
| Une ligne n’apparaît qu’une fois par séance                                                                                                                                       | contrainte d’unicité sur `(seanceId, ligneId)`                                              |
| Une tentative envoyée deux fois par la synchro n’est enregistrée qu’une fois                                                                                                      | identifiant généré côté client, création ignorée s’il existe déjà                           |
| Chacun ne lit et n’écrit que ses propres données                                                                                                                                  | chaque Server Action et chaque opération de `/api/sync`                                     |
| Seule la première croix d’une ligne compte dans la pyramide et la cotation max                                                                                                    | calcul de la progression, avec tests unitaires                                              |
| Une ligne démontée ou disparue reste dans le carnet mais n’est plus proposée en séance                                                                                            | champ `retireeLe`                                                                           |

Chaque cotation est stockée avec son rang numérique dans son échelle, pour trier et calculer la pyramide. Les rangs avancent de 10 en 10, pour pouvoir glisser une cotation intermédiaire (6b/6b+) sans tout renuméroter. Il n’y a pas de conversion entre bloc et voie : les deux échelles ne mesurent pas la même chose.

## Modèle de données

```mermaid
erDiagram
    Utilisateur ||--o{ Seance : note
    Utilisateur ||--o{ Site : "crée"
    Site ||--o{ Secteur : contient
    Secteur ||--o{ Ligne : contient
    Site ||--o{ Seance : accueille
    Seance ||--o{ Tentative : regroupe
    Ligne ||--o{ Tentative : "reçoit"
    Ligne ||--o{ Photo : illustre
    Secteur ||--o{ Photo : "montre"
    Seance ||--o| Partage : "s'ouvre par"

    Seance {
        uuid id PK
        uuid utilisateurId FK
        uuid siteId FK
        date date
        string notes
    }
    Site {
        uuid id PK
        uuid utilisateurId FK
        string nom
        enum type "FALAISE, BLOC, SALLE"
        string adresse "facultative"
        float lat "facultatif"
        float lng "facultatif"
        enum visibilite "PRIVE, PUBLIC"
        boolean favori
    }
    Secteur {
        uuid id PK
        uuid siteId FK
        string nom
    }
    Ligne {
        uuid id PK
        uuid secteurId FK
        enum discipline "BLOC, VOIE"
        string nom
        string cotation "6B+ ou 6b+, facultative en salle"
        int rang "ordre dans l'échelle, de 10 en 10"
        int hauteur "en mètres, facultatif"
        boolean departAssis "bloc"
        string circuitCouleur "bloc"
        string circuitNumero "bloc, 12 ou 12bis"
        enum couleurPrises "en salle : JAUNE, ORANGE, ROUGE… facultative"
        int degaines "voie"
        string[] longueurs "grande voie : la cotation de chaque longueur"
        float lat "le pied, sur la carte du site, facultatif"
        float lng
        float photoX "sa place sur la photo du secteur, de 0 à 1, facultative"
        float photoY
        date retireeLe "salle démontée, bloc cassé ou interdit"
    }
    Tentative {
        uuid id PK
        uuid seanceId FK
        uuid ligneId FK
        int essais "essai réussi compris"
        boolean enchainee
        enum style "A_VUE, FLASH, APRES_TRAVAIL, vide si pas enchaînée"
        enum mode "TETE, MOULINETTE (voie)"
        enum ressenti "PLUS_FACILE, JUSTE, PLUS_DUR, facultatif"
    }
    Photo {
        uuid id PK
        uuid ligneId FK "ou secteurId, jamais les deux"
        uuid secteurId FK "ou ligneId"
        bytes image "JPEG réencodé, 1600 px au plus"
        bytes miniature "400 px, carrée"
        int largeur
        int hauteur
        json trace "points x, y de 0 à 1, facultatif"
    }
    Partage {
        string jeton PK "144 bits tirés au hasard"
        uuid seanceId FK "unique"
    }
```

- Les tables synchronisées (site, secteur, ligne, séance, tentative) ont aussi `creeLe`, `modifieLe` et `supprimeLe`, absents du schéma pour le garder lisible. La suppression est logique : une suppression faite hors ligne doit pouvoir se synchroniser.
- En voie, le mode enregistré est celui de l’essai réussi, ou du dernier essai si la ligne n’est pas enchaînée.
- Un départ assis et un départ debout sont deux lignes, chacune avec sa cotation.
- Le lien public d’une séance vit dans sa propre table : l’arrêter ou le créer ne touche pas à la séance, donc pas à sa date de modification, qui départage la synchro.
- Les photos ne passent pas par la synchro : trop lourdes pour IndexedDB. Le téléphone reçoit seulement l’adresse de la photo de chaque secteur et la place des lignes dessus ; l’image est gardée par le service worker la première fois qu’elle s’affiche, ou dès l’ouverture d’une séance sur le site. Elles sont rangées dans PostgreSQL, avec leur miniature : un carnet personnel en compte peu, et la sauvegarde de la base les emporte.

Base PostgreSQL, schéma et migrations avec Prisma. Les identifiants sont des UUID générés côté client : une séance créée hors ligne a déjà son identifiant définitif, il n’y a rien à renuméroter à la synchro.

## Hors ligne et synchronisation

La saisie de séance est local-first : elle écrit toujours d’abord sur le téléphone, même avec du réseau, puis une file d’attente envoie les changements au serveur. Il n’y a qu’un chemin d’écriture pour les séances, et il sert à chaque séance, pas seulement en zone blanche.

### Sur le téléphone

- Le service worker (Serwist) met en cache l’application, dont la page de saisie de séance. C’est un Client Component qui lit l’identifiant dans l’URL et les données dans IndexedDB : une séance créée hors ligne n’existe pas encore sur le serveur, un Server Component ne pourrait pas l’afficher.
- Rien de `/api/` n’est gardé en cache, sauf les photos. Une ancienne réponse de `/api/sync`, rejouée quand le réseau lâche juste après un envoi, effacerait du téléphone la séance qui vient de partir : cette lecture vient du réseau ou échoue, et IndexedDB garde la main.
- Au lancement, avec du réseau, l’app copie dans IndexedDB toutes les données de l’utilisateur : sites, secteurs, lignes et tentatives. Un carnet personnel pèse peu. On peut donc partir sur un site jamais ouvert, chercher une ligne, et savoir si on l’a déjà essayée.
- L’app demande un stockage persistant (`navigator.storage.persist()`), pour que le navigateur ne vide pas une file pas encore envoyée.

### La file d’attente

- Chaque création, modification ou suppression part dans une file, stockée dans IndexedDB.
- La file est envoyée à `POST /api/sync` au lancement de l’app, à l’événement `online`, quand l’app revient au premier plan (`visibilitychange`) et après chaque écriture. En cas d’échec, l’app réessaie avec un délai croissant. `online` ne suffit pas : il indique qu’une interface réseau existe, pas qu’internet répond. C’est l’échec de la requête qui dit qu’on est hors ligne.
- L’interface affiche ce qui attend d’être synchronisé, et ce que le serveur a refusé ou requalifié.
- Si la session a expiré, la file reste intacte et l’app demande de se reconnecter.

### Côté serveur

```ts
type Operation = {
  type: 'site' | 'secteur' | 'ligne' | 'seance' | 'tentative';
  action: 'creer' | 'modifier' | 'supprimer';
  id: string;
  donnees?: unknown;
  modifieLe: string;
};

type Lot = { version: number; operations: Operation[] };

type Reponse = {
  id: string;
  statut: 'ok' | 'deja_recu' | 'requalifiee' | 'refusee';
  raison?: string;
}[];
```

- Le serveur traite les opérations dans l’ordre des dépendances (site, secteur, ligne, séance, tentative) et répond pour chacune.
- Création : si l’identifiant existe déjà chez cet utilisateur, l’opération est ignorée et répond `deja_recu`. C’est le cas courant : la réponse s’est perdue, le téléphone renvoie le lot.
- Modification : la version la plus récente gagne, d’après `modifieLe`.
- Suppression : `supprimeLe` est renseigné, rien n’est effacé.
- Propriétaire : un identifiant qui existe chez un autre utilisateur est refusé, comme une tentative qui pointe vers la séance ou la ligne d’un autre.
- Une opération refusée ne bloque pas la file : elle en sort et apparaît « à corriger » dans l’interface.
- Le lot porte un numéro de version : après un déploiement, une ancienne version de l’app peut encore envoyer l’ancien format.

La synchro passe par une route API et pas par une Server Action : les identifiants des Server Actions changent à chaque build, et une PWA qui a gardé l’ancienne version en cache recevrait une erreur après un déploiement. La route garde un contrat stable et versionné, testable avec curl. Pour les autres Server Actions, l’app propose de recharger quand un nouveau service worker est installé.

L’API Background Sync n’existe pas sur Safari, d’où la synchro déclenchée par l’app elle-même.

## Écrans et routes

| Route                                   | Contenu                                                                                                                                                   |
| --------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `/`                                     | profil : prénom, croix et niveau max, carte des sites, lieux récents, derniers passages, état de la synchro ; les premiers pas pour un compte vide        |
| `/reglages`                             | prénom, thème, export et import du carnet, compte                                                                                                         |
| `/connexion`                            | code par e-mail, compte démo                                                                                                                              |
| `/seance`                               | nouvelle séance : choix du site, lu dans IndexedDB pour marcher hors ligne                                                                                |
| `/seance?id=<uuid>`                     | saisie d’une séance : grosses cibles (+1 essai, enchaînée, style), utilisables d’une main, mains pleines de magnésie, et lisibles en plein soleil         |
| `/carnet`                               | toutes les croix et répétitions par mois, filtres dans l’URL pour pouvoir partager une vue                                                                |
| `/progression`                          | le mois en croix, puis onglets bloc et voie : pyramide, cotation max, volume                                                                              |
| `/sites`, `/sites/[id]`, `/lignes/[id]` | les lieux et leur carte ; un site en onglets (lignes, séances, infos : carte, adresse, pluie) ; une ligne avec ses photos, puis ses passages et ses infos |
| `/api/sync`                             | point d’entrée de la synchronisation                                                                                                                      |
| `/api/photos/[id]`                      | une photo, ou sa miniature avec `?miniature`, servie seulement à son propriétaire                                                                         |
| `/api/carnet`                           | le carnet en CSV, en téléchargement                                                                                                                       |
| `/s/[jeton]`                            | une séance partagée, lisible sans compte                                                                                                                  |

Lecture en Server Components, écriture en Server Actions validées par Zod. `/seance` fait exception : c’est une page statique en cache, rendue côté client depuis IndexedDB, qui écrit dans la file et passe par `/api/sync`, avec ou sans réseau. Hors ligne, les autres pages affichent leur dernière version en cache, si elles ont déjà été consultées.

### Interface

Pensée comme un topo d’escalade, à lire dehors et à utiliser d’une main, en thème clair comme en sombre :

- des pages blanches, des zones en gris pierre (`#f3f4f1`) et l’encre (`#15171a`) pour le texte et les actions ; la nuit, les mêmes rôles passent en graphite (`#101214`) avec une encre claire. Par défaut l’app suit le réglage du téléphone, et les réglages permettent de forcer l’un ou l’autre ;
- la couleur vient des cotations, comme les circuits peints de Bleau : jaune jusqu’au 5, orange pour le 6a, bleu pour le 6b, rouge pour le 6c, noir à partir du 7, en bloc comme en voie (`bandeDe` dans `src/domaine/cotations.ts`). Les tuiles de cotation, les repères sur les photos et les cartes, le tracé d’une ligne, la pyramide et les croix du mois en prennent la teinte ; une cotation de salle sans échelle reste en gris ;
- en salle, un anneau à la couleur des prises entoure la tuile : la tuile dit la difficulté, l’anneau dit quoi chercher sur le mur. La couleur est aussi écrite à côté du nom, et la recherche la comprend ;
- la croix de la marque est tracée comme au stylo, deux traits effilés : c’est elle qui marque une ligne faite, toujours accompagnée de sa date ou d’un libellé pour ne pas être prise pour un bouton de fermeture. Pendant la séance, elle se trace sous le doigt en deux coups de stylo au moment où la ligne passe, avec une brève vibration sur les téléphones qui le permettent, sauf si le système demande moins d’animations ;
- Instrument Sans pour le texte, Barlow Condensed en gras pour les titres et tous les chiffres (cotations, dates, compteurs) ;
- des listes ouvertes, séparées par des filets, plutôt que des blocs arrondis ; les chiffres d’en-tête ne sont pas encadrés, glissés dans une phrase ou alignés sur une ligne ;
- les parties d’une page sont des onglets soulignés ; un choix entre deux vues de la même chose (bloc ou voie, toutes, à faire ou faites, croix ou répétitions) prend la forme de segments avec leurs comptes. Le choix vit dans l’adresse : il se partage et le retour arrière le retrouve ;
- un site se parcourt secteur par secteur : sa photo porte des pastilles numérotées dans la couleur de chaque ligne, et la liste à côté suit les mêmes numéros ;
- cibles d’au moins 44 px, les actions principales en bas de l’écran, sous le pouce ;
- sur téléphone, une barre posée en bas : Profil, Carnet, Lieux, Progression, et au centre le bouton + qui ouvre une séance. Tant qu’une séance porte la date du jour, il la reprend et affiche un point ; les photos et les cartes vont d’un bord à l’autre ;
- sur ordinateur, à partir de 1024 px, la barre devient une colonne en gris pierre, la marque en tête et « Nouvelle séance » en bas, présente aussi pendant la saisie. Les pages passent sur deux colonnes : la photo d’un secteur ou d’une ligne reste à gauche pendant qu’on parcourt la liste, le carnet devient un tableau, la saisie d’une séance met l’ajout de lignes à droite des lignes notées ;
- la page de connexion montre un topo dessiné à l’encre où les croix se tracent une à une, de la ligne la plus facile à la plus dure : c’est la seule animation que personne n’a demandée, et elle s’efface si le système demande moins de mouvement ;
- en tête de la progression, les croix du mois sur un panneau à l’encre, chacune un peu penchée ; tant que le mois commence sans croix, le précédent garde la place ;
- les cartes gardent les tuiles d’OpenStreetMap, adoucies le jour et inversées par un filtre CSS la nuit.

Les couleurs et les polices sont déclarées dans `src/app/globals.css`. Le thème sombre redéfinit les mêmes variables sous `[data-theme='sombre']`, posé avant l’affichage par un petit script dans `<head>` (`src/app/theme.ts`) pour éviter un flash blanc. Classes partagées : `champ` pour les saisies, `bouton` pour les boutons, `groupe` pour les blocs de réglages, `titre-page` pour les grands titres.

## Stack

- Next.js (App Router), TypeScript strict
- PostgreSQL et Prisma
- Better Auth : code à usage unique par e-mail
- Zod pour la validation, partagée entre formulaires, synchro et serveur
- Tailwind CSS
- Serwist (service worker) et idb pour IndexedDB
- Recharts pour les graphiques
- Leaflet et les tuiles OpenStreetMap pour les cartes, Nominatim pour la recherche d’adresse, Overpass pour les spots connus
- sharp pour réencoder les photos
- Open-Meteo pour la pluie des sites
- Vitest et Playwright
- Docker, GitHub Actions

## Lancer le projet

Il faut Node 24 et Docker.

```bash
cp .env.example .env   # puis donner une valeur à BETTER_AUTH_SECRET : openssl rand -hex 32
docker compose up -d   # PostgreSQL sur le port 5433, Mailpit sur 1025 et 8025
npm install
npx prisma migrate deploy
npm run db:demo        # facultatif : le compte démo et ses huit mois de séances
npm run dev
```

L’app tourne sur http://localhost:3000. Les codes de connexion arrivent dans Mailpit, sur http://localhost:8025.

Le service worker est désactivé en dev. Pour essayer le hors ligne, il faut un build de production :

```bash
npm run build
npm start
```

| Commande               | Rôle                                          |
| ---------------------- | --------------------------------------------- |
| `npm run dev`          | serveur de développement                      |
| `npm run build`        | build de production, service worker compris   |
| `npm start`            | sert le build de production                   |
| `npm test`             | lance les tests Vitest une fois               |
| `npm run test:watch`   | relance les tests à chaque modification       |
| `npm run test:e2e`     | lance les tests Playwright contre le build    |
| `npm run lint`         | ESLint                                        |
| `npm run format`       | formate tout le projet avec Prettier          |
| `npm run format:check` | vérifie le formatage sans rien modifier       |
| `npm run db:migrate`   | crée une migration après un changement Prisma |
| `npm run db:demo`      | recrée le compte démo, aux dates du jour      |

## Tests et CI

- **Vitest** : échelles de cotation (ordre, rang, validation), règles de style, règle d’historique (y compris une séance saisie après coup), calcul de la pyramide (répétitions exclues), traitement d’un lot de synchro (doublon, ordre, refus, requalification, propriétaire), cotation d’une grande voie, position d’une ligne sur la carte et sur la photo (complète ou absente, dans les bornes), étoile d’un site gardée quand le téléphone ne l’envoie pas, dates relatives (« hier », « il y a 3 jours »), lecture et écriture du CSV (guillemets, séparateurs, formules désamorcées, longueurs, aller-retour).
- **Playwright**, contre un build de production, car le service worker ne tourne pas en dev :
  - passer hors ligne, créer une séance avec deux tentatives, revenir en ligne, vérifier que le carnet contient les deux croix et aucune en double ;
  - laisser un envoi à `/api/sync` arriver au serveur mais couper sa réponse, laisser l’app renvoyer le lot, vérifier qu’il n’y a toujours aucun doublon ;
  - couper le réseau entre l’envoi et la relecture, vérifier que la séance envoyée reste sur le téléphone ;
  - importer un carnet en CSV, vérifier la requalification d’un flash, l’exporter puis le réimporter sans qu’aucun passage ne s’ajoute ;
  - importer un fichier avec des fautes et vérifier que seules les lignes valides entrent ;
  - noter une grande voie en trois longueurs, vérifier qu’elle prend la cotation de la plus dure et que le formulaire repart à vide ;
  - placer un bloc sur la carte du site d’un toucher, vérifier l’itinéraire, puis le retirer de la carte ;
  - ajouter la photo d’un site puis la remplacer, sans en garder deux, et vérifier qu’elle ne se montre qu’à son propriétaire ;
  - créer une salle, vérifier qu’elle n’a ni carte ni onglet Infos et que sa ligne demande une photo ;
  - donner une couleur de prises à une ligne de salle, la changer, et retrouver la ligne en cherchant cette couleur pendant une séance ;
  - choisir un spot proche, vérifier que la position exacte ne part pas et que le site arrive placé sur la carte, puis noter un site à la main quand OpenStreetMap ne répond pas (un faux serveur Overpass local remplace le vrai) ;
  - mettre un site en favori, le renommer sans perdre l’étoile, puis la retirer ;
  - ouvrir une ligne depuis sa pastille sur la photo du site, posée à sa place ;
  - ajouter deux lignes à une séance depuis la photo du secteur, réseau coupé ;
  - placer une ligne sur la photo du site d’un toucher, la faire glisser, la retirer, puis la reposer au clavier ;
  - placer une ligne sur la photo par la synchro, la renvoyer sans sa place sans la perdre, la changer de secteur, et vérifier que la base refuse une place à moitié ou hors de la photo ;
  - vérifier que la navigation passe en colonne à gauche du contenu sur ordinateur et reste en bas sur téléphone ;
  - choisir un prénom dans les réglages, le retrouver en titre du profil, puis l’effacer ;
  - partager une séance, l’ouvrir sans compte sans y trouver ses notes, arrêter le partage et vérifier que le lien ne mène plus nulle part ;
  - fermer les inscriptions, demander un code avec une adresse inconnue, vérifier que rien n’est créé et que la page ne dit pas si le compte existe (un second serveur, sur le port 3102, sert le même build avec ce réglage).
- **Connexion dans les tests** : une session créée directement en base, son cookie posé par Playwright. Aucun mode de connexion de test n’existe en production.
- **GitHub Actions** sur chaque push : lint, formatage, `tsc --noEmit`, Vitest, build, puis Playwright contre ce build avec un PostgreSQL en service.

Les tests Playwright se lancent après un build, sur le port 3100 pour ne pas gêner `npm run dev`. Les fichiers de tests tournent en parallèle, chaque worker avec son propre compte (`e2e-1@croix.test`, `e2e-2@croix.test`…), recréé à chaque lancement et remis en état avant chaque test.

```bash
npx playwright install chromium   # une seule fois
npm run build
npm run test:e2e
```

## Déploiement

Image Docker en sortie standalone de Next.js, PostgreSQL dans un second conteneur, sur mon homelab derrière un reverse proxy en HTTPS.

- HTTPS dès la première semaine : le service worker et `crypto.randomUUID()` ne fonctionnent qu’en contexte sécurisé, il en faut un pour tester sur le téléphone.
- La sortie standalone n’embarque pas la CLI Prisma. Un conteneur de migration, construit depuis une étape dédiée du Dockerfile, lance `prisma migrate deploy` avant le démarrage de l’app.
- Les e-mails partent par un fournisseur SMTP transactionnel : envoyés depuis l’IP du homelab, ils finiraient en spam.
- `pg_dump` chaque nuit, copié hors du serveur.

Sur le serveur, `.env.production` reprend `.env.example` avec les valeurs de production : `POSTGRES_PASSWORD`, `DATABASE_URL` vers l’hôte `postgres`, `BETTER_AUTH_URL` à l’adresse publique en HTTPS, `SMTP_URL` du fournisseur transactionnel. Une fois son compte créé, `INSCRIPTIONS_FERMEES="1"` empêche d’en créer d’autres : les visiteurs gardent le compte démo.

```bash
docker compose -f compose.prod.yaml up -d --build   # base, migration, puis app sur 127.0.0.1:3000
docker compose -f compose.prod.yaml run --rm migration npm run db:demo   # compte démo, à relancer pour le rafraîchir
```

## Ce que le projet montre

- Une vraie modélisation métier : deux disciplines, deux échelles, des règles qui dépendent de l’historique.
- Next.js récent : Server Components, Server Actions, route handler, PWA.
- Le hors ligne en local-first, avec une synchro idempotente : un problème courant en entreprise.
- Des règles métier couvertes par des tests, et des tests de bout en bout des parcours les plus risqués.
- Une app que j’utilise moi-même, déployée sur mon propre serveur, et visible sans inscription grâce au compte démo.

## Jalons indicatifs

- **Semaine 1** : homelab en HTTPS, connexion testée dans l’app installée sur le téléphone, et un prototype hors ligne : une page en cache, une écriture dans IndexedDB, un envoi à `/api/sync`. Serwist tourne avec Turbopack grâce à `@serwist/turbopack`. La connexion passe par Better Auth plutôt qu’Auth.js : son équipe maintient Auth.js depuis 2025, et son plugin de code par e-mail évite le lien magique qui s’ouvre hors de l’app sur iPhone.
- **Semaine 2** : modèle Prisma, sites, secteurs et lignes.
- **Semaine 3** : saisie de séance directement en local-first, et carnet.
- **Semaine 4** : progression (pyramide, cotation max, volume).
- **Semaines 5 et 6** : synchro complète (modifications, suppressions, refus, requalification), tests de bout en bout, compte démo.
- **Semaine 7** : nouvelle interface (barre de navigation, accueil en tableau de bord), adresse et carte des sites, photos des lignes avec leur tracé, puis un thème sombre et une interface plus moderne, la pluie des dernières 48 heures sur les sites, l’export et l’import du carnet en CSV, le partage d’une séance par lien et les grandes voies, puis les blocs et les voies placés sur la carte du site, un accueil en profil, les sites favoris, et des onglets sur les pages d’un site et d’une ligne, puis une mise en page pour ordinateur.
- **Semaine 8** : interface repensée comme un topo (couleurs des cotations, croix au stylo, secteurs numérotés sur leur photo, colonne et tableaux sur ordinateur), séance du jour à reprendre, lignes ajoutées depuis la photo sans réseau, couleur des prises en salle, spots connus d’OpenStreetMap, captures et parcours hors ligne en images.

La connexion par GitHub, première coupe prévue si le temps manquait, n’a pas été faite : le code par e-mail suffit, et le compte démo se visite sans inscription.

## Points d’attention

- **Topos** : les topos publiés sont protégés par le droit d’auteur. Pas d’import de guides, chacun saisit ses propres lignes.
- **Sites sensibles** : certains sites ont des accès négociés ou des interdictions temporaires (nidification). Les sites sont privés et la position GPS reste facultative. Les photos perdent leurs métadonnées EXIF, position comprise, à l’envoi.
- **Services d’OpenStreetMap** : les tuiles et Nominatim sont gratuits mais demandent un usage mesuré. Une recherche d’adresse ne part que sur demande, jamais pendant la frappe, et l’attribution reste visible sur chaque carte. Le texte cherché quitte l’app pour Nominatim, et « Y aller » ouvre Google Maps : rien ne part tant que le grimpeur ne le demande pas.
- **Overpass** : l’API qui interroge les données d’OpenStreetMap (ODbL, attribution sous la liste). Le téléphone arrondit sa position au dixième de degré, une dizaine de kilomètres, avant de l’envoyer au serveur, qui demande un rectangle autour et garde la réponse une journée ; les distances se calculent sur le téléphone. Les serveurs publics tombent souvent en panne : celui de Private.coffee, ouvert à tous les projets, est relayé par celui d’OpenStreetMap France (moins de 1 000 requêtes par jour), et si aucun ne répond, le site se note à la main. Le serveur principal, overpass-api.de, déconseille son usage dans les apps. Les voies, les blocs d’un circuit et les accrobranches sont laissés de côté. `OVERPASS_URL` permet d’en choisir un autre. Seuls les noms et les positions sont repris, jamais les voies.
- **Open-Meteo** : gratuit pour un usage non commercial, avec attribution (CC BY 4.0), affichée sous le graphique. C’est le serveur qui l’appelle, jamais le téléphone. Il envoie la position du site arrondie à un kilomètre environ, et garde la réponse une demi-heure : un même secteur ne coûte qu’un appel, et un échec n’est pas gardé. Si Open-Meteo ne répond pas, la page du site s’affiche sans la pluie.
- **Fichiers CSV** : un nom de ligne qui commence par `=`, `+`, `-` ou `@` serait exécuté comme une formule par le tableur qui ouvre l’export. Ces cellules partent précédées d’une apostrophe, retirée à l’import : le fichier revient à l’identique. L’import est limité à 2 Mo et 3 000 lignes, et refusé au compte démo.
- **Liens partagés** : la seule page lisible sans compte. Le jeton n’est pas l’identifiant de la séance mais 144 bits tirés au hasard, impossibles à deviner ; la page porte `noindex`, et ne montre ni notes, ni adresse, ni nom ou e-mail du grimpeur.
- **Cotations subjectives** : on garde la cotation officielle et le ressenti du grimpeur, sans modifier la première.
- **Salles** : les lignes changent tous les quelques mois, d’où `retireeLe` plutôt qu’une suppression. Certaines salles cotent par couleur : la cotation y est facultative.
- **iPhone** : une PWA installée n’y partage pas ses cookies avec Safari et n’a pas de Background Sync. La connexion et la synchro se testent aussi sur un vrai iPhone, pas seulement sur Android.

## Contribuer

On ne commite pas directement sur `main` : chaque changement part d’une branche, puis il est fusionné.

Les branches prennent le type du commit en préfixe : `feat/offline-session`, `fix/sync-order`, `docs/readme-setup`, `chore/docker-compose`. Les messages de commit suivent la spécification [Conventional Commits](https://www.conventionalcommits.org/fr/v1.0.0/) et sont écrits en anglais.

Un commit porte un seul changement : une dépendance, une configuration, un modèle, une fonctionnalité ou une suite de tests. Pas deux.

À chaque commit, Husky lance lint-staged sur les fichiers indexés (ESLint et Prettier, qui trie aussi les classes Tailwind), et commitlint refuse un message hors convention.
