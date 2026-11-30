# Brief for the stream app: what Zeus World needs from you

**Written 30 Nov 2026 for the session building the app that reads the TikTok LIVE (gifts, taps, comments) and has Zeya thank people.** It is self-contained: you do not need to read anything else in this repository to act on it. Backlog: ZW-075. The design behind it is `GAME-LOOP.md`; the owner's decisions are in `DECISIONS.md`.

## 1. The arrangement

- **Your app is the ledger. Zeus World is only the display.** Your app sees every gift, tap and comment, so it keeps the truth: who has how many Bolts, who is on the board, who has a statue, who is a citizen, who owns what. The world never works any of that out. It draws what it is told.
- **Why:** Zeya thanks people from your data. If the world shows the same moment from the same message, the two can never disagree.
- The world is a web page (`live.html`) running inside OBS as a browser source on the streaming computer. It has no server and no database.

## 2. The rules the owner has decided (29 Nov 2026)

| Rule | Decision |
| --- | --- |
| Nothing for arriving | A place in the world is earned. Typing a name gets nothing |
| Bolts | Everything a viewer does earns Bolts. **Bolts are a balance: earned, and spent** on building and upgrading |
| Community building | One building is "tonight's work". Everybody's Bolts fill it. It rises in stages and is finished for good when full |
| The Top 20 | Each community building has a board of the twenty who gave it the most Bolts, counted over **the last seven days**. A name is replaced when overtaken, and drops off if its owner stops coming |
| Statues | **Everyone whose support passes 10,000 coins in a day gets a statue for that day** |
| Citizenship | A **TikTok Super Fan** is a citizen for good, with a passport (name, date joined, number) |
| Kings and Queens | Anyone who sends **one item of 30,000 coins or more**, or **50,000 coins or more in a day**. They have a quarter of their own |
| Plots and homes | Big support earns a plot. The owner builds on it and upgrades it by spending Bolts, from a catalogue where some items are available and some locked |
| Never shown, never said | **Coin amounts are never sent to the world, never shown, never spoken.** Zeya never says "gift". The marks above (10k, 30k, 50k) live only inside your app |

**Proposed, not yet decided by the owner:**

- **Battles:** every Bolt earned during a battle is doubled, tripled in the final minute; if the battle is won, everyone who did anything during it gets the same flat bonus; nothing is lost in defeat; the three greatest supporters of the battle are its "Defenders".
- **Rates** (a starting point only; the owner sets them):

  | Action | Bolts |
  | --- | --- |
  | A comment | 2, at most 30 a stream |
  | 100 taps | 1 |
  | A share | 10 |
  | A follow | 25, once |
  | Ten minutes watched | 5 |
  | Coming back the next stream | 20 |
  | Support, by level | small 10, medium 50, large 250, legendary 1,000 |

- **Prices** of plots, homes and items in Bolts: not set. Your app holds the price list; see the catalogue in section 6.

## 3. What your app has to keep

Per viewer (keyed by the TikTok user id, never by display name, which changes):

- `id`, `name` (as it should be shown), `spokenName` if you have one for Zeya
- `bolts`: balance now; `boltsEarned`: lifetime
- Bolts given to each community building, with dates (for the seven-day board)
- coins today (for the statue and royal marks; **internal only**)
- `citizen` (Super Fan): yes or no, date, passport number (count up from 1)
- `royal`: none, king or queen; date
- `plot`: none, or its grade and the items on it

Per world:

- tonight's community building: which one, Bolts needed, Bolts so far
- the buildings already finished, with their twenty founders
- today's statues
- whether a battle is on, the score, and the result

## 4. How to send it

Through **OBS's own remote control** (obs-websocket, protocol 5, built into OBS 28 and later). The control room for Zeus World already steers the picture this way.

1. Connect to `ws://127.0.0.1:4455`. OBS: Tools, WebSocket Server Settings, enable, note the password.
2. On the `Hello` message (op 0), reply `Identify` (op 1) with `rpcVersion: 1`. If `Hello` carries `authentication`, add `authentication = base64(sha256(base64(sha256(password + salt)) + challenge))`.
3. After `Identified` (op 2), send each message as a request (op 6):

