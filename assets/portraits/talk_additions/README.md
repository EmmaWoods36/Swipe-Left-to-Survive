# Villain conversation sets (Dec 14 2026)

Art: ChatGPT, sent by Amber as `SLTS_TEST_Villain_Conversation_Sprites.zip`. Six pictures per villain, 640x720, see-through
background: `neutral`, `smug`, `menacing`, `upset`, `defeated`, `triumphant`. Nineteen villains; the two bosses' sets were
already in the game (`assets/portraits/talk/bosses/`), and the pack's copies of them are the same pictures, so they are not
repeated here.

Wired in `data/villainTalkSets.js` (which picture is which mood, and the mood of each line the villains speak) and measured in
`data/talkFaces.js` (where each face is, so everyone stands at Amy's scale).

Three things differ from the pack as sent:

| What | Why |
|---|---|
| `two_am/neutral.webp` is here but not used | Jay's neutral in conversation is the picture Amber sent for him the same day (`assets/portraits/talk/two_am_dec14/neutral.webp`). His other five moods are from this set. |
| `dark_humor/neutral.webp` is a cleaned copy | The picture as sent (and the older copy the game had) has white cut-out leftovers between Derrick's dreads. They are removed here; nothing else in the picture is changed. |
| `roman_industry_mystery` has no set | Retired: the art filed under that name is Nico's (`nico_boundary_pusher/`). |

`triumphant` is not shown anywhere yet: no scene has a villain speaking after he wins (a loss goes to the black GAME OVER
screen, which has no portrait).
