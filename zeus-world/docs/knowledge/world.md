# The open world

A land that is travelled through, not seen whole (ZW-049). First proof, 25 to 26 Nov 2026. Page: `/world.html` on the preview. It is separate from the city page (`city.html`), which is unchanged.

## What the owner asked for

"I want it to look vast and the exploration should like like infinite. You know the gta game. The one we have it's all in a view area doesn't give the massive scale." By itself it is a story (a newcomer exploring); he can steer to a moment (the MVP's building, one person's place, an attraction); chat steers only through him. The camera is to be cinematic and the choice of moves is ours: "Drone shot, handheld, and so on. You need to improvise." The flight between places is short but itself cinematic. The stream machine is a MacBook Pro M3 Pro with 36 GB.

## Files (`assets/review/`)

| File | What it does |
| --- | --- |
| `worldgen.js` | The land as arithmetic: height of the ground anywhere, the river and its water level, the falls, forest, ground colour, farmland, the road, the named places. No drawing. The same land every time |
| `worldworker.js` | Makes one square of land in the background: ground mesh, trees, grass and flowers, rocks |
| `worldland.js` | Draws the land: squares fine near the camera and coarse far off, trees, sea, river, the falls' white water and mist |
| `worldplaces.js` | The built places: the village of Riverbend, farmsteads, the city |
| `cinecam.js` | The camera: the library of moves, the story, the places the director can go to, the flight between. Numbers only, so it is tested without a picture |
| `world.js`, `world.html` | The page: light and air, the director, controls |
| `test/world.test.mjs` | Ten checks of the land and the camera by numbers |

## The land

- **Directions.** Metres. x is east, z is south. The city's middle is the origin, as in `city.html`. The sea is to the east (the city's harbour side); the mountains are to the west.
- **Trap.** `worldgen.js` was first written with the sea to the south. The arithmetic inside still is; the two axes are swapped in the last lines ("the door"). Inside that file, read "south" as the world's east.
- **The designed heart.** The city on a level plain 4 m above the sea. A river that rises in the high country in the west, goes over a cliff (the Falls of Zeus, a drop of about 84 m), runs through forest, and meets the sea south of the city. A village (Riverbend) on the far bank; a road from it over the ford and a hill (First Sight Hill) to the city's west gate, about 1.7 km. Farmland round the city and the village.
- **Without end.** Beyond the heart the same rules go on making hills, forest and far mountain ranges wherever the camera goes. There is no edge.
- **The river never runs uphill.** Its water level is worked out once along its length: at each point the lower of the land there and the level upstream. The bed is cut below that. Tested.
- **How big.** Village to city is 1.6 km; city to the falls 3.3 km; the mountains reach over 1,000 m, 6 to 9 km out. The city itself is 112 by 128 m, as in `city.html`: it is the land that is large.

## Drawing it

- **Squares.** The ground is a tree of squares from 4,096 m down to 64 m; a square near the camera is split in four. About 300 are up at once. Each has a skirt round its edge to hide the join between fine and coarse.
- **Made in the background.** Squares are made by workers, so the picture never waits. A coarse square stays until the fine ones replacing it are ready. With `also`, `land.update` makes the land ready where the camera will be after the next cut.
- **Trees.** Two kinds made in code (a broad-leaved tree and a pine), drawn as instances per square. Full detail within 128 m squares; a lighter copy beyond; thinner and larger with distance; none beyond 512 m squares, where the forest is painted on the ground instead. They lean in the wind.
- **Grass, flowers, rocks.** Only on the finest squares, under the camera.
- **Water.** Sea: one sheet that moves with the camera in whole steps of its pattern. River: a ribbon at the water's level. Steep stretches get white water; the falls get mist.
- **Trap: depth.** The page draws depth on a logarithmic scale (needed for 0.4 m to 40 km). A hand-written shader must include the `logdepthbuf` pieces or it is silently hidden behind everything. This hid the falls' white water.
- **Trap: colours.** The colours in `worldgen.js` are written as seen on screen; the worker raises them to the power 2.2 for the renderer. Without that the land is washed out.
- **Trap: the river ribbon faced down** and was invisible until drawn double-sided.
- **Shadows** follow the ground in front of the camera (340 m across, 4,096 map), moved in whole steps so that they do not crawl.

## The camera

- **Moves** (`SHOTS` in `cinecam.js`): drone (high, coming down and forward), orbit, crane (low to high: the reveal), track (walking height along the road, hand-held), fpv (fast and low along the road, leaning into bends), skim (the same along the river), top (straight down, the land as a map), long (far off through a long lens), hand (standing, breathing), rise (up into the sky).
- **The story:** fourteen shots in four chapters (Riverbend, The Old Ford, First Sight Hill, Olympus), about two minutes, then round again. Cuts within a chapter; a short black between chapters; a place's name lower left.
- **Places for the director:** Riverbend, The Old Ford, First Sight Hill, The Falls of Zeus, Olympus, The Coast, The High Country. Each has two or three shots that go round until told otherwise.
- **The flight** between two views: 5 to 8.5 s; lifts in proportion to the distance, looks where it is going, leans into the turn, settles on the new view.
- **Rules that are tested:** never under the ground; no jumps within a shot (under 95 m/s); every flight clears the land. High shots take their height from the place they are about, not from the ground passing beneath, or they lurch.

## Using the page

- Buttons: Story, and one per place. Keys: 1 to 7 for the places, 0 or S for the story, H hides the bar.
- Address: `ui=0` (no controls, for OBS), `debug=1` (figures and frames per second), `light=dusk`, `place=falls`.
- From outside: `window.worldGo('falls')`, `window.worldStory()`.
- Stills: `PAGE=world.html node shot.mjs renders/x.png "beat=8&u=0.95" 1280 720`, or `place=falls&at=6`, or `cam=x,y,z,tx,ty,tz&fov=40`. A still takes about 10 s here.
- Figures for a view: `node renders/worldstats.mjs "beat=0&u=0.5"`.

## Load, measured 26 Nov 2026 (software rendering, 1280 × 720)

| View | Trees | Draw calls | Triangles |
| --- | --- | --- | --- |
| Village from the air | 53,000 | 2,450 | 11.2 million |
| Forest road | 47,700 | 1,990 | 9.2 million |
| The falls | 46,400 | 355 | 4.7 million |

Frame rate cannot be measured here. `debug=1` shows it on the owner's machine.

## The forest, after the owner's review (26 Nov 2026)

The owner: "The trees lies very elementary and it doesn't look like Forrest ... Every items in Zeus world should look top notch and professional and closer to real." The first proof's trees were shapes made in code. They are gone. **Rule: nothing in the open world may look more elementary than the city scene.**

- **The system now** (`worldtrees.js`): every tree is a catalogue model shown four ways by distance. The nearest 40 within 40 m are the catalogue model itself; the next 260 within 95 m the city's far-view model; the rest of the finest squares a lighter model (`models/mid/`, made with `lod.mjs` at 600 to 1,500 triangles); everything further is a picture of the tree on three crossed cards, photographed from the model when the page loads. The nearest trees are chosen afresh as the camera moves. With cards the forest is thick to the horizon at almost no cost.
- **What it showed:** the catalogue has no forest tree. Its trees are the cypress and the citizen's tree, which is a memorial oak with a red ribbon and a ring of stones. A forest of those is wrong. **New tree models are needed** (the city's route: concept picture, the owner approves the sheet, then Trellis 2, about $0.35 a model). Waiting for the owner's word.
- **Trap: a card seen from behind goes black** if drawn double-sided, because its upward lighting is turned over. Each card is two faces, both lit from above.
- **Trap:** the lighter `mid` models are rough close up (they are made by clustering); they must not be the nearest thing to the camera.
- **The forest kit (26 Nov 2026).** With the owner's approval, nine models were made the city's way (concept picture, then Trellis 2): holm oak, stone pine, olive, plane, mountain fir, laurel, ferns, broom shrub, fallen log. Concepts in `assets/concepts/forest/`, prompts in `assets/PROMPTS.md`, sizes and budgets in `assets/forest.sh`, which also makes the far (`models/far/`) and middle (`models/mid/`) versions. Sheets: `assets/sheets/forest_concepts.jpg`, `forest_review.jpg`, `world_forest_kit.jpg`.
- **Which tree where:** broad-leaved by share (holm oak 54, laurel 24, plane 16, olive 6); of the tall dark trees, the stone pine on low ground and the fir above about 150 m, mixed where they meet.
- **Corrections made in code, not in the models:** generated models can come out glossy (the stone pine was black and shiny), so every tree's surface is set dull; the fir is tinted from blue towards green and the plane tree darkened; each model stands on a mound of earth, which is set into the ground by a twentieth of the tree's height.
- **The middle version is no longer used for trees.** Seen clearly at 100 m it is blocky. Beyond the 300 nearest trees everything is a card, which looks like the real tree. `models/mid/` is used only for ferns.
- **Grass, flowers and rocks** are now the catalogue's own: the grass tuft and wild flowers as cards photographed from the city's models (tinted greener, kept off paving), and the two scanned rocks as they are. Nothing on the ground is made of plain shapes any more except the ground itself.
- **The village** is rebuilt from the city's villa parts (walls, upper floor, roof, columned porch) on levelled ground, round a paved square with a well, a columned hall, a shrine, an altar, banners, lanterns and benches; the road is paved through it. Farmsteads are stone villas with a pergola, a cart and a low wall.
- **Load with the kit:** forest road 163,600 trees, 2,600 draw calls, 10.9 million triangles; village from the air 177,800 trees, 3,665 calls, 7.8 million.
- **Still below the city's standard:** the ground is flat colour with a grain, not a real surface of grass, earth and rock; the cliff and mountains are plain; water is simple; the village is thin; there are no people.
- **Published 26 Nov 2026** at the owner's word, for him to check motion and frame rate. Only stills had been checked before publishing.

