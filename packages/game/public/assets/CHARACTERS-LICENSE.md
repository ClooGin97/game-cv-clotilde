# Character sprites

`characters/characters.png` is cut from the character columns of the
**RPG Urban Pack** (v1.0, 2019) by Kenney.

- Pack page: https://kenney.nl/assets/rpg-urban-pack
- Author: Kenney (https://www.kenney.nl)
- License: Creative Commons Zero (CC0 1.0) —
  http://creativecommons.org/publicdomain/zero/1.0/

CC0 means the art is in the public domain: free for personal, educational and
commercial use, no attribution required (Kenney asks for optional credit).

## Sheet layout

64x480 px, 16x16 frames, 4 columns x 30 rows. Each character is a 3-row block
(stand / walk A / walk B) with columns facing left / down / up / right.
See `packages/game/src/characters/index.ts` for the sprite-key mapping.

## Derived characters

Characters 0-5 are Kenney's art unchanged. Characters 6-9 (champion, researcher,
speaker, volunteer) were added for the publications, talks, volunteering and awards
stops, by recolouring blocks 0 and 1: clothing and hair are hue-rotated while the
shared skin and outline palette is left untouched, so they match the pack's style.
CC0 places no restriction on derivative works.