```json
{ "op": 6, "d": { "requestType": "CallVendorRequest", "requestId": "any-unique-string",
  "requestData": { "vendorName": "obs-browser", "requestType": "emit_event",
    "requestData": { "event_name": "zeusEvent", "event_data": { "...": "the message, section 5" } } } } }
```

OBS hands `event_data` to every browser source as a window event named `zeusEvent`. Zeus World listens for it. Nothing comes back from the world; a reply from OBS with `requestStatus.result: true` only means OBS accepted it.

A working example of the handshake in about twenty lines of browser JavaScript is `zeus-world/assets/review/obsremote.js` in the repository `bala1237/zeus-scripts` (public).

If your app cannot hold a WebSocket to OBS, say so: the same messages can travel another way, and nothing else here changes.

## 5. The messages

Every message is one JSON object with a `type`. Two kinds: a **moment** (something just happened; the world plays it once) and the **state** (the whole picture; the world redraws from it).

### Moments

Send one when it happens, at the same time Zeya is told to thank them.

```json
{ "type": "moment", "kind": "support", "user": { "id": "123", "name": "Andie Howard" },
  "level": "large", "bolts": 250, "battle": false, "n": 4181 }
```

| Field | Meaning |
| --- | --- |
| `kind` | `comment`, `tap`, `share`, `follow`, `join`, `support`, `superfan`, `statue`, `royal`, `plot`, `build`, `upgrade`, `top20` |
| `user` | `id` and `name`. The name is drawn on screen exactly as sent |
| `level` | For `support` only: `small`, `medium`, `large`, `legendary`. **Never a coin amount** |
| `bolts` | Bolts this action earned, after any battle multiplier. Shown as "+250" |
| `battle` | true if a battle multiplier applied |
| `n` | A number that goes up by one with every message you send. The world ignores a repeat |

What each kind means to the world:

- `comment`, `tap`, `share`, `follow`, `join`: a small "+Bolts" beside the name. Do not send every tap: batch taps and comments per viewer, at most one message per viewer every few seconds.
- `support`: the same, larger, and the size of the moment follows `level`.
- `superfan`: this viewer has just become a citizen. Add `passport: 57`.
- `statue`: this viewer has just passed the day's mark. A statue is raised.
- `royal`: add `title: "king"` or `"queen"`.
- `plot`: this viewer has just earned a plot. Add `plot: { "grade": 0 }`.
- `build`, `upgrade`: they spent Bolts. Add `item` (an id from section 6) and `cost`.
- `top20`: they have just entered the board, or moved up. Add `rank`.

### The state

Send it when the world loads (send it every 30 seconds as well; that covers a reload of the OBS source), and after anything in it changes (at most once a second).

```json
{ "type": "state", "n": 4182,
  "building": { "id": "civic_library", "name": "The Library", "need": 50000, "have": 31240,
    "top": [ { "id": "123", "name": "Andie Howard", "bolts": 4100 } ] },
  "finished": [ { "id": "civic_lighthouse", "name": "The Lighthouse", "founders": ["Andie Howard"] } ],
  "statues": [ { "id": "123", "name": "Andie Howard", "bolts": 9800 } ],
  "royals": [ { "id": "456", "name": "Zara K", "title": "queen" } ],
  "citizens": [ { "id": "123", "name": "Andie Howard", "passport": 57, "since": "2026-11-30" } ],
  "plots": [ { "id": "123", "name": "Andie Howard", "grade": 2, "items": ["home_villa-walls_t2_ochre", "decor_bench_t1_marble"] } ],
  "battle": { "on": true, "left": 143, "ours": 61, "theirs": 39, "rival": "@rival", "last": false, "result": null, "defenders": [] },
  "stream": { "bolts": 88410, "viewers": 312 } }
```

- `building.top`: up to twenty, in order, over the last seven days.
- `statues`: everyone past the mark today. `bolts` is what they earned today; no coins.
- `citizens`: the whole list. It will grow; if it passes a few hundred, say so and it can be sent in pages.
- `plots.grade`: 0 bare plot, 1 foundation, 2 cottage, 3 villa, 4 grand villa. `items`: ids from section 6.
- `battle`: `left` in seconds; `ours` and `theirs` as shares of 100; `last` true in the final minute; `result` `"win"`, `"loss"` or null; `defenders` up to three names when it ends.
- Leave out any part you do not have yet. The world shows what it is given.