## Smoothness (26 Nov 2026)

The owner, on the published forest: "when camera moves, its jittery since its rendering and lot of jerks". Motion cannot be seen here, so these are fixes for causes found in the code, not a measured cure:

- **Depth.** The page drew depth on a logarithmic scale, which makes every hidden pixel cost as much as a visible one: ruinous in a forest of overlapping leaves and cards. It now uses a reversed depth buffer (`reversedDepthBuffer`), which gives the same range for nothing. If a browser lacks it, three.js falls back to ordinary depth and distant water may flicker.
- **Sharpness.** The picture was drawn at twice the screen's pixels on a Retina display. Now 1.25 times; `?sharp=2` restores full sharpness.
- **Squares arriving.** Each finished square was put into the picture the moment its worker returned it, several in one frame. They now queue and go in within about 3.5 ms a frame (`integrate` in `worldland.js`).
- **Shadows:** the ground no longer casts them (trees, rocks and buildings do). Redrawing them on alternate frames was tried and undone: it makes one frame heavy and the next light.
- **Programs** are compiled once the first view is ready, not when each kind of thing first appears.
- **Less in view:** 28 full trees (was 40) and 220 close ones (was 260); rocks only on the finest squares; fewer fallen logs.
- **Load after this:** forest road 9.0 million triangles and 2,470 draw calls (was 10.9 and 2,600); village from the air 6.4 million and 3,540; the road to the gate 4.0 million and 2,300. The figures include the shadow pass.
- **If it is still not smooth, next:** draw calls (about ten separate drawings per square; the trees' cards could be one), the city and village models as fewer, merged pieces, a lower setting for shadows, and `sharp=1`.

## Jitter on the fast low flights (26 Nov 2026)

After the smoothness fixes the owner said: "still jittery, mostly on the fast low flights". That pointed at the camera, not the drawing.

- **Cause.** The road and the river were rows of points joined by straight pieces (4 m apart on the road, about 35 m on the river). The fast flights follow them and lean into bends, and the lean was worked out from the direction of the piece the camera was on, so it jumped at every joint: by 4 degrees between two frames on the road and 12 to 18 over the river. Heading jumped too.
- **Fix** (`measured` in `cinecam.js`). Each line is first made into a true curve in 2 m steps. A point on it is the average of a stretch (6 m for walking shots, 16 to 20 m for the fast ones), its direction is taken across 24 m, and the bend that sets the lean across 48 m. The lean now changes by under 0.3 degrees a frame.
- **Three other shots had jumps of their own** and are fixed: the walking shot beside the ford dropped into the river's bed (it now starts clear of the water and evens out the ground); the long-lens shot in the mountains rode over the ground beneath it as it drifted (it now keeps one height); the flight up the river to the falls was forced up the cliff at the end (it stops short).
- **How to measure it:** `node renders/camjerk.mjs` prints, for every shot, the largest change between two frames in heading, lean and speed. A test (`no shot turns, leans or changes speed in steps`) holds every shot to 0.3 degrees, 0.4 degrees and 1.5 m/s.
- **Lesson.** Jitter that is worst when the camera is fastest is the camera's path before it is the frame rate. Measure the path first: it needs no picture.
- Also done: each kind of tree is drawn once out of sight while the page opens (`warm` in `worldtrees.js`), so its shape and pictures are on the graphics card before the camera reaches one; shadows are redrawn on every frame again, since alternate frames made frame times uneven; land is put in at full speed while the page is opening.

## People (phase 1 of `WORLD-PLAN.md`, 26 Nov 2026)

`worldpeople.js`. The world's people are the city's own three citizens (man, woman, elder) in the city's colours. All adults.

- **Who is where:** in Riverbend, a seller behind each stall and buyers before it, people at the well, the shrine, the altar and the workshops, and six walking to and fro across the square; at each farmstead one under the pergola and one going between house and cart; seven travellers on stretches of the road; two resting on First Sight Hill; in the town outside the west gate and inside it, walkers on the street and people at the stalls and the gate. About 75 in all.
- **The newcomer** is one more person whom the story's shots place: `who` on a shot in `cinecam.js` is `{ ahead: 7 }` (walking 7 m in front of a tracking camera, at its pace) or `{ stand: 3 }` (standing that far along the road from the shot's place, facing the way the road goes). The tracking shots now move at walking pace (9.5 m in 7 s) so that the camera can keep company.
- **The newcomer is the man by default.** The woman citizen reads as young in close-up, and the owner has ruled out children; `&hero=woman` or `&hero=elder` chooses another. She is still among the villagers, as she is in the city.
- **Cost kept down:** a person is the full body within about 55 m, the city's far-view body out to 420 m, hidden beyond; bodies further than 160 m are not animated. The far body is bound to the full body's bones (as in `life.js`).
- **Not built:** people do not avoid each other or the stalls; nobody carries or works at anything; no one reacts to the newcomer. Working people (farmers, fishers, woodcutters) need new models: phase 6.
- `&people=0` leaves them out.

## The ground's surface (phase 2, 26 Nov 2026)

The ground was flat colour with a grain. It now wears four real surfaces, scanned (Poly Haven, CC0, 1K, in `review/public/ground/`): `leafy_grass` (meadow), `forrest_ground_01` (forest floor), `brown_mud_dry` (road, river mud, sand), `rock_face_03` (rock).

- **Colour still comes from the land's design** (fields, roads, sand, snow, the forest's darker floor). A scan is divided by its own average colour, so it adds only what flat colour lacks: blades, leaves, stones, cracks and the small shadows between them. The averages are in `SURF` in `worldland.js`; measure a new scan with `convert x.jpg -resize 1x1 -format '%[fx:r] %[fx:g] %[fx:b]' info:`.
- **What is where** comes from `surfaceAt` in `worldgen.js`: three shares for each point (forest floor, bare earth, rock; the rest is grass), sent with the ground as the attribute `mixw`.
- **Each scan is laid at two sizes** and mixed, so its repeat does not show; its normal map roughens the light; all of it fades out between 180 and 700 m, where it would only shimmer.
- **On steep ground the rock is laid from the side.** Laid from above, a cliff smears into streaks.
- **Trap: the pictures must be loaded before the first draw** (`land.ready`), or the ground near the camera is black. A still showed this at once.
- Cost: about eleven picture look-ups for each pixel of ground. 4 MB of pictures.

## The remote (phase 4, 26 Nov 2026)

Since ZW-059 the usual way to steer the world in OBS is the control room, `live.html` (see `live.md`): the world's page, shown inside it, sends through the control room's connection. Inside OBS the controls are hidden without `ui=0` (ZW-058). What follows still holds for `world.html` used by itself.

The page with controls is the remote for the same page running without them as a browser source in OBS (`world.html?ui=0`).

