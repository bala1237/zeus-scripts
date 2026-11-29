# Zeus World: how people take part (the game loop)

**Draft 1, 29 Nov 2026, with the owner's decisions of the same day (section 6). Nothing here is built yet.** Backlog: ZW-075 (and ZW-071, ZW-074). Part 1 is his brief in his words. The rest is the session's proposal and is not decided until he says so.

## 1. The owner's brief, 29 Nov 2026

> There are few more we need to add and expand the script.
>
> Community buildings, how it is built by community participation. Explain and have the leaderboard in the community building. Top 20. People need to be consistent and their name stays are replaced.
>
> We need to show how they earn bolts.
>
> Top 3 supporters gets a statue and can be replaced when they lose their position or have as many as possible for that day. Explain how they get a statue. 10k or above. Also the bolts they earned.
>
> Building home process and items library and upgrades. Available and locked.
>
> Being a super fan gets them permanent citizenship and a passport. We should have a tour of it. Like hall of fame where every name is mentioned and shown one by one.
>
> Let's improvise on other things that makes them glued in and be part of the game.
>
> Kings and queens have a separate community and have luxurious building and how to be part of that community.
>
> I'm also building the way we get details of the gifting and Zeya as cohost thank by them. We need to find a way to send the details to this world and the correlation will become perfect.

Earlier the same day: nothing is given for arriving; the five who comment most and the five who tap most earn a place; big support earns a plot; say it subtly and never say "gift".

## 2. The loop in one picture

Everything a viewer does earns **Bolts**. Bolts do two things at once: they raise the **community's** buildings, and they build the viewer's **own** standing. Standing is shown in the world as things with a name on them.

| What a viewer does | What they earn | Where it shows in the world |
| --- | --- | --- |
| Comment, tap, share, follow, stay | Bolts | A community building rising; their name on its board |
| Keep doing it, stream after stream | A place in the Top 20 | The board in the community building |
| Stand behind the stream in a big way | A plot, then a home | Their house, with their name, growing |
| Be among the day's greatest supporters | A statue | The Patrons' Walk |
| Become a Super Fan | Citizenship for good, and a passport | The Hall of Citizens |
| Reach King or Queen | A place in the royal quarter | A palace district of its own |

## 3. Each piece

### Bolts: how they are earned, and how it is shown

- Every action pays Bolts: a comment, taps, a share, a follow, minutes watched, coming back. Support pays the most. **The rates are the owner's to set**; a starting table is in section 7.
- **Shown** as a small gold "+Bolts" beside the viewer's name when it happens, and a running total for the stream. Zeya explains it on the tour with a real example on screen.
- Bolts are the only number viewers ever see. What somebody gave is never shown or said.

### Community buildings and the Top 20

- One building is "tonight's work": a library, the lighthouse, a bridge. Everybody's Bolts fill it. It rises in stages behind scaffolding (the city page already raises buildings this way) and is finished for good when full.
- Inside it, or on its wall, **the board: the twenty who gave it the most Bolts.** Names move up, and are replaced when somebody overtakes them.
- **Consistency:** the board counts a rolling window (proposed: the last seven days), so a name stays only if its owner keeps coming. Miss a week and you slide off; come back and you climb again. Nothing a person owns is lost by being away, only their place on the board.
- When the building is finished, the board is frozen and carved: those twenty are its founders, permanently.

### Statues

- **The day's three greatest supporters each get a statue** in the Patrons' Walk, with their name on the plinth. A statue is replaced when its owner is overtaken.
- The owner's alternative, "as many as possible for that day": everybody who passes the mark that day gets a statue for the day. **Choice needed** (section 6).
- The mark (10k or above) is a rule inside the system. It is never shown and never spoken. Zeya says "the ones who carried the night".
- The plinth can also show the Bolts they earned.

### Homes: building, the catalogue, upgrades

- A plot goes from bare ground to a home in stages (foundation, walls, roof), then up through four grades. The parts already exist: stone, ochre and gold-marble walls; an upper floor; five roofs; two porches; about twenty garden pieces.
- **The catalogue**: a place in the world where every item is laid out, the ones a viewer can have now in full colour, the ones still locked in grey with what unlocks them. Zeya walks along it.
- Bolts are spent to build and upgrade, as the constitution already says.
- Inside the home is new work (ZW-074): rooms and furniture have to be modelled.

### Super Fans: citizenship and the passport

- Becoming a Super Fan makes someone a **citizen for good**, with a **passport**: a card with their name, the date they joined and a number.
- **The Hall of Citizens**: a hall where every citizen's name is shown, one at a time, the camera moving along the wall while Zeya reads them. This is a tour of its own and can run for as long as there are names.
- Proposed extra: the passport collects a **stamp** for each stream attended and each place the tour has visited with them present. People like filling a card.

### Kings and Queens

- A separate quarter with its own gate: palaces, gardens, fountains, gold roofs (the grade-four parts exist).
- **How to be part of it** needs the owner's definition (section 6): a level reached on the stream, or support sustained over time.
- Zeya shows it from outside on the main tour ("you can see the roofs from here") and inside on a tour of its own, so that it is something to want.

## 4. More ideas to keep people in it (the owner asked for these)

1. **Tonight's work, announced at the start.** "Tonight we raise the lighthouse." One goal, one bar, finished or not by the end of the stream.
2. **House of the hour.** Each lap the tour stops at one real citizen's home and Zeya talks about it. People stay to see if it is theirs.
3. **Welcome back.** When a known citizen arrives, the lamp at their door lights and Zeya says their name once.
4. **The vote.** The Top 20 choose what the community builds next. This is "influence" made real.
5. **The world grows at marks.** A new place opens when the community reaches a total: the coast town, the bridge, the road north. Announced ahead, so people work towards it.
6. **The Chronicle.** At the end of a stream Zeya tells what happened tonight: what was finished, who climbed the board, who got a statue.
7. **Rivals.** In a battle the wall is defended; Bolts earned during it count double towards the wall.
8. **A traveller with your name.** While you are in the Top 20, a figure carrying your name walks the road in the journey shots.

