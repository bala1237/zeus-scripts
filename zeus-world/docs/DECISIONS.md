# Zeus World: decisions

Decisions already taken, so they are not reopened by accident, and the questions still open. Add a row with the date when a decision is made; if one is reversed, change the row and say so in the changelog.

## Taken

| Topic | Decision |
| --- | --- |
| Plot size | 16 × 12 m on a 2 m grid |
| Taking part (29 Nov 2026, owner) | Nothing is given for arriving; a place is earned. Everything a viewer does earns Bolts, and **Bolts are spent** (on building and upgrading), not only counted |
| The Top 20 (29 Nov 2026) | The board in a community building shows the twenty who gave it the most, counted over the **last seven days**, so a name stays only while its owner keeps coming |
| Statues (29 Nov 2026) | **Everyone whose support passes the mark in a day gets a statue for that day.** The mark is 10k. It is a rule inside the system: never shown, never spoken |
| Citizenship (29 Nov 2026) | A **TikTok Super Fan** is a citizen for good and has a passport |
| Kings and Queens (29 Nov 2026) | Anyone who sends one of the biggest items (30k or more) or passes 50k in a day. They have a quarter of their own. The marks are never shown or spoken |
| Where the truth lives (29 Nov 2026) | The owner's own app (the one that reads the stream and has Zeya thank people) is the ledger. The world only displays what it is told |
| Support and standing (29 Nov 2026) | **The constitution's rule against ranking by support is overruled by the owner:** "support is what makes the stream successful and business runs on making money but also provide value." Supporters are honoured openly (statues, the royal quarter). Still kept: amounts are never shown or said, and Zeya never says "gift" |
| Interiors | Exteriors only for now |
| Cost | Keep spend low. Hard-edged and modular items are scripted in Blender for free; paid generation only for organic pieces (plants, citizens, statues, landmarks) |
| Quality bar | "Visual excellence is non-negotiable" (owner) |
| Engine | Three.js in the browser. Unreal was considered and rejected: it does not run in a phone browser |
| Asset packs | Not buying any. Style clash with the "not low-poly, not photoreal" rule, and licences often forbid shipping files to browsers. Used only as inspiration (painted temples, walls, market stalls) |
| Free sources | Poly Haven for skies and textures (CC0). Its models only selectively (single rocks, the bust) |
| Budgets | Props up to 30k triangles and 1.3 MB, plants up to 60k and 2.8 MB, with the original 5k and 10k as goals. Scripted models meet the goals; generated ones do not |
| Concept images | Nano Banana 2.1 on fal, 1:1, 2K, template prompt; owner approves a sheet before any 3D spend |
| Image to 3D | Trellis 2 on fal (resolution 1536, texture 2048, decimation 120000). Measured at $0.35 a model. Tripo P2 gave a cleaner result at $1.10; not adopted |
| Characters | Meshy rigging through fal. Mesh2Motion (free, browser) suggested by the owner, not evaluated |
| Construction stages | Done in code (a rising cut-off behind scaffolding), not separate models. The temple also has four real stage models |
| Citizen's tree | An oak, four growth-stage models; the leaning "resting" pose is to be done in code |
| Stream look | Deeper sky and grass, harder sun, less fill, saturation and contrast boost, because the first look was too pale for OBS |
| Working method | Deliver in batches with a checklist; the owner validates on the hosted preview |
| Documentation (22 Nov 2026) | The repository is the project's memory: `CLAUDE.md` as the entry point, plan, backlog, knowledge files, changelog, and skills for repeatable procedures. Documents are updated in the same commit as the change |
| Backlog (22 Nov 2026) | Kept as a file (`BACKLOG.md`), not GitHub Issues |
| Branches (22 Nov 2026) | Work is merged into the default branch at the end of each session, by pull request |
| Battles (22 Nov 2026) | The siege at the south gate is the accepted way to show a battle. A real TikTok battle runs five minutes, and the score dictates the action. Wiring to real events comes later |
| Bolts (23 Nov 2026) | People build from the Bolts they own and grow slowly. Comments and taps earn Bolts, and so does winning the games played on stream |
| Games on stream (23 Nov 2026) | The owner plays Family Feud, Bible quiz, number guessing and similar games on stream. Anyone can take part, and winners earn Bolts |
| Battle MVPs (23 Nov 2026) | The MVPs of a battle are its top three. They are the ones honoured and showcased afterwards. Amounts are never shown. This amends the constitution's rule on ranking by spend; see its addendum of 23 Nov 2026 |
| Backbone of the game (23 Nov 2026) | Left to Claude's recommendation by the owner: four ladders (home, street, city, world) and the city passing through ages (wood, stone, marble, gold). To be confirmed when the owner sees it working |
| First spectacle (23 Nov 2026) | Left to Claude's recommendation by the owner: "Zeus's storm of gold" |
| Stream format (23 Nov 2026) | The stream is wide (landscape). Camera shots are composed for that |
| City tour (23 Nov 2026) | A cinematic tour replaces the 360 rotation; place names appear on screen; calm pace by default |
| The owner's setup (24 Nov 2026) | Music is played on the same computer that streams. He goes live with OBS or TikTok LIVE Studio. His games run in a browser |
| Order of the stream features (24 Nov 2026) | Concert mode first, then the game stage |
| Music (24 Nov 2026) | Music gets its own stage, separate from the city. Concert mode inside the city was tried and rejected by the owner |
| Stage direction (25 Nov 2026) | The stage is to become a professional virtual laser and lighting system: 70% premium underground nightclub, 20% minimalist industrial techno, 10% festival spectacle; dark, restrained, physically coherent. Built in phases, each passed by the owner. The owner streams from macOS |
| Stage direction, revised (25 Nov 2026) | The owner sent the Transmission Prague 2016 laser show as "something i loved": many projectors, fans of twenty or more beams each, green with magenta shafts, a temple stage. The lasers get a festival look in that manner alongside the club themes. This relaxes the "dark, restrained" rule of the first brief for that look |
| Largest gifts (25 Nov 2026) | A gift of 5,000 coins or more is shown as a realistic, pre-made animated clip for its family, played inside the stage. The owner chose realistic over stylised and accepted that a clip plays the same each time. Clips are generated on fal; he approved a small spend for the first |
| Gift clips are original work (25 Nov 2026) | The owner: "These are our creatives and we are not mimicking or copying anyone." The clips are made from our own written prompts, show no real person, brand or existing character, and do not imitate TikTok's gift artwork. Keep it so: prompts must never name an artist, a film, a brand or a real person, or ask for something "in the style of" one |
| No children on screen | Owner, 26 Nov 2026: "We can't have kid in the video." Applies to the hero films and to the open world's newcomer (who is the man for that reason) |
| Hero film scripts | Generic and without gender, so one script serves anyone (owner, 26 Nov 2026) |
| Greek throughout | Owner, 26 Nov 2026: "ensure we don't deviate from the Greek theme". Dry stone, cream plaster, terracotta, azure, bronze, marble, the gold bolt; shutters, never glass. A reference picture that strays is corrected when the model is built |
| Open world: frame rate | A steady 60, capped by the page (owner, 26 Nov 2026). In OBS he runs the source at 30, because LIVE Studio and OBS run together (27 Nov 2026) |
| Open world: fidelity | Lower detail where a phone cannot show it (far buildings, shadows, drawing resolution); keep it close up (agreed 26 Nov 2026) |
| Order of work on the open world | Improve what exists before building more (owner, 26 Nov 2026). Then, 27 Nov 2026: the brainstorm on voice-overs and story comes first, "the core that can make the game to be looked at a different level"; hand camera controls (ZW-056) and measuring the world's memory are parked until after it |
| Sounds | Generated on the owner's ElevenLabs account with his word ("Let's do it", 27 Nov 2026). A sound costs about a cent; say the cost before a batch |