## 6. The catalogue

The ids are the names of the models that already exist in Zeus World, so both sides mean the same thing. Your app holds the price of each in Bolts and what unlocks it; the world shows a locked item in grey with your reason. Send the catalogue once in a message of its own:

```json
{ "type": "catalogue", "n": 4183, "items": [
  { "id": "home_cottage_t1", "name": "Stone cottage", "group": "home", "grade": 2, "cost": 500, "unlock": "a plot" } ] }
```

**Homes, by grade**

| Grade | Ids |
| --- | --- |
| 2 Cottage | `home_cottage_t1`, `home_cottage_t2` |
| 3 Villa (built from parts) | walls `home_villa-walls_t1_stone`, `home_villa-walls_t2_ochre`; upper floor `home_villa-upper_t2_plaster`; roof `home_villa-roof_t1_terracotta`, `home_villa-roof_t2_slate`, `home_villa-roof_t3_azure`, `home_villa-roof_t3_garden`; porch `home_villa-porch_t2_doric`, `home_villa-porch_t3_ionic` |
| 4 Grand villa | `home_grand-villa_t4`; walls `home_villa-walls_t3_goldmarble`; upper floor `home_villa-upper_t3_marble`; roof `home_villa-roof_t4_gold` |
| Town houses | `home_insula_t1`, `home_insula_t2`, `home_insula_t3` |

**Garden and luxury pieces**

`decor_garden-wall_t1_plaster`, `decor_garden-gate_t1_azure`, `decor_garden-bed_t1`, `decor_planter_t1`, `decor_pot_t1_small`, `decor_pot_t1_medium`, `decor_pot_t1_large`, `decor_bench_t1_marble`, `decor_lantern_t1_bronze`, `decor_brazier_t1`, `decor_pergola_t1`, `decor_dining-set_t1`, `decor_bust_t1_marble`, `decor_statue-plinth_t1`, `decor_sundial`, `decor_lion-head_t1`, `decor_plaque_t1_bronze`, `decor_amphorae_t1_cluster`, `decor_banner_t1_azure`, `decor_banner_t1_red`, `decor_obelisk`, `decor_victory-column`, `decor_shrine`

**Community buildings** (for `building.id`)

`civic_library`, `civic_bathhouse`, `civic_gymnasium`, `civic_council-hall`, `civic_amphitheatre`, `civic_stoa`, `civic_tholos`, `civic_fountain-plaza`, `civic_aqueduct`, `civic_lighthouse`, `civic_temple-zeus_stage4`

Indoor furniture does not exist yet. When it is made it will be added here.

## 6a. Battles: what the world now acts on (added 30 Nov 2026, ZW-093)

The city scene acts on two of the messages above while a battle is on:

- `state.battle`: `on` true starts the battle on screen (add `seconds`, the battle's whole length, and `rival`); `ours` and `theirs` move the fighting line; `left` keeps the clock in step; `result` `"win"` or `"loss"` ends it (or `on: false`, and the world takes whoever led).
- A `moment` of `kind: "support"` with a `level` appears on the field under `user.name`: small, a volley of arrows; medium, a charge; large, fire from the towers; legendary, Zeus's lightning. **For the rival's support send the same with `side: "them"`**; a name is optional there.

The last minute is shown as the last stand by the world itself, from `left`. Nothing else is needed for it.

## 7. What Zeus World does not do yet

As of 30 Nov 2026 **the world does not listen for `zeusEvent`.** The messages above are the agreed shape; the world's side is the next thing to be built, starting with moments (the "+Bolts"), the community building with its board, then statues. A panel in the control room will send these same messages by hand, so each side can be tested without the other.

So: build to this, and tell the Zeus World session if a field cannot be supplied or a different shape would be easier. Change it here first; this file is the agreement.

## 8. Questions back to you

1. Can your app hold a WebSocket to OBS on the same computer?
2. Does TikTok tell you when someone becomes a Super Fan, and can you tell an existing Super Fan when they join?
3. Do you get battle start, score and end?
4. Do you get taps and shares, or only comments and gifts?
5. Where does your data live between streams, so that the seven-day board and the citizens survive a restart?