- "Connect to OBS" (the password is from OBS: Tools, WebSocket Server Settings) uses `obsremote.js`, as the hero film does. Once connected, **Story** and the place buttons steer the world in OBS as well as in the remote's own window. The message is the event `zeusWorld` with `{ cmd: 'go', key }` or `{ cmd: 'story' }`.
- Two tabs of one browser also work without OBS (the `ui=0` tab obeys).
- Checked with `node renders/worldremotetest.mjs` against a stand-in for OBS. **Not checked in OBS itself.**

## Not yet built

- **Working people and animals** (phase 6). The citizens are in; see "People".
- **The city is a stand-in** made from catalogue models on the real ground plan, with a town outside the west gate. `city.js` is a page with no parts that can be imported; to stand the living city on this land it has to be turned into a part first.
- The director's moments: building for the MVP, one person's place (phase 9).
- Dusk has only its light; no lamps.
- Texture sharing (see `performance.md`) is not used in `worldplaces.js`.

## Verified, and not

- **Verified:** stills of nine views; the ten checks by numbers; build.
- **Not verified:** anything in motion: the camera moves, the flight, the cuts, land appearing as the camera travels, wind, water, frame rate.

## Light, sky and weather (`worldair.js`, phase 5)

One part owns the sun, the sky dome, the fog and everything that changes with the hour: `createAir({ scene, renderer, tickers, lamps, mistAt, start })`, then `air.set('night')` at any time. The table `AIR` holds each look: `day`, `dusk`, `night`, `dawn`, `storm`. On the page: the Light row, `&light=night` in the link, `window.worldLight('storm')`, and the remote (`{cmd:'air',key}`, `{cmd:'bolt'}`).