## 5. Getting the stream's details into the world

**The messages are now written out exactly in `LEDGER-BRIEF.md`**, the brief given to the session building the owner's app. Where this section and that file differ, that file is right.

The owner is building the part that reads who gave what and has Zeya thank them. The world should show the same moment from the same message, so the two can never disagree.

**Proposal: his app is the ledger; the world is the display.**

- His app already runs on the streaming computer and knows the viewers. It keeps the truth: Bolts, the board, statues, citizens, plots.
- It tells the world through the door that already exists: **OBS's own remote control**, the same way the control room steers the picture today. No server and nothing on the internet. One message, an event named `zeusEvent`, handed by OBS to the `live.html` source.
- Two kinds of message:
  - **A moment**: somebody did something. `{ type: 'support' | 'comment' | 'tap' | 'share' | 'follow' | 'superfan' | 'join', name, id, bolts, level }`. `level` is small, medium, large or legendary, never an amount.
  - **The state**: the whole picture, sent when the world loads and after each change: tonight's building and how full, the Top 20, today's statues, the citizens, the plots and their grades.
- The world never works out who is top; it draws what it is told. That is what makes the match with Zeya's thanks exact.
- **By hand first:** a panel in the control room that sends the same messages, so every part can be built and shown on stream before his app is ready.

If his app cannot reach OBS, the fallback is a small page-to-page link on the same computer; the messages stay the same.

## 6. Decided by the owner, 29 Nov 2026

| Question | His answer | So |
| --- | --- | --- |
| Statues: the top three, or everyone past the mark? | "We ca make it 10k" | Everyone whose support passes 10k in a day gets a statue for that day. The number is never shown or said |
| The board's window | "ok" (to seven days) | The Top 20 counts the last seven days |
| Super Fan | "Tiktok superfan" | TikTok's own Super Fan: citizen for good, with a passport |
| Kings and Queens | "Anyone who send 30k or more like the bigger gifts and if they sent 50k or more in a day" | One item of 30k or more, or 50k in a day |
| His app as the ledger | "Yes" | The world displays; it never works out standings itself |
| Bolts | "bolts needs to be spent." | Bolts are a balance: earned by taking part, spent on building and upgrading |
| The constitution | "support is what makes the stream successful and business runs on making money but also provide value." | Overruled where it forbids ranking by support; recorded in `CONSTITUTION.md` and `DECISIONS.md`. Amounts still never shown or said |

**Still open:** the rates for Bolts (section 7 is only a start); what things cost in Bolts; whether a statue lasts only the day or stays until the next stream; whether a King or Queen keeps the title for good.

## 6a. Battles: extra Bolts for those who support them (proposal, 29 Nov 2026)

The owner: "People supporting battle gets extra bolts. Think about the approach."

**The idea in one line:** while a battle is on, everything counts for more, the last minute most of all, and winning pays everyone who took part.

| Part | Proposal | Why |
| --- | --- | --- |
| A multiplier while the battle runs | Every Bolt earned during a battle is doubled: support, and comments and taps too | Simple to say ("everything counts double"), and it keeps people who cannot spend in the fight |
| The last stand | Tripled in the final minute | Battles are won at the end; this pulls the room together exactly then |
| The victory share | If the battle is won, everyone who did anything during it gets the same flat bonus | The win belongs to the room, not only to the biggest supporter |
| Nothing lost | A lost battle takes nothing away. Those who took part still keep their doubled Bolts | The rule that what is earned is never taken away |
| Defenders | The battle's three greatest supporters are named Defenders: their names on the gate until the next battle, and the hero film that already exists is theirs | Uses what is built (the hero films were made for a battle's top supporters) |
| Shown in the world | A banner while it runs ("Bolts doubled", then "The last stand"), the wall's defence filling with what the room earns, and the battle scene driven by the real score | People must see that it is worth more now, or it changes nothing |

**Where it is worked out:** in the owner's app, the ledger, like everything else. It knows when a battle starts and ends and the score. It applies the multiplier and tells the world: battle started, the score as it moves, the last minute, the result, the Defenders. The world only shows it.

**What Zeya says:** "A rival is at the gate. From now until it's over, everything you do counts double." and, in the last minute, "This is the last stand. Triple. Go."

**To decide:** the two multipliers (2 and 3 are a start); the size of the victory share; whether a lost battle gives a small "you stood with us" bonus as well; whether Defenders are three or more.

## 7. A starting table for Bolts (to be changed)

| Action | Bolts |
| --- | --- |
| A comment | 2, at most 30 a stream |
| 100 taps | 1 |
| A share | 10 |
| A follow | 25, once |
| Ten minutes watched | 5 |
| Coming back the next stream | 20 |
| Support | by level: 10, 50, 250, 1,000 |

## 8. Order of building (proposed)

1. The door for messages, the state, and the by-hand panel.
2. Bolts on screen and tonight's building with its Top 20 board.
3. The Patrons' Walk and statues.
4. The show plot: a home built and upgraded, and the catalogue (ZW-074, step 1).
5. The Hall of Citizens and the passport.
6. The royal quarter.
7. Inside the home (new models).
8. Zeya's lines for each, added to the tour as each is built (recording is paid: about 450 credits a minute).