## Open questions

- A cost ceiling per batch on fal.
- Licence terms of each fal generator for commercial on-stream use. For the gift clips (Wan 3.0 Prime) fal's terms were read on 25 Nov 2026: the model is tagged for commercial use and nothing forbids it, but there is no plain grant of ownership, no warranty, and the model maker's own terms were not found (`STAGE-PLAN.md`, "Terms for using the generated clips"). Still open: TikTok's rules on labelling AI-generated content, and the terms for the other generators (Trellis, Meshy, Nano Banana).
- What the four teaser mysteries (colossus, sky temple, harbour, vault) become.
- That the "First 100 become Founders" promise is honoured at launch.
- Whether every citizen gets the same plot size.
- **Voice-overs and story for the game** (`BRAINSTORM-GAME.md`, section of 27 Nov 2026): who narrates (Zeya, Zeus, or both); whose story it is (the community's, told as myth, or a fictional tale); whether "the cold fire" is the thread; how live it is to begin with (buttons, or automatic); whether names are spoken or shown; what the owner already pictures.
- Open world: mirror a hand-moved camera from the Chrome page to the OBS source, or Chrome only; and how the story resumes afterwards (ZW-056, parked).
- Open world: the page's memory has never been measured (parked).
- Animals that walk and working people: the cost of rigging is not known (ZW-054, item 7).

## 30 Nov 2026: the Kings and Queens' island (ZW-089)

- **The Kings and Queens' quarter is an island in the sea.** The palaces and the statues stand on it. (The owner: "island - yes, statue and palace in the island.")
- **The statues are for the highest supporters** (the level 50s of his room; all women so far), **ranked, each made for its person**, and they must look real and richly detailed. Five to begin with, ten places in all.
- **The owner types the names himself**, in the control room.
- Open: how the statues are made and at what cost; where the island lies; whether the first in rank is in colour.