- **Two sky pictures serve five looks.** Night is the dusk sky multiplied by a dark blue (`tint`); dawn is the dusk sky turned by 2.356 radians so its glow sits over the sea in the east; the storm is the day sky tinted grey. The fog colour must be close to the tinted sky, or the far mountains come out lighter than the sky behind them.
- **Night needs blue fill, not only less light.** With the day's warm sky light simply turned down, the forest came out yellow-green. Night has its own sky and ground colours for the fill light and a lower-saturation grade on the canvas (`grade`).
- **Lamps.** `worldplaces.js` returns `lamps`: lanterns, braziers and altars by name, a lamp in front of every home and building (front taken from the model's turn), and three travellers' camps beside the road. Each gets a glow (one `Points`), a pool of light on the ground (one instanced flat square, added to the picture), and fires get three flame sprites. Only five real lights exist; each sits on one of the lamps nearest what the camera looks at and dims with distance, so moving them never pops.
- **Things the lights do not reach** (the white water, the mist at the falls) are dimmed by `dim` in `air.set`: a shader with `uFog`/`uDim` is updated, sprites have their colour scaled. Sprites made by `worldair.js` carry `userData.air` and are left alone.
- **Rain** is 7,000 streaks in a 90 m box that wraps round the camera in the vertex shader; **lightning** is a bolt drawn on a canvas for each stroke, shown on a sprite 3.5 to 7 km away, with the sky and the fill light flashing twice.
- **Trap, stills only:** the things that travel with the camera take its position in `air.follow`, so the still path calls it before the tickers; otherwise rain is drawn round the world's origin.
- Not checked here: motion of rain and flames, the flash, frame rate at night (five extra lights).

## The countryside and the animals (phases 3 and 6)

- **Models:** `assets/blender/country.py` builds twelve `country_*` models from the reference pictures in `assets/concepts/countryside/`. New materials there: thatch and hay (both from the Poly Haven `thatch_roof_angled` scan, tinted), dry stone (`stacked_stone_wall`), weathered planks, wicker, sacking. Hay needed strong contrast (2.0) and a deeper gold or it reads as a smooth yellow blob.
- **Models that go below the ground** (bridge piers 4 m, jetty piles 3 m, the boat's hull 0.42 m): `normalize.mjs` lifts every model so its lowest point is the origin, so the world sets these down again by that depth (`worldplaces.js`, the river section).
- **Placement** is in `worldplaces.js`: each farm gets a barn, haystacks and a pen of twelve fence lengths, and by kind a threshing floor, a hay cart or beehives; three huts stand in clearings; the mill, jetty, boats and bridge are found from the river's own points (`near`, `bank`: walk out from the middle of the river until the ground is above the water). The mill is turned so its wheel side faces the water.
- **Clearings:** a model in the forest needs an entry in `PLACES` in `worldgen.js` with `clear`, or trees grow through it. Those entries are in the land's inner directions (x and z swapped from the world's).
- **Animals** (`worldanimals.js`): no bones, so they stand. Each kind is two sets of instanced meshes, the full model within 55 m of the camera and the far-view model beyond, re-sorted every 12 frames. About 110 animals. Eagles are whole models that fly a circle, banked.
- **Lamps:** the barn, mill and huts have a door lamp; a roadside shrine has a flame.

## New places (phase 7)

- A place is three things: an entry in `PLACES` in `worldgen.js` (inner directions; `clear` keeps the forest off, `flat` levels the ground out to that radius, the same way the village is levelled), a block in `worldplaces.js` that sets the models down, and an entry in `PLACE` in `cinecam.js` with its shots, which also gives it a Go-to button and a remote command.
- `flat` is generic now: `FLATS()` in `worldgen.js`. The level is the land's own height at the centre, found once.
- The harbour finds its own shoreline (walk east from the centre until the ground is under 0.9 m) and hangs the quay, jetties and boats on that line. `worldpeople.js` does the same sum to stand people on the quay.
- A camera orbit needs the clearing wider than the orbit: the ruins' first orbit (34 m) sat inside the trees of a 34 m clearing. Clearing 62 m, orbit 25 m.
- Olive grove trees are whole catalogue models set down one by one (about sixty); fine for one place, not a way to plant a forest.

## What a frame costs, and how the buildings are drawn (ZW-052)

The owner measured 35 frames a second at the low end of the story and 32 to 35 at Thalassa. `assets/wstat.mjs "<query>" ...` counts the draws and triangles of one frame for any still view, then again without shadows, without buildings and with the land alone. It showed the buildings were the cost: every model set down was its own object, so the village shot made 4,635 draws.

`worldplaces.js` now only lists what is set down, and at the end turns the lists into batches: one instanced draw per material of a model, for all of that model standing in the same 128 m square. Each square has two versions, the models themselves and their far-view versions (`models/far/`, made by `assets/places_far.sh`, no textures), and shows the far one beyond 210 m. Only squares within 150 m of where the camera looks cast shadows; paving never does. `built.update(camera, focus)` does the switching every frame.

| View | Draws before | Draws after | Triangles before | After |
| --- | --- | --- | --- | --- |
| Thalassa | 1,900 | 685 | 3.8 M | 3.8 M |
| Story, in the village | 4,635 | 1,271 | 8.9 M | 5.3 M |
| Story, at the city gate | 2,797 | 919 | 4.7 M | 3.1 M |

- **Trap:** a far-view file holds many small pieces. Each must be joined into one geometry (`join` in `worldplaces.js`) or the far version costs more draws than the model it replaces: the first try had 1,496 far pieces on screen.
- The picture is capped at 60 frames a second (`?fps=`; 0 removes the cap).
- These are counts, not speeds. The frame rate itself can only be read on the owner's Mac (`?debug=1`).

## What moves (`worldlife.js`, ZW-054 item 1)

- **Cloth** is the city's trick (materials named `cloth_*` ripple in the vertex shader, in world space) with one change: the buildings are drawn in batches, so the shader must use `modelMatrix * instanceMatrix`.
- **Boats** are still one batch per square; `built.batchesOf(name)` gives a model's batches with their list of placements, and the boats' matrices are rewritten every frame with a small rise, roll and pitch. Thirteen boats.
- **The mill wheel** is its own model (`country_mill-wheel`, `mill_wheel` in `country.py`); the mill is built without it. A model's origin is the centre of its bounding box, not the house's centre, so the wheel's place relative to the mill was read from the raw file's bounds: 2.59 m to the right, 1.99 m up, 0.4 m back.
- **The mill's shelf.** The river's bank by the village is a 3.4 m step, so a mill on the bank had its wheel in the air. A place with `flat` can now carry its own level (`y`): `millshelf` in `worldgen.js` cuts a shelf 0.1 m above the water. `bank()` in `worldplaces.js` then finds the shelf's edge, and the mill is set 0.15 m under the water's level so the paddles dip.
- **Smoke** is one `Points` for every hearth (huts and camp fires); each puff's place comes from its hearth and its age in the shader. Its fog colours are set by `air.set`, which is why `world.js` calls `air.set` once more after `createLife`.
- **Gulls** are one instanced draw of a three-triangle bird; the wing tips flap in the shader.
- Not checked here: any of the motion itself.

## The remote and OBS: what the messages mean (ZW-055)

- The page with controls reaches OBS at `ws://127.0.0.1:4455` from an https page. Chrome allows that only if the site has "Local network access"; it asks once, and a refused or ignored question blocks the link silently. Safari does not allow it at all.
- Close code 1006 ("went away") from a link that never joined means it never opened: OBS not running, its WebSocket server off, another port, or the browser blocking. `obsremote.js` keeps `done` (the promise is settled) apart from `joined` (OBS accepted us) so a failed attempt is not also reported as a closed link.

## Water (ZW-054 item 2)

- **The patchwork on the water was the ripple picture, not the mesh.** The ripple normal map is built from a handful of cosine waves. With fractional numbers of waves across the picture it does not tile, so each repeat ends in a straight seam, and three layers at three scales and angles made a lattice of them. Proof: with the normal map's strength at zero the water was smooth. The waves now have whole numbers across (`W` in `ripple`, `worldland.js`). Tangents and coordinate precision were both tried first and were not the cause.
- **The river ribbon** is resampled to a point every 9 m on a curve through the river's points, three points across, with normals straight up and given tangents. Its material takes `banks = true`: an attribute `across` (0 at a bank, 1 in midstream) makes the shallows pale and half clear and puts drifting flecks of foam there.
- **The sea shore** is done in the ground's shader, since the sea is one flat sheet that knows nothing of the shore: ground within about 0.6 m above sea level is darkened as wet sand, and a band of white follows a height that rises and falls with time and place (`lap`). Bright sand hides foam drawn on it; the wet band under it is what makes it show. A steep shore makes the band very thin.

## Water, second making (ZW-076)

The owner: "Water doesn't look real and flowing." What was learned, in `worldland.js`:

- **The ripple picture needs many waves.** Six cosines make rings and cells (jelly). Fifty-two waves with whole numbers of crests across the picture (so it still tiles), amplitudes falling with their fineness, crests sharpened (`c + 0.35 c |c|`), read as water. Built once at load, 256 square.
- **Water is not a metal.** With `metalness` above zero the mirror image is tinted by the water's own colour. At 0, with low roughness (river 0.08, sea 0.09), the material's own physics gives a dark body colour looking down and the sky towards the horizon.
- **A river goes one way.** The three ripple layers all move downstream (`flow`), at 0.55, 1 and 1.7 times the speed, and each is squeezed along the stream (its uv scaled about 2.4 times less along than across) so that features are long in the direction of flow. Three layers going three ways is a pond.
- **Strength.** The river's `normalScale` is 0.3. At 0.55 it was a choppy lake. The sea's is 0.17, with half the weight on the largest layer: at 0.42 the picture's repeat showed as a grid of lines out to the horizon.
- **Flicker (ZW-077).** Mirror-smooth water with fine ripples flickers when seen from far off: each ripple's bright side is smaller than a pixel. Three things stop it: roughness 0.2, not 0.08; the fine layer coarser, weaker and slower; and, the real cure, the ripples' strength faded with distance in the shader (full within 25 m, a tenth beyond 220 m) (a `replace` on three's `mapN.xy *= normalScale;`). If water ever flickers again after a three.js update, check that line still exists in `normal_fragment_maps`.
- **Clear looking down.** In the river's shader the opacity falls to 62% where the view is straight down and rises to full along the surface.
- **Current lines:** long thin streaks of pale foam in midstream, from the same picture sampled very stretched (2.9 across, 0.16 along).
- **The fall** (`fallMat`): density is thick strands (`ropes`, slow across) plus threads pushed about by them (`veil`) plus spray (`fine`), all times a slow `pulse`; colour goes blue-grey, pale, white with density; the edges are ragged by a noise down each side. The sheet is 1.9 times the river's width where it is steepest.
- **Mist:** forty puffs; every third is "low", a quick thick boil that stays within nine metres of the foot.
- **A slip made twice in one day:** this file's lines are long and hold several statements. A `//` note added after one statement comments out every statement after it on that line. The second time it swallowed the making of the river, which `node --check` cannot see (it is a missing name at run time, "riv is not defined"). **In these files use `/* … */` for a note inside a line, and load the page once after any edit.** The first time: a `//` comment added after a statement that shared its line with the closing `});` commented the closing out. The page then would not load at all (a 500 from the review server, "invalid JS syntax" from the build). `node --check` on a copy named `.mjs` finds such things in a second.

## Trees close up (ZW-054 item 3)

Two causes made near crowns look like broken glass, and both are fixed in `worldtrees.js`:

- **Back faces.** Leaves are drawn from both sides. The renderer turns a face's normal round when it is seen from behind, so about half of every crown was lit as if from inside the tree. `sway()` now multiplies the normal by `faceDirection` a second time in the fragment shader, which undoes it. This applies to the full and the far-view trees.
- **The models' own leaf normals** face every way, because each leaf is a loose scrap of surface. `round()` turns every normal above the trunk to face outward from the middle of the crown and somewhat upward (half outward, 0.42 up, a little of its own), the same idea `lod.mjs` uses for the far-view models. The fern is rounded whole; the log is left alone.

The crowns are now evenly lit, which also makes them flatter and a little brighter than before. If more depth is wanted, raise the share of the model's own normal in `round()`.

## Heavy water: what finally made the river read as moving (ZW-080)

The owner called the river "frozen" twice after changes that did move it. What was learned:

- **Check that motion is running before redesigning it.** `renderer.properties.get(material).uniforms` read twice from the page a few seconds apart shows whether a shader's clock advances. It did. The fault was not a stopped clock.
- **A smooth water's look is nearly all mirror.** Anything painted into its colour (`diffuseColor`) hardly shows: bands, flecks and streaks added there were invisible in stills and to the owner. Foam is not a mirror; it has to be laid over the finished, lit water. In the river's shader that is a `replace` on `#include <opaque_fragment>` that mixes `outgoingLight` towards white by a value (`gFoam`) worked out earlier in the shader.
- **Do not work out the light on the foam** by dividing the lit colour by the water's colour: it came out near black and the foam, though present, could not be seen. Its brightness is the day's, the uniform `uDim`, one object shared with the fall (`dim` in `worldland.js`) and set by the weather.
- **A diagnostic picture found it in one go** after three blind tries: for one render, make the shader output its own working values as colours (`outgoingLight = vec3( gAir, gFoam, … )`). Keep a copy of the file, render, put the copy back.
- **Noise thresholds.** Four-octave value noise lies between about 0.3 and 0.64, mostly near 0.47. Thresholds written for 0 to 1 select almost nothing. `churn()` stretches it to 0..1 first.
- **Noise far down a river.** The usual `fract(sin(dot(p, …)) * 43758.5)` hash loses its fine digits when the coordinates are in the thousands, and the pattern turns to blocks. The river uses a hash without `sin`.
- **Different speeds side by side.** The middle of the stream runs faster than the banks. One picture slid at different speeds shears and smears, so it is drawn twice, each copy restarting every five seconds half a beat apart, cross-faded (`p1`, `p2`, `w1`).
- **Rocks** (`worldlife.js`): boulders made in code every forty metres or so, kept clear of the ford, mill, jetty, harbour and boats, each with a wake (a sliding foam picture shown through a V-shaped mask) and a collar.
- **The fall** is three sheets in one mesh (the attribute `lay`), each further out, with its own pattern and pace; a slow cloud of twenty-six large puffs; and a pool of four flat foam discs, one turning and three opening as rings.

## What Blossom Falls does that ours does not (ZW-084)

The owner's own scene (`assets/review/blossom/`, see `live.md`) looks more real than our falls, river, fish and birds. Its code was read to find out why. In short: **it draws each thing with a shader written for that thing, and it works motion out; we patch a general material and slide a picture.**

**Still water (`scene/water.js`).**
- The surface's height is worked out at every dot of the screen from moving noise, and the normal is taken from three such heights side by side. So the ripples really travel and change shape. Ours slides one fixed ripple picture three ways.
- The second layer of noise is pushed about by the first (the usual name is domain warping). That is what stops it looking like a pattern.
- Rings spread from each place a veil lands and from round the boulder: a sine of the distance, less a clock, fading with distance. The fall's positions are handed to the water for this. Ours has none.
- Colour: shallow to deep by distance from the falls, plus a shimmer of light on the bed in the shallows.
- The sky's reflection is mixed in by hand by the angle of view (more towards the horizon), and there are two sun glints: a broad soft one and a very sharp one that sparkles.
- Foam: a solid white core where each veil lands, and round it a wider ring broken up by drifting noise; a collar round the boulder.
- The sheet itself heaves a little (the points are moved up and down).

**Falling water (`scene/waterfalls.js`).**
- Each veil is a finely divided ribbon (22 by 34), not a strip: it rolls back over the lip, arcs outward, flares a quarter wider by the bottom, and bulges in the middle across its width like a pillow. Ours is a two-point-wide strip.
- The ribbon's points surge in and out as it falls, most in the middle of the drop.
- The streaks speed up downward (the downward number is raised to a power below 1), in three layers at three speeds, the second pushed about by the first.
- The edges are feathered by noise, so no veil has a straight side.
- Thick in the middle of its width, thin at the sides; thin water is see-through blue-green, thick water white. White at the lip and whiter still at the foot.
- A second, faster, fainter ribbon a little further out on the big veils.
- 92 mist puffs weighted to the big veils, and spray as points.

**Fish (`scene/fish.js`).** A modelled body with back fin, side fins and a forked tail that wags, coloured point by point as koi and trout. A jumper spends a third of its cycle in the air on an arc, tail going fast, then swims back under water to where it started. A ring spreads where it leaves and where it lands, and droplets fly in arcs. Others only swim, under the surface. Ours are plain shapes.

**Birds (`scene/birds.js`).** A flock on a path; each beats its wings for a while, then glides.

**The river (`scene/river.js`).** Faster in the middle than at the banks, turquoise in the middle to emerald at the banks, foam streaks along the current, white wakes behind boulders. Close to what ZW-080 does, but again in its own shader.

**What to take, in order:** the veils (ribbon shape, speeding up, feathered edges, thin-to-thick colour); the pool (worked-out waves, rings from the veils, the two sun glints, foam cores); the fish and the birds; then the river and the sea. Our water must keep three things his does not need: the log depth buffer, the fog, and the flattening of ripples with distance (ZW-077), because our camera goes from 2 m to 2 km.

## The Falls of Zeus, rebuilt (ZW-081)

A wide fall of 36 m in seven veils into a calm turquoise pool, after the owner's picture. Stills: `?shot&place=falls&at=3`.

**Where things are.** The falls have their own frame, made in `worldgen.js` (`FALLS`, given to the world by `falls()`): `u` is metres downstream of the lip, `v` metres across; `fx, fz` is the way the water goes and `nx, nz` the way across, so a point is `x + fx*u + nx*v`. Everything at the falls (land, water, plants, boulders, camera) is placed in that frame. `bowlAt(x, z)` gives `u`, `v` and `t`: below 0 in the pool, 0 at the shore, about 1 some 20 m outside it.

**The land (`worldgen.js`).**
- `levels()` finds the old steepest drop (the cliff's edge, `iOut`), takes the lip four river points upstream (`iLip`, about 100 m), and sets the points between to the pool's level (lip's level less 36). So the river's levels read: high, pool, then down the cliff as before.
- `waterLevelAlong(along, carve)`: the level steps at the lip (it does not slope across the 22 m between two river points). With `carve` the pool counts as high ground. **This matters:** the river cuts a valley 260 m wide towards its level; with the pool's true level the whole plateau round it was dished out and there was no wall.
- `height()` then shapes, in order: the shelf above the lip (the river spreads from its own width to 62 m either side over 55 m, under 0.8 m of water, with the lip left standing proud between the veils); the pool's floor; the wall (36 m in about 3 m at the lip, in about 17 m at the sides); and a rim of rock where the land outside is lower than the pool (the cliff's edge), with a gap for the river.
- The pool is on a shelf at the cliff top and not at the cliff's foot because the cliff is 150 m high: a 36 m fall at the bottom would have meant cutting a ravine 110 m deep back through the plateau, through the High Sanctuary. The Sanctuary is 80 m upstream of the lip and 48 m to the side, untouched.
- `wet()` (pool and shelf): no forest, no lone trees (`worldworker.js` asks `wetAt`). The pool's bed is coloured pale stone, which also keeps grass off it (grass grows only on green ground). The wall is tinted moss green in patches and given less of the rock surface.

**The water (`worldland.js`, after the river).**
- The river's ribbon is left out from 50 m above the lip to the pool's outlet; the old white sheet is switched off there.
- The shelf and the pool are flat sheets using `water()` in its calm (sea) form. The pool's colour is given point by point (`vertexColors`, four numbers a point so that the shore is clearer than the middle): no picture needed.
- The veils (redone in ZW-082 part 2, after Blossom Falls): a ribbon of 12 by 26 to each, with its own material. Its streak pattern is the owner's, with the sizes multiplied for a fall four times as high, the streaks' width tied to the veil's width (attribute `q.w`), and our depth, haze and day's brightness added. The first version was one strip each using a copy of the white-water material; that material still carries a `VEIL` branch, now unused. **A copy of a `ShaderMaterial` copies its numbers:** the clock (`uT`) and the day's brightness (`uDim`) have to be pointed back at the shared ones, or the copy stands still.
- **The white water's pattern travels towards larger values of its second texture number.** So that number must grow downstream and downhill. On the cliff and the rapids it grew upstream from ZW-076 until this was found: the water ran uphill, and nobody could see it in stills.
- `THREE.MathUtils.smoothstep(x, min, max)` gives nonsense if `min` is larger than `max` (unlike this project's own `smooth(a, b, v)`, which may be given either way round). The pool first came out white for that reason.
- Boulders are made here (lumpy balls, grey, darker at the waterline) because the catalogue's rock models are brown.

**The planting (`worldplaces.js`).** A catalogue bush is a small tree on a disc of earth, about a metre across. On the wall they are used three to five times that size and set into the ground by a third to a half of their size, so only the green shows. From across the pool, oleander (red flowers on green) and broom (yellow) blur to brown, so the wall is nearly all myrtle and fern; oleander is kept for the shore.

**Not there:** the blossom tree and water lilies of the owner's picture (no models).

## A river seen to flow, and its fish (ZW-079)

**The river's levels slope between its points; the water does not always (ZW-085).** Anything set on the river at a height taken between two points' levels is wrong where the level drops: at the lip of the falls it lands in mid air. The fish's `at` in `worldlife.js` uses the pool's level at the lip and moves off any other steep stretch. Anything new put on the river must do the same.

- **Ripples do not show flow.** They only change how light glances off the water, and far water has them flattened (ZW-077). Flow is shown by what the water carries: in the river's shader (`worldland.js`), bands of lighter and darker water (the ripple picture sampled 0.55 across by 0.045 along, sliding at 0.55 of the current), flecks of foam (two samples, sliding at 1.5 and 1.15), and the current's lines. All are in the water's colour, so they are seen from the air too. Too many flecks and the river is rapids: the threshold is 0.69 to 0.725.
- **Fish** are in `worldlife.js`, and need the camera (`createLife({ …, camera })`): they live on the stretch of river nearest it and are hidden beyond 420 m. A fish is a shape made in code (a stretched ball, a flattened cone for the tail, a small fin), nose along +x. The shoal is one instanced mesh of thirty-six, noses upstream. The three jumpers follow an arc for about a second, pitched along it, with a ring where they leave and where they land.
- A place on the river is `at(s, across)`: `s` counts the river's own points (about 60 m apart), `across` is -1 to 1 between the banks. Downstream is whichever end of the list is lower.

## The mill's water (ZW-078, `millWater` in `worldlife.js`)

- **The frame.** Everything hangs from the wheel's own group (`hang`): the origin is the axle, y is up, the trough lies along -z and ends at z = -1.0 with its water 2.2 m above the axle, the river's surface is 1.84 m below the axle, the wheel's radius is 1.9 m. The wheel turns at 0.55 radians a second so that the side under the trough goes down.
- **A flat sheet of water vanishes seen edge-on.** The pour is four bands (front, back, two sides); the water on the wheel is a skin plus a band along each edge; the curtains to the river are three planes one way and three the other.
- **Built-in materials only** (`MeshBasicMaterial`, `PointsMaterial`), because the world uses a logarithmic depth buffer and fog, which a hand-written shader has to be taught and these already know. The running of the water is one small picture of streaks, cloned, slid along by `offset.y`.
- **The drops** are four hundred and twenty points moved in JavaScript each frame: born on the rim with the rim's own speed, pulled down by gravity, gone at the river.
- **To see it,** take a large close still from the side and from the trough's end; at the size of the ordinary place stills it cannot be judged.

## The story's shots off the road (ZW-054 item 4)

A story line whose anchor is not on the road uses `at(x, z)` in `cinecam.js` (a point with a fixed direction). Such shots have no `who`, so the newcomer is hidden for them. Chapters that begin far from the last one start with `fade: true`; the land there is made ready during the last five seconds of the shot before (`upcoming()` in `world.js`). The story is now 19 shots.

## The night and storm skies (ZW-054 item 5)

`public/sky/night.jpg` and `.hdr` are Poly Haven's `qwantani_night_puresky`; `storm.*` is `kloofendal_overcast_puresky`. Both CC0, fetched from `https://api.polyhaven.com/files/<name>`: the 1k `.hdr` for the light, and the `tonemapped` picture cut down to 4096 by 2048 for the dome. Each is multiplied by a tint in `AIR` (the night picture is bright and grey as supplied, with a glow of town lights on its horizon that the fog and the mountains cover). The stars drawn as points and the moon are kept on top of the night picture.

## Sound (`worldsound.js`, ZW-054 item 6)

- **What it is:** thirteen loops and a thunderclap in `public/sound/*.webm`. All loops play all the time from the moment sound starts; only their loudness changes. Five times a second `update(camera)` works out a wanted loudness for each from where the camera is (ground height, forest density, distance to the river, the falls, the mill, the towns, the flocks, the fires), how high it is (ground sounds fade between 30 and 260 m up, wind takes over), the light (night swaps birds for crickets) and the weather (the storm brings rain and hushes the rest), and eases towards it over about a second.
- **Where the sounds came from:** ElevenLabs Sound Effects v2 through the connector, on the owner's account: a node per sound with `duration_seconds` and `loop: true` (`creative_add_flow_node`, then `creative_run_flow_nodes` with `generations_count: 1`). Without a length the tool picks its own, 1 to 6 seconds, which is useless for ambience. The estimate it gave for the batch was about four times the real charge. Prompts are in `assets/PROMPTS.md`.
- **Files:** `assets/sound.sh` turns the mp3s in `raw/sound/` into Opus at one loudness (-20 LUFS), so the mix is set from one level. mp3 is not used on the page because its padding leaves a gap at the join of a loop; the Opus files run 8 ms over a whole number of seconds, so the loop's end is set to the whole second.
- **Starting:** a browser will not let a page make sound before a click, so the page with controls has a Sound button. With `?ui=0` (a browser source in OBS) it starts by itself. In OBS the source must have **Control audio via OBS** ticked or nothing is heard there. `?sound=0` never, `?sound=1` at once, `?vol=0.5`. Remote: `{cmd:'sound', on}`.
- **Thunder:** `worldair.js` tells `onStrike` how far off each stroke is; the clap is later and softer with distance.
- **Check:** `node renders/soundtest.mjs` prints which sounds are up at nine places and hours. It cannot tell whether they sound good.

## The Sound button: what is wanted, remembered (ZW-090)

`wantSound` in `world.js` is the one truth: the button shows it, `localStorage` (`world-sound`) keeps it, and `{ cmd: 'sound', on }` carries it to the picture, which keeps its own copy (OBS has its own browser storage). The picture sounds unasked only if it has never been told. A page with controls begins at off. The control room tells the picture on three occasions: when the button is pressed, when the scene is put on the stream (`zeusShown`), and when the page becomes linked to OBS (looked for every 1.5 s). The fault before was that the button showed `sound.on`, the state of THIS page's sound, while the picture's sound had been started by its own loading.

## Volume (ZW-065)

`sound.setVolume(0..1)` in `worldsound.js` eases the master level (every layer and the thunder pass through it). The page's slider calls it, keeps the value in `localStorage` (`world-vol`) and sends `{ cmd: 'volume', v }` on the remote; the page in OBS keeps it too, so it survives a restart. `?vol=0.5` in the address wins over the remembered value. In OBS the source needs "Control audio via OBS" ticked for the sound to reach the mixer; OBS's own fader then works on top of this one.

## Zeya's tour (ZW-072; replaces the nine-line telling of ZW-066)

- **What it is.** "Tell the story" starts a tour: the camera goes to each place in `TOUR` (`zeyatour.js`) in order, she says that place's lines, then on the flight to the next place she says the place's `join` passage (how people take part). After the last place it starts again. It runs until "Stop Zeya", the Story button, or a Go-to button.
- **The script is `assets/review/zeyatour.js`.** Edit the words there. A place's `key` is its key in `cinecam.js` (`PLACE`); to add a place to the tour, add an entry (the place must exist in `PLACE`).
- **Recording:** `node zeyarecord.mjs` in `assets/` records every line that has no file yet into `review/public/zeya/tour/` (`<key>-01.mp3` …, `<key>-join.mp3`) and rewrites `review/zeyatimes.js` (each file's length). **Paid:** about half an ElevenLabs credit a character; it prints the cost. To retake a line, delete its file and run it again; `node zeyarecord.mjs village` does one place. Voice "Zeya - option a", id `s7ugItAmclb7mUrC0kmu`, model `eleven_v3`, stability 0.5. In a cloud session the request is signed by the session's connection to ElevenLabs.
- **The player is `worldvoice.js`.** One `Audio` element plays the lines one after another with 0.9 s between. The rule that keeps words on the picture: **the picture waits for her.** A place's lines start only when the flight has arrived and the passage said in flight is over; the camera leaves only when the place's last line has ended. Her lines are never timed against the clock.
- **If a file will not play** (missing, or a browser refusing sound) the line is waited out for its length from `zeyatimes.js`, so the tour and the camera keep going. That is also how a silent copy stays in step.
- **The camera at a place** is `cine.place(key, clock)`: the place's two or three shots, round and round, for as long as she talks (one to two and a half minutes). `tourGo` in `world.js` is `go` without stopping her, with a call back on arrival.
- **Sound.** The world's sound is held at 35% for the whole telling (`sound.duck`), not lifted between lines, which pumped. Her loudness follows the Volume slider.
- **Remote:** `{ cmd: 'tell' }` starts it in OBS, `{ cmd: 'hush' }` stops it and returns the picture to the journey. The control room and OBS each run the tour by themselves from the same click; nothing keeps them in step afterwards, so the control room's picture can drift a little from OBS's.
- **`?tell=1`** in the address starts her by herself after that many minutes, for a source nobody is steering.
- **What it promises** viewers is in the `join` passages: the five who speak most and the five who tap most are known; those who stand behind the world earn a plot, build and grow; what is earned stays. The world does not do these by itself yet (ZW-071).
- **History.** ZW-066: nine lines over the 19-shot journey, started by the story's clock; the owner found words and pictures apart and too much silence. A statement put inside `step()`'s three-way choice blacked the world out (ZW-067): never add anything between the arms of that `if / else if / else`.

### One sound desk: the co-host app plays every voice (ZW-087)

ZW-086 had the tour ask the co-host app for leave before each line and then play the line itself. In the owner's test both voices played at once: a late or lost answer and the page played anyway. So the rule changed: **the app plays every voice. With its address set, this page plays no recording, ever**, not when the app is slow and not when it cannot be reached. The world decides what is told and when the picture is ready; the app decides when it is said, plays it, and reports. The brief is in `BACKLOG.md` under ZW-087.

**The parts.**
- `studiobus.js`: the bus, and the debug panel. It knows nothing about the tour.
- `worldvoice.js`: the tour. Made with a bus, the app says the lines; made without one, the page's own player does (the same code as before ZW-086). Decided once, when it is made.
- The bus belongs to the outermost page: `live.js` makes it (role `stream` for the picture, `control` for the control room) and the scene inside finds it as `parent.zeusBus` (`sharedBus()` in `source.js`); `world.js` makes its own only when opened by itself. So it lasts while scenes come and go. `live.js` drops the leaving scene's listeners (`bus.off('voice')`) before it changes the frame: a listener left behind belongs to a page that no longer exists.
- The setting: `studioAddress()` in `source.js`. `?studio=<address>` or `?studio=off`, remembered by the browser for every page of the site. `localhost` is turned into `127.0.0.1`.

**What keeps it from going wrong.**
- **A line in hand has a state:** unsent, waiting, playing, breath. It is sent only by `pump()`, and only when the bus is connected and this copy drives; `pump()` is called when a line is wanted and on every snapshot.
- **A report is acted on only if its line is the one in hand and its play fits.** After a cut, plays up to the one that was cut are refused (`minPlay`), so a late "finished" for the cut play is not an end. After an end is taken, the line is in its breath and takes no more reports.
- **The snapshot is the truth.** The driver compares it with the line in hand: the same line, take its state; the line gone and the request known to have arrived (`sent`, set when the POST succeeded), it ended while the bus was away, move on; the line gone and the host has pressed Stop, end the telling. A copy just made the driver takes over the line the other copy asked for and does not ask again.
- **A copy that follows sends nothing.** It runs the same tour and takes each new line's number from the report that mentions it. If a report names the recording (`clip`) and it is not the one this copy is at, the copy goes to it. Opened in mid telling, it joins at the place the snapshot names.
- **No time limits anywhere on the bus side.** The only timers are the breath between lines and the bus's own retries.
- **Every message sent carries `client`**, the id the stream was opened with (ZW-088); `send()` adds it, so no message can lack it. The app's own reference client is its test page `http://127.0.0.1:4311/output/world.html` (`WORLD_TEMPLATE` in `packages/host/src/page.ts` of the creator-studio repository): the app's stand-in, not our `world.html`.
- **`seq` drops repeats and anything older than the snapshot**; the same event may arrive twice (the stream's plain messages and its named events are both listened to).
- **The tests clean up after themselves** (`afterEach` closes every bus): a bus retries for ever, so one left open keeps the run from ending.

**What the brief left open, and what was done.** These went back to the Creator Studio session.
- **How a following copy knows which line a report is about.** `accepted`, `started` and `ended` carry a line number the follower has never seen. It works because both copies run the same tour; it would be exact if those reports also carried `clip` and `place` (the follower already uses them when present).
- **Starting the tour from the control window.** "Tell the story" there reaches the picture in OBS through OBS's own remote control (the world's `zeusWorld` message), not the bus. If the control window does not drive and OBS's remote is not connected, the tour cannot be started from it. A bus message for "start" and "stop" would close that gap.
- **`stop { on: true }` and `accepted { waiting: 'host-stop' }` pull two ways.** Here `stop on` ends a telling that is under way; a telling begun while Stop is still on sits waiting and says so.
- **The join passage** is sent as a line with `last: false` and an extra `join: true`. It plays while the camera flies to the next place; the next place's first line is not asked for until both the flight and the passage are over.
- **Named or plain stream events:** both are listened for.
- **`duck { what: 'music' }`** does nothing: the world has no music. The tour also keeps the world's sound low for the whole of a telling by itself, so nothing depends on the app sending `duck` for the tour's own lines.
- **`scene`** is sent by the picture (`live.js`) when the scene on the stream changes, and after every snapshot. The control room does not send it: its tab is not the stream.
- **The recordings' address** is the page's own origin, so the picture in OBS must be the hosted preview (or whatever the app can reach).

## The Royal Isle (ZW-089)

The Kings and Queens' island: `ISLE` in `worldgen.js` (the land), `royalisle.js` (what stands on it), `royalstatue.js` (a statue with its base and plate), `royals.js` (the names), the place `island` in `cinecam.js`.

- **The land** is one function, `isleHeight`, and the ground is the higher of it and what was there (sea bed), so nothing else had to change. It is 620 m east of the city's middle; the sea there is 25 m deep and the coast about 300 m off.
- **Three things grew on it that should not**, each from a rule meant for the mainland: grass through the paving (grass grows on green ground: the ground under the court is coloured bare stone); a lone tree in the court (`wet()` now covers the court as well as the falls' pool); ploughed strips (the island is inside the city's farming distance: switched off within 320 m of it). Anything else placed in the sea near the city will meet the same three.
- **The court has its own directions**: a group turned so that its +z faces the city. Everything on it is placed in those, as on the study page.
- It loads its models with its own loader, not through `worldplaces.js`: the statues are single objects whose plates change, not batches. The five statues are about 28 MB of models in all, loaded when the world starts.
- The two villas and the round shrine are stand-ins for palaces not yet designed.
- **The statues' close shots (ZW-091)** are made in `cinecam.js` from `royalcourt.js` (`COURT`: where each stands, how tall, how wide; no three.js, so the camera can still be checked without a picture). Two orbits a statue: a turn of 1.4 radians round her front at 1.8 to 1.5 times her height, aimed a little below her middle so that the nameplate stays in the picture (at 1.5 to 1.2 it was cut off; ZW-092), then a nearly still one on the plate at about 1.6 times the base's width. A shot of a place may carry `statue: i`; `place()` passes it on in the pose, and `apply()` in `world.js` captions such a shot with her name and title (her title alone if no name is typed). The times within the place: 29 s of approach and court, then 18 s a statue. To see one in a still: `?shot&place=island&at=44`. A still shows the plates blank unless names are in the browser's storage (`zeus-royals`).

## The island's statues: the names (ZW-089)

`royals.js` keeps ten names, rank 1 first, in the browser (`zeus-royals`). The open world's panel has "Statue names" to type them; a change is kept and sent to OBS as `{ cmd: 'royals', list }` on the world's own remote, and again whenever the scene is put on the stream (the picture in OBS has its own browser storage, so it must be told). Typing in a name field does not steer the world: the field stops its key presses from reaching the page (the number keys go to places).

The statues and the island are not in the world yet. `statues.html` is a study page made from catalogue models (`?set=styles|walk|ring`, `&make=marble|bronze|gold`, `&light=dusk`); it shows the typed names on its plaques. What it taught: gold letters on a pale plaque cannot be read from a distance, a bronze plaque with pale raised letters can; metal needs an environment to mirror or it is nearly black; the citizen figure enlarged is not good enough as a statue (the owner wants real carved detail).

**The court's statues (`royalstatue.js`).** `STATUES` lists them in the order of the names setting; `royalStatue(loader, def, name)` gives a whole statue (base, figure, plate) and `setName` changes the plate at once. The base measures the figure's foot and sizes itself. No ranking is shown anywhere (the owner's wish): the plate has a title from the statue's colour, the name, and a line beneath. Pale stone on a pale court could not be seen, so the base is drawn as courses of cut blocks. The names setting labels its places with the statues' titles; places six to ten have no statue yet.

**A legend's statue (ZW-094)** comes from a picture of the person and has its own base, so it does not use `royalBase`. `LEGENDS` in `royalstatue.js` lists them; `legendStatue` loads the model and lays a band of real lettering over the service's blurred plate. The band is part of a cylinder; its radius, half angle and heights were found from stills (`statues.html?set=legend&cam=plate`). **Too small a radius and the model's own raised plate stands through the band** (2.44 was too small for a base 5.2 m across; 2.63 is right). In `COURT.spots` the legends come after the five statues; `plateY` gives each plate's height for its close shot. `statues.html?set=model&m=<name>&ang=<degrees>` shows any model from any side.

**More legends (ZW-095, ZW-096).** Five now: Andie, Bonnie, Sensational, Peace Of Mind, Edith, in an arc along the front of the court, 10.5 m apart (each is about 5.5 m wide, and the camera's turn stays clear of the neighbours). What was learned making them:
- **A statue in Andie's style from an ordinary picture of a person:** `image-to-image` with TWO pictures, the person's first and Andie's cut-out second, and words that say "a statue of the woman in the FIRST image, in exactly the style, materials, finish and composition of the statue in the SECOND image". Full words in `assets/PROMPTS.md`.
- **Say that her skin and hair are lifelike.** Without it three of four came out with gold metal skin and hair. "Her skin and hair are NOT gold and NOT metal. Only the throne, the lion, the jewellery and the trim are gold" put it right.
- **Spell out the likeness when the picture is only a face.** The service slims and smooths: Wanda lost her round face and big curls twice. Naming what must be kept AND what must not happen ("NOT slim, NOT narrow... NOT straight, NOT sleek") brought her back.
- **Show the owner every picture and wait for a yes on each one before its model.** "All good other than Edith" turned out not to mean Wanda's was good: her model was started and 35 credits were lost.
- **The lettering band measures the base for itself.** A legend's `plate` now gives only the half angle and the heights; with no `r`, `legendStatue` finds the furthest point of the model inside that patch and stands the band 3 cm clear of it. No more trial and error per statue. Andie's keeps her found radius.
- **A plate with no line of words** sets the name and title lower; a long name is set smaller until it fits (`PEACE OF MIND`, `SENSATIONAL`).
- `statues.html?set=legend&who=<key>` shows any legend with her lettering; add `&cam=plate` for the plate.

**The camera by hand (ZW-102).** `hand` in `world.js`: `{ p, t, fov }`, set by Stop camera from the pose on screen. While it is set, `step` draws that pose and nothing else advances (the journey, a place's shots and the tour resume from the same moment). `moveCam('zoom' | 'turn' | 'slide', a, b)` changes it and keeps the camera a metre above the ground. It goes to the picture in OBS as `{ cmd: 'cam', v: '<JSON text>' }` (text, because OBS empties lists of numbers), at most twelve times a second, and `cam` or `camfree` is sent again with the standing settings every twenty seconds. Not tried by hand here: clicks and drags time out under software rendering.

**A 3D legend's look (ZW-099; no legend is a 3D model now, kept for any that is): `LOOK` in `royalstatue.js`.** The 3D maker's paint has the light taken out of it, and this world's sun plus sky fill then lights it evenly: pale face, no nose. What put it right, all inside each legend's own material (`onBeforeCompile`, after `normal_fragment_maps`, on `diffuseColor`): a key light fixed to HER (direction `KEY`, turned into the camera's space before each draw) that darkens the side turned away by `shade` 0.5; `gamma` 1.3 on the colour for contrast; `sat` 1.15; `envMapIntensity` 0.4 so the sky fills less. Because it is in the material it holds at dusk and at night and needs no extra lamp. Tune and compare with `statues.html?set=legend&who=<key>&cam=face&shade=..&gamma=..&sat=..&env=..` (`shade=0&gamma=1&sat=1&env=1` is the model as it came). It shapes a nose by shadow; it cannot change a nose's shape.

**Why a legend's model does not look like her picture (ZW-097).** The service keeps the shape and repaints the surface: faces come back plainer, skin paler, dark hair near black. Proof: `statues.html?set=model&m=<name>&cam=face&unlit=1` draws the model's own paint with none of our light, and the loss is already there. Giving her 60% of her colour as her own light (emissive) was tried and only warmed the skin a little; what worked for the look is `LOOK`, above. Throwing the picture onto the model from the front was tried and dropped: a box-to-box fit does not line the two up (features land on the wrong surfaces and tear at every change of depth). Do not judge a likeness from the whole-statue still: always render `&cam=face` and set it beside the picture before showing the owner.
A better picture (matte, flat light, hands off the face) with front and back views and the picture-copying painter (`multi-image-to-3d`, `texture_model: meshy-n1`) was tried on Wanda for 47 credits: colours closer, face worse (eyes as smudges), because the face is about 80 dots of a 1024-dot picture and the service gives no larger picture. A full throne statue cannot carry a likeness this way.

**The legends are the owner's own 3D models (5 Dec 2026).** He built each at the 3D service himself, from his own pictures, and that settled the likeness where this session's models had not. **Bringing in a model too big for the chat:** he shares a folder (Claude desktop app, Settings, Claude Code, Remote Control: the folder pinned, and both "start sessions here" and "let cloud sessions run commands here" on, or nothing is listed); the work is done ON his Mac inside that folder (unzip one at a time, `FBX2glTF --binary`, then `normalize.mjs --fit 0,6.0,0 --tris 250000 --tex 2048`), and the small result travels by git: committed in a clone on his Mac, pushed to the working branch, pulled here. The service's API lists his app-made models but their download links are dead after about three days. All six are plain `model` entries in `LEGENDS` with no `plate` (no lettering band: their own plates are readable, though the smallest line can be smeared); `COURT.flat` is empty; each has a tour in the round (ZW-103, in `cinecam.js`): in (7 s), a full circle 9 m out (16 s; the orbit shot takes `sweep: Math.PI * 2`), her face (7 s), her nameplate (6 s). The backs were invented by the 3D maker from front pictures; Andie's was looked at from directly behind and is a plausible throne back. Look at each back before trusting a full circle on a new model.

**Pictures standing in the world (legendcard.js): used 1 to 5 Dec 2026, now unused but kept.** The owner's decision of 1 Dec after many rounds of this session's models: "lets only have images".
- **The cut-out floods in from the picture's edges** through points that are neutral grey and near the background's brightness (darker neutral grey too, which takes the studio floor's shadow). A plain "is it the background's colour" test ate holes in pale marble in shade.
- **Relief:** a 160 by 160 grid over the statue's box, each point pushed forward by how deep inside the cut-out it is (the mask smoothed 60 times), 0.38 m at most. A square root and 0.6 m made the edges rise so steeply that from the side the far half of her head hid behind the near half: the owner saw it as her head cut off. **The base is kept flat** (the lowest 24% of the height): bulged like the figure it looked bent from the side.
- **The picture is drawn exactly as it is:** unlit (`MeshBasicMaterial`) and `toneMapped: false`. Even 20% of the scene's light plus the film curve made it pale and flat; the owner: "yours looks washed out". The price: it does not darken at dusk or night. If that jars, dim it by the hour in code; do not light it.
- **The owner's own pictures (a wall lighter in the middle, a glow on the gold):** background is what is colourless (the wall's own tint allowed for), within about 75 of the wall's brightness, AND smooth from dot to dot. Then a second flood goes on from the background through anything smooth, whatever its colour, for at most 34 dots of a 1084-dot picture: it eats the glow's halo and stops at the statue's sharp edge. Without it every statue wore a pale halo.
- **Shots for a picture (`COURT.flat`):** in on the whole statue (8 s), close on the top, her face (`COURT.faceY`, 7 s), close on the bottom, her nameplate (`COURT.plateY`, 7 s). A few degrees of drift, never round her. The owner: "zoom and top and bottom close to the statute".
- **Only the legends stand on the isle (ZW-101).** `COURT.spots` is the six of them in `LEGENDS`' order, in an arc, each turned to face the middle of the court's front; `pose.statue` is an index into `LEGENDS`. `royalStatue` and `STATUES` remain for the study page only; `royals.js` and its orders still exist but nothing shows the names.
- **The foot of the base is cut straight** at the lowest row still nearly as wide as the base: its shaded underside is neutral grey like the floor and the flood left it ragged.
- **No back.** `COURT.flat` lists such statues; their turn shot comes in and drifts 15 degrees either side of the front (`cinecam.js`). The court's wide shot only ever sees them from the front half.
- No lettering band: the picture's own text is sharp. `plateY` is where the picture's plate is.
- The picture lives in `assets/models/royal_<key>_pic.png` (1024 dots; a larger picture would be sharper up close). Study: `statues.html?set=card&who=wanda&ang=20`, `&cam=face`.

**The statues are made to order** (the owner's standard is finely carved work; the catalogue has nothing like it). The way that worked first time, for 41 credits a statue: a concept picture at the 3D service, then the model from that picture; settings and the words used are in `assets/PROMPTS.md`. What mattered in the words: "the whole object in frame", "straight front view", a plain grey background, and naming the materials. Ask for the picture first and look at it before spending the 35 credits on the model. The raw model is 38 MB; `normalize.mjs` brings it to under 5 MB. `--fit 2.4` alone means 2.4 m WIDE, which made the bust 3.9 m tall: give all three sizes if the height matters.

**Clicking this page in a test here does not work**: under software rendering a frame takes seconds and a click or key press times out. Set the fields and send their `change` event from the page instead.
