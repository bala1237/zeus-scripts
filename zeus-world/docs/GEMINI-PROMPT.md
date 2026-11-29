# A prompt for building Zeus World from nothing in another tool

Written 30 Nov 2026 at the owner's request (ZW-084), after his own "Blossom Falls" scene, built in one go in another tool, came out better looking than our falls. He wants to give the same tool the whole of Zeus World and see what it makes. Paste everything below the line. It is self-contained.

What comes back is a comparison and a source of technique, like Blossom Falls (`knowledge/live.md`); it does not replace this project by itself.

---

Build **Zeus World**: a living miniature world, shown full screen on a TikTok LIVE stream as the backdrop, that viewers feel they are helping to build. It must look stunning and alive on first sight, with nobody touching it. Use three.js with Vite, plain JavaScript modules. Draw everything in code: no downloaded models, no image files, no sound files. All textures are painted on canvases or made in shaders; sound is made with the Web Audio API.

**The feeling.** A sunlit ancient Mediterranean land, stylised but rich: saturated colour, deep blue sky with soft clouds, turquoise water, marble and terracotta, lush green. It should feel like a place you want to live in. Not flat, not low-poly, not grey.

**The land, one continuous world you can fly through:**
1. **The High Country**: snow mountains at the back.
2. **The Falls of Zeus**: a wide green cliff with five to seven separate veils of white water falling into a broad, calm turquoise pool, a blossom tree leaning over it, lotus on lily pads, grey boulders.
3. **The High Sanctuary**: a white marble temple with gold on a plateau beside the falls, an altar with fire.
4. **The river**: leaves the pool and winds down through forest and farmland to the sea, fast in places, calm in others, with boulders and a ford.
5. **Riverbend**: a village of stone cottages with terracotta roofs, a market square with stalls, a well, a water mill whose wheel is turned by water pouring from its trough.
6. **The countryside**: a shepherd's hut with sheep and a dog, a farm with fields in strips, an olive grove, an old ruined temple in the woods.
7. **Olympus**: a walled city of marble by the sea, with a great temple, a plaza with a fountain, an amphitheatre, a lighthouse.
8. **Thalassa**: a harbour town down the coast with boats rocking at a jetty.

**Make it alive. This matters more than anything else:**
- **Water that really moves.** Work the water's surface out in the shader as moving waves and take its normals from that, so ripples travel; do not just slide a picture. Rings spread from wherever water lands and around rocks. Pale and clear in the shallows, deep in the middle, sun sparkle, sky reflected more towards the horizon, white foam where falls land. The river runs faster in midstream than at the banks, with streaks of foam and white wakes behind boulders.
- **Waterfalls with body.** Each veil is a curved ribbon that rolls over the lip, arcs outward and speeds up as it falls, wider at the bottom, with feathered edges, several layers of streaks moving at different speeds, thin parts see-through and blue-green, thick parts white, mist and spray at the foot.
- **Fish.** Koi and trout with fins and wagging tails: some swim under the surface, some leap clear in an arc with a splash ring and droplets where they leave and where they land.
- **Birds.** Flocks that beat their wings, then glide.
- **Leaves and petals.** Trees and bushes with real leaf shapes that sway; blossom petals drifting on the breeze.
- **People and animals** going about their day: walking the road, working fields, at the market; sheep, oxen, horses.
- **Smoke, flags, boats, the mill wheel, fountains, fire**: all moving.

**The camera is a film camera.** With nobody touching it, it tells a story on a loop: slow, smooth shots (orbits, low skims over water, rises, long-lens views), cutting or flying between the places above, a few seconds each, with the place's name shown in an elegant caption. Never under the ground, never jerky. Also give named views I can jump to, and drag to orbit, scroll to zoom.

**How viewers take part (show it; do not connect to TikTok).** Everything a viewer does earns **Bolts**. Nothing is given for arriving: a place in the world is earned.
- One **community building** is "tonight's work". Everyone's Bolts fill it and it rises in stages (foundation, walls, roof, finished). Beside it stands a board with the **Top 20** names.
- The greatest supporters of the day each get a **statue** with their name on the plinth.
- **Citizens** have a passport (name, number, date) and a house plot. A plot grows: bare plot, foundation, cottage, villa, grand villa, then garden pieces (fountain, statues, pergola, lanterns).
- **Kings and Queens** have a quarter of their own with the most luxurious buildings.
- During a **battle** the sky and the city show it: banners, a score bar, a countdown, and a celebration with fireworks if it is won.
- Never use the word "gift" anywhere, and never show coins or money amounts. Only names and Bolts.

**Make it steerable from outside.** Listen for a browser event `window.addEventListener('zeusEvent', e => ...)` whose `e.detail` is one of:
- `{ type: 'moment', kind: 'comment'|'tap'|'share'|'follow'|'support'|'statue'|'plot'|'build'|'upgrade', user: { id, name }, bolts, level }`: show the name with "+Bolts" floating up somewhere fitting, bigger for bigger moments.
- `{ type: 'state', building: { name, need, have, top: [{ name, bolts }] }, statues: [{ name }], plots: [{ name, grade, items }], battle: { on, left, ours, theirs, result } }`: redraw the world to match.
Include a small test panel with buttons that send these events with made-up names, so I can watch a building rise, a statue appear, a house get upgraded and a battle be won.

**For the stream.**
- `?ui=0` in the address hides every control and shows only the picture.
- `?view=` starts at a named view; `?mood=` picks the light.
- Three lighting moods: bright noon, golden hour, moonlit night with lamps and lit windows.
- A sound button: river, falls, birds, sea, wind, a market's murmur, all made in code, louder near what makes them.
- It must hold a smooth frame rate at 1920 by 1080 for hours without slowing or growing in memory. Draw far things simply and near things in detail.

**Finish.** Loading screen that lifts when the first picture is ready. A small title badge "Zeus World". A dock of view buttons at the bottom. Split the code into one file per part (sky, terrain, water, falls, river, village, city, people, animals, camera, events, sound).
