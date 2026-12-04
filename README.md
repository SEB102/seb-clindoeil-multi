# SEB-CLINDOEIL-MULTI

Jusqu'à **5 joueurs** en même temps, chacun avec sa propre caméra (ordinateur, webcam USB…), son élément mobile et son réglage. Tout tourne sur le même ordinateur.

## Par joueur
- **Actif** (case à cocher) : démarre sa caméra ; seul le joueur 1 est actif au départ.
- **Caméra** : choisie dans la liste (les joueurs reçoivent par défaut les caméras dans l'ordre).
- **Élément mobile** : yeux, tête, main gauche, main droite ; axe haut/bas ou gauche/droite (l'axe est dessiné, l'autre est bloqué) ; sensibilité ; recentrage de la tête.
- **Jeu** : *Accords* (registre basse / médium / aigu, 1 ou 2 octaves, regard qui change l'accord) ou *Gamme* (gamme, fondamentale, note mini / maxi).
- **Canal MIDI** (sortie MIDI) : joueur n = canal n par défaut.

## Caméra d'ambiance
Case « Caméra d'ambiance » : **une seule caméra** pour tous les joueurs actifs. Deux modes :
- **Suivi des personnes (corps entier)**, par défaut : le modèle *Pose Landmarker* repère chaque personne dans l'image. On **désigne chaque joueur d'un clic** sur la personne (les joueurs actifs sont demandés dans l'ordre ; bouton « Désigner » pour en réattribuer un). Le joueur est ensuite suivi où qu'il se déplace (association à la personne la plus proche de sa dernière position). Tête et yeux : visage rattaché à la personne ; mains : la main gauche (ou droite) est celle qui apparaît à gauche (ou à droite) dans l'image miroir, mesurée par rapport aux épaules, affinée par le modèle main.
- **Zones** : l'image est partagée en bandes égales, de gauche à droite, une par joueur actif.
Limites : pas de reconnaissance de visage ; si deux personnes se croisent ou se collent, leurs identités peuvent s'échanger ; un joueur sorti de l'image est « perdu » (le désigner à nouveau). Les yeux demandent un visage assez grand dans l'image.

## Commun
- **Grille d'accords** unique (`C Am7 Dm7 G7` par défaut) : barre d'espace, toucher l'écran, clic sur un accord, ou regard d'un joueur.
- **Sortie** : Audio (piano), MIDI (note ou contrôleur) ou OSC (adresse `/clindoeil/1`, `/clindoeil/2`…).
- Flux, volume, Pause.

## Lancer
Mac : `lancer.command` (Node.js). Windows : `LANCER.bat`. Page : http://localhost:8805/ — Chrome, Edge ou Opéra pour le MIDI.
Plusieurs caméras USB : éviter de toutes les brancher derrière un seul hub (bande passante).

Piano : Salamander Grand Piano (A. Holm, CC BY 3.0) via Tone.js. Détection : MediaPipe (Google, Apache 2.0). Licence : CC BY-NC 4.0.
