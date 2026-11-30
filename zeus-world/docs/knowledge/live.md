# Zeus Live: one page for every scene

Made 26 Nov 2026 (ZW-058, ZW-059). The owner streams through OBS and had one address per scene (`world.html`, `laser.html`, `city.html`, `hero.html`, …), each with its own controls and, for two of them, its own connection to OBS.

## Controls never show inside OBS (ZW-058)

- OBS gives every page it shows as a browser source an object, `window.obsstudio`. `source.js` reads it: inside OBS, a page behaves as if its address said `ui=0`, whatever the address says. `pageQuery()` returns the address's settings with that applied, and every page takes its settings from it (`city.html` does the same check inline).
- `?ui=1` brings the controls back inside OBS, for OBS's "Interact" window.
- Other streaming software gives no such sign. In TikTok LIVE Studio the address still needs `ui=0`.
- `stage.html` had no controls-off option before; it has now, and as a source it starts moving by itself, as the lasers do. `city.html` also hides its frame-rate figure.

## The one page: `live.html`

The scenes are still the pages they were. `live.html` holds one of them at a time in a frame. Where it runs decides what it is.

- **In OBS: the picture.** Nothing but the scene, filling the source. Add it once, as a browser source of 1920 by 1080, and never change the address again. It starts on the scene it showed last (the world the first time).
- **In a browser: the control room.** A bar at the top: a tab for each scene (Open world, City, Lasers, Liquid sky, Blossom Falls, Music stage, Hero film, Andie's Place), the one connection to OBS, **Show this in OBS**, and **Copy the address for OBS**. Under the bar, the scene of the tab with its own controls, as on its own page.
- Looking at a tab changes nothing on the stream. **Show this in OBS** does; the tab then carries a red "IN OBS" mark.
- "Settings in OBS" takes what would be written in that scene's address (`input=rode`, `bpm=128`, `light=dusk`), kept per scene, sent with Show.

### How the messages travel

- The control room is connected to OBS's own remote control (`obsremote.js`, as before) and sends events that OBS hands to its browser sources:
  - `zeusLive` `{ cmd: 'show', scene, opts }`: change scene. The picture goes dark for a third of a second, loads the scene, and comes back. The scene before is thrown away, with its memory.
  - `zeusWorld`, `zeusHero`, `zeusLiquid`, `zeusBlossom`, `zeusCity`: the scenes' own orders. OBS delivers them to `live.html`, which passes them into the frame.
- A scene shown inside the control room does not connect to OBS itself: it finds `parent.zeusLive` (see `host` in `source.js`) and sends through that. Its own password box is hidden. So one password, one connection.
- An order for a scene that is not on screen is dropped, with one exception: a hero film told to play is put on screen first, and the order is kept until the film's page says it listens (`sceneReady`, a message to the page around it).
- A scene that is in OBS by its own address (an old `hero.html` or `world.html` source left beside `live.html`) ignores numbered messages: they are meant for the scene inside `live.html`, and OBS hands every event to every source. Without this a film played twice, with two sounds (ZW-061). The old pages' own remotes send no number, so they still work.
- Every message from the control room carries a number (`_n`); a scene obeys a number once (`onceOnly`), in case OBS ever hands an event to the frame as well as to the page.
- Without OBS, two tabs of one browser work: `live.html?ui=0` in one, `live.html` in the other (a BroadcastChannel carries Show; the scenes' own channels carry their orders).
- From outside, later (TikFinity): `window.zeusShow('hero')` on the picture.

### What may be sent through OBS: no lists of texts or numbers (ZW-092)

An order sent with `emit` goes through OBS's remote control, which turns it into OBS's own kind of data and back. In that data **a list may hold only objects. A list of texts or of numbers arrives EMPTY**, and nothing reports it. The statues' names were sent as `list: ['Soraya', 'Aria']`, arrived as `list: []`, and three rounds with the owner went by before his screenshot showed the picture was current and the name simply had not come.

- Send text, numbers, yes/no, and objects of those. For a list, send one piece of text (`JSON.stringify`) and unpack it on arrival, as `royalsOrder()` in `world.js` does; or a list of objects.
- The same order also travels by `BroadcastChannel` to another tab, which damages nothing: a fault of this kind shows only through OBS.
- The stand-ins for OBS in `livetest.mjs` and `namestest.mjs` empty such lists as OBS does (`asObs`). A new stand-in must too.
- The bus to the co-host app (`studiobus.js`) is not OBS: it is plain HTTP and carries lists as they are.

### The picture in OBS is an old copy until it is loaded again (ZW-092)

OBS loads `live.html` once and shows that copy until the source is refreshed or OBS restarts. After a publishing, the control room (a browser tab the owner reloads) is new and the picture is old. An old picture ignores orders it does not know, silently: a new place cannot be gone to, a new setting is not applied. **When something works in the browser and not in OBS, suspect this first.** It cost three rounds with the owner over the statues' names.

- The cure built in: the control room sends `zeusLive { cmd: 'build', id }` on connecting and every 30 s; a picture whose own build differs reloads itself, once for each build it hears of (`renew` in `live.js`; the guard is in `sessionStorage`, so it cannot loop). The build is the commit, put in by `vite.config.js` (`__BUILD__`); `dev` on the local server, where nothing reloads.
- A picture from before this cannot renew itself. By hand: the browser source's properties in OBS, "Refresh cache of current page".
- `node namestest.mjs` in `assets` (after `npm run build`) types names in a control room and reads them in a stand-in OBS picture. It takes several minutes here.

### Settings the picture must be told again (ZW-090, ZW-092)

The picture in OBS has its own browser storage, and nothing comes back from OBS, so it knows only what it has been sent since it loaded, plus what it kept from before. An order (go to a place, lightning) is sent once. A **standing setting** (the statues' names, sound on or off, the volume) must reach a picture whenever it arrives: the open world sends those on linking to OBS, when the scene is put on the stream, when changed, and again every twenty seconds while linked. Any new standing setting belongs in that list (`settings()` in `world.js`), or it will show in the browser and not in OBS.

### Which scenes speak (asked by the Creator Studio session, ZW-086)

- **Open world:** Zeya's tour. With the co-host app's address set, the app plays its recordings and the page plays none (ZW-087, `knowledge/world.md`).
- **Hero film:** a narrated film with its own sound, and a spoken name line. **Not covered:** it would talk over Zeya. The app is told when it is on the stream (`scene` with `speaks: true`).
- **Open world, Blossom Falls:** otherwise the sound of the place only (water, birds, wind), no speech.
- **City, Lasers, Music stage, Andie's Place, Liquid sky:** no sound of their own. The first three listen to the music; they do not play any.

### Blossom Falls (ZW-082)

`blossom.html` with the folder `blossom/` is a scene the owner built himself in another tool (30 Nov 2026) and sent as a zip: a wide waterfall into a lagoon, with a blossom branch, lotus, a leafy canopy, drifting petals, fish, birds and its own sound. It is three.js, about 5,000 lines, and draws every texture in code: no models, no pictures, nothing fetched. It is set in as he built it; only `blossom/main.js` and the page's two addresses were touched.

- What was changed: its two polyfill packages were dropped (the settings panel's button is opened by hand where the browser lacks `commandfor`); `pageQuery()` hides the badge, the dock and the panel in OBS; the remote was added.
- Its order is its whole state: `zeusBlossom` `{ view, mood, flow, mist, breeze, sound, paused }`, sent on every change. `view`: original, valley, closeup, lotus, aerial, orbit. `mood`: noon, golden, moonlit. The same names work in the address.
- Dragging the picture with the mouse is not sent to OBS: the stream keeps to the named views.
- Sound is made in code (`scene/audio.js`); there is no sound file, and it starts only when the sound button is pressed. In a control room connected to OBS the button switches it on in OBS only, so it is not heard twice. Not connected, or on the page opened by itself, it plays there (ZW-083: the first version was silent in the control room even with no OBS).
- It was written for three.js 0.172 and runs on this project's 0.187 without change (checked: loads with no errors, still looked at).
- Its parts are the source for rebuilding the open world's own falls in this look (ZW-082, second half): `scene/waterfalls.js` (soft veils), `scene/blossoms.js` (branch and petals), `scene/foliage.js` (canopy, lotus), `scene/terrain.js` and `scene/textures.js` (rocks).

### Liquid Sky (ZW-060)

`liquid.html` is the owner's flash-safe show, brought in from a file of his own: one shader, no three.js. It is the accessible alternative to the lasers: no strobes, no blackouts, fades of three seconds, hue limited to 12 degrees a second, slower under "reduce motion". Keep those properties when changing it.

- Its order is its whole state: `zeusLiquid` `{ on, pal, flow, depth, glow, shimmer, drift, badge }`, sent on every change. The same names work in the address (`pal=aurora&glow=0.6`).
- When the control room presses Show it tells the tab's page (`zeusShown`), which sends its state, so OBS starts with what the control room is set to. A scene that wants the same only has to listen for `zeusShown`.
- **Grey sky (ZW-063).** The first frame's clock (`requestAnimationFrame`'s time) can be earlier than `performance.now()` read when the script began. A negative step made the palette index -1 and the hue NaN for ever; a NaN hue draws grey. `dt` is clamped at zero and a NaN hue is reset. Check colour with a still: `PAGE=liquid.html node shot.mjs out.png "ui=0"`-style, or any screenshot after five seconds.
- It starts by itself in OBS and in the control room; opened alone in a browser it waits for Start, as the original did.

### The city (ZW-062)

- `zeusCity`: `{ cmd: 'battle', wins }`, `{ cmd: 'tour', on }`, `{ cmd: 'spin', on }`, `{ cmd: 'reset' }`, `{ cmd: 'address', view, light }`. Sent by `tell()` in `city.js`, obeyed by `obey()` in the battle block (where the camera's `go()` lives).
- A view link still loads the control room's copy again with `?view=`, as it always did. The picture in OBS does not: it flies to that view's camera, because a loading bar would show on the stream. A different light does load it again (the light is chosen when the city is built).
- Zoom, pan and dragging are not sent.

### Why a frame and not one merged program

Each scene is a heavy program with its own renderer, written as a page. Merging them into one program would mean rewriting all of them and keeping every scene's models in memory at once. A frame costs nothing: one scene is loaded at a time, the old pages keep working at their own addresses, and a new scene is one line in `SCENES` in `live.js`.

### The hero film from the control room (ZW-061)

- "Play in OBS" also plays the film in the control room, without sound (`play(true)` in `hero.js`), so the owner sees what the stream sees and the sound is not heard twice. The film's video is always silent; the sound is two separate audio players, and those are what `quiet` mutes.
- A browser may refuse to start sound that nobody clicked for. `play()` then starts again without sound. OBS allows sound unasked, so this is for other software.
- On the picture, the curtain between scenes lifts when the scene's page has loaded, at once when an order was waiting for it, and after five seconds whatever happens.
- Checked with a throwaway script that tells the picture to play the film from the world, from the lasers and from the film itself, and reads the video's clock: it ran every time. The films are WebM, which the test browser can play.

### The bar's height must not change (ZW-077)

The scene's frame starts where the bar ends (`fit()` in `live.js`), so any change in the bar's height resizes the scene: the renderer makes one stretched frame and then a new framing. The owner saw it as a flicker. Anything in the bar whose text changes while a scene shows (`#obsStatus`, `#onAir`) is kept to one line with `text-overflow: ellipsis`, and the full text goes in its `title`. Do not put changing text in the bar without that. And as the real guard: the scene's top is set only when the window is sized (`fit()` on `resize`), not by watching the bar, so even if the bar does change height the scene is not resized; the bar then lies over its top edge. Checked at 1900, 1280 and 900 wide with a short, a very long and a middling message: the scene's height is the same for all three.

How it was found: his screen recording, taken apart with ffmpeg. Average brightness per frame (`signalstats`) showed steps, not flashes; a tiled strip of the frames round a step showed one frame with a taller view.

### Known limits

- The control room runs its own copy of the scene, so the computer draws the scene twice (once in Chrome, once in OBS). The world and the city are heavy; if the stream's frame rate suffers, look at a light tab (Hero film) after pressing Show, or ask for a "controls only" mode.
- The world, the city, the hero film, Liquid Sky and Blossom Falls take live orders. The lasers, the stage and Andie's Place have none yet: their controls in the control room change the control room's copy only. What reaches OBS for them is the scene and its "Settings in OBS". Orders for the lasers (theme, gifts) are the natural next step.
- The control room cannot ask OBS what it is showing. "OBS was last told" is what this browser sent last.
- After the hero film ends the picture stays on the film's last frame; going back to the scene before is by hand.

### Checking

`node livetest.mjs` in `assets/` (after `npm run build`) runs both faces against a stand-in for OBS: controls hidden on all six pages, Show, the settings, the world's buttons arriving once, the film coming on screen with its name, the scene kept across a reload. **Not checked in OBS itself**, which cannot run on the build machine.
