# Fiche portfolio

Les textes à coller sur le portfolio. Les images sont dans ce dossier : `ordinateur-clair.webp`, `telephone-clair.webp` (et leurs versions sombres), `hors-ligne.webp` pour le parcours animé.

## Français

**Croix, un carnet de grimpe qui marche sans réseau**

Mon carnet de grimpe : je note mes séances de bloc et de voie, même sans réseau au pied des rochers, et je suis ma progression par cotation.

**Le problème.** Au pied des blocs, il n’y a souvent pas de réseau. Une app classique y perd la séance, un carnet papier ne dit pas si je progresse. Et le bloc et la voie n’ont ni la même échelle ni les mêmes règles : 6A+ et 6a+ ne sont pas la même difficulté.

**Ce que j’ai fait.** Une application web installable. La séance s’écrit d’abord sur le téléphone, puis part au serveur dès que le réseau revient. On touche une ligne sur la photo du rocher, on compte les essais, on trace la croix. Au retour : le carnet, la pyramide des cotations, le niveau max mois par mois.

**Ce qui m’a demandé le plus de travail.** La synchronisation. Un envoi peut arriver au serveur sans que sa réponse revienne : le téléphone le renvoie, et rien ne doit être compté deux fois. Chaque opération porte son identifiant, le serveur reconnaît celles qu’il a déjà, et revérifie les règles de l’escalade : un « flash » noté hors ligne redevient « après travail » si un essai plus ancien arrive d’un autre appareil. Des tests coupent le réseau au pire moment pour s’en assurer. L’un d’eux a révélé que le cache de l’app pouvait effacer de l’écran une séance tout juste envoyée ; c’est corrigé.

**Technique.** Next.js 16 et React 19, TypeScript, PostgreSQL et Prisma, IndexedDB et service worker (Serwist), Zod partagé entre l’app et le serveur, Tailwind CSS, Leaflet. Tests avec Vitest et Playwright, intégration continue avec GitHub Actions, déploiement avec Docker.

**À essayer.** Le compte démo s’ouvre sans inscription, avec huit mois de séances inventées.

## English

**Croix, a climbing logbook that works with no signal**

My climbing logbook: I log bouldering and route sessions, even with no signal at the crag, and track my progress grade by grade.

**The problem.** There is often no signal at the foot of a boulder. A regular app loses the session there, and a paper notebook can’t tell me whether I’m improving. Bouldering and routes don’t share a grading scale or the same rules either: 6A+ and 6a+ are not the same difficulty.

**What I built.** An installable web app. A session is written to the phone first, then sent to the server once the network is back. You tap a line on the photo of the rock, count your attempts and tick the send. Back home, you get the logbook, the grade pyramid and your hardest grade month by month.

**The hardest part.** Syncing. A request can reach the server while its response gets lost: the phone sends it again, and nothing may be counted twice. Every operation carries its own id, the server recognises the ones it already has, and checks the climbing rules again: a “flash” logged offline becomes a “redpoint” if an earlier attempt comes in from another device. Tests cut the network at the worst moments to make sure of it. One of them showed that the app’s cache could wipe a session off the screen right after it was sent; that is fixed.

**Tech.** Next.js 16 and React 19, TypeScript, PostgreSQL and Prisma, IndexedDB and a service worker (Serwist), Zod shared by the app and the server, Tailwind CSS, Leaflet. Tested with Vitest and Playwright, continuous integration on GitHub Actions, deployed with Docker.

**Try it.** The demo account opens without signing up, with eight months of made-up sessions.
