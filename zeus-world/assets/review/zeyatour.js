// Zeya's tour of Zeus World (ZW-072): what she says at each place, and what she says on the way to the next one.
// This file is the script. The recordings are made from it by assets/zeyarecord.mjs, one file a line:
//   public/zeya/tour/<key>-01.mp3 …  the lines at a place, in order       public/zeya/tour/<key>-join.mp3  said during the flight onwards
// `key` is the place's key in cinecam.js (PLACE). The order here is the order of the tour; after the last place it starts again.
// Rules the words keep (the owner's, and the constitution's): never the word "gift"; no amounts; nobody ranked by what they gave;
// nothing is given for arriving, a place is earned: the five who speak most, the five who tap most, and a plot for those who stand
// behind the world; then build, and grow. What stands at a place is described as it is built in worldplaces.js.
// `looks` (ZW-073): where the camera is for each line, one for one with `lines`. A close shot on the thing she is talking about:
//   at: [x, z] metres from the place's centre (o: another centre, such as 'jetty')    r, h: how far and how high the camera is; a pair
//   [from, to] moves it through the line (a push in, a rise)    th: how high it looks    sweep: how far round it arcs
//   toward: [x, z] the side the camera stands on (default: the place's centre side); 'from-city': with the city in the far distance
//   { shot: n }: the place's own shot n from cinecam.js        null: the place's own shots, round and round
// The positions are those in worldplaces.js; when something is moved there, move it here.
export const TOUR = [
  { key: 'village', name: 'Riverbend', lines: [
    "Welcome to Zeus World. I'm Zeya, and I'll be your guide, your gossip, and occasionally your bad influence. This is Riverbend, the village where every road in the valley begins.",
    "See the square? Paved by hand, one stone at a time. In the middle, the well. Everybody in Riverbend meets at that well twice a day, and nobody ever leaves with just water.",
    "Four stalls round the square. Fruit, cloth, fish, and pottery. The fish seller and the cloth seller have not spoken since the incident. I am not allowed to tell you about the incident.",
    "Those houses with the porches? Stone walls, terracotta roofs, columns out front. Every one of them started as an empty patch of ground and somebody's stubborn idea.",
    "Down the east road you'll find the forge and the bakery, side by side. The smith gets warm bread. The baker gets sharp knives. That is what we call a good neighbourhood.",
    "On the west side, the potter and the olive press. And at the top of the square, the long hall with the columns, where the village argues about everything and agrees on lunch.",
    "There's a shrine, an altar, lanterns, and two marble benches for people who like to sit and judge. Honestly? Those are my people. Riverbend. Small, loud, and exactly where you'd want to start.",
  ], looks: [
    { at: [0, 0], r: [150, 85], h: [62, 30], th: 3, sweep: 0.55, fov: 38 },                       // the whole village, coming down
    { at: [0, 0], r: [10, 6.5], h: 2.6, th: 1.2, sweep: 1.0 },                                    // the well, round it
    { at: [17, 11], r: [12, 8.5], h: 2.3, th: 1.5, toward: [4, 3], sweep: 0.5 },                   // the fish stall, close
    { at: [-12, -31], r: [14, 10], h: 2.8, th: 2.6, sweep: 0.45 },                                  // a house with a porch
    { at: [71, 0], r: 23, h: 4, th: 2.5, toward: [115, 0], sweep: 0.3, fov: 50 },                 // forge and bakery, from the road east of them
    { at: [0, -52], r: [28, 20], h: 4.5, th: 4, toward: [0, -15], sweep: 0.35 },                  // the long hall with the columns
    { at: [0, 7], r: 10, h: 1.8, th: 0.9, toward: [0, 22], sweep: 0.45 },                         // the benches, the square beyond
  ], join: "Now, how do you get in on this? You don't sign up. You earn it. Start by talking. The five loudest voices in the chat tonight, the valley learns their names. Simple as that. Come on. I'll show you the mill." },

  { key: 'mill', name: 'The Mill', lines: [
    "This is the mill, tucked on the river just behind the village. That big wooden wheel has been turning since before anyone here can remember, and it has no plans to stop.",
    "The river pushes the wheel. The wheel turns the stone. The stone grinds the grain. And the miller stands there taking all the credit. It's a beautiful system.",
    "Look at it, sitting right at the water's edge. Timber walls, and a little lamp by the door. At night that lamp is the only light on this whole stretch of river.",
    "Every loaf in Riverbend starts right here. The baker says her bread is the best in the valley. The miller says it's his flour. They've had that argument for years, and both of them are right.",
    "There's a little jetty just downstream, and somebody is always fishing off the end of it and catching absolutely nothing. I've been keeping count. It's nothing.",
    "I love this spot. It's the sound. Water, wood, and one man humming badly. If you ever get a home in this world, you'll want it within earshot of this wheel.",
  ], looks: [
    { at: [0, 0], r: [36, 22], h: [10, 5], th: 3, toward: [0, -30], sweep: 0.5 },                  // the mill from over the river
    { at: [0, -3], r: 9.5, h: 2.4, th: 2.2, toward: [7, -14], sweep: 0.35, fov: 40 },             // the wheel
    { at: [0, 0], r: 12.5, h: 2.4, th: 2.2, toward: [0, 20], sweep: 0.45 },                       // walls and the lamp by the door, from the land
    { at: [0, 0], r: [20, 31], h: [4, 9], th: 3, toward: [16, -26], sweep: 0.4 },                 // pulling back over the river, the mill and its wheel
    { o: 'jetty', at: [0, 0], r: 12, h: 2.2, th: 1, toward: [-3, -16], sweep: 0.4 },              // the jetty, from over the water
    { at: [0, -6], r: [17, 11], h: 1.7, th: 2.4, toward: [-9, -18], sweep: 0.3 },                 // low over the water, the wheel turning
  ], join: "And you can get a home here. Really. Keep your hands busy. Tap, tap, tap. The five busiest pairs of hands in this stream get noticed, every single night. This valley was built by busy hands. Onwards, to the ford." },

  { key: 'ford', name: 'The Old Ford', lines: [
    "The Old Ford. This is where the road walks straight into the river and comes out the other side, slightly embarrassed. No bridge. There never has been.",
    "There's a rule here. Shoes off. Nobody wrote it down, nobody enforces it, and in all my watching, not one single person has broken it. I find that deeply suspicious.",
    "The water is shallow, clear, and cold enough to make you say words your mother wouldn't like. It comes all the way down from the Falls of Zeus, high up in the west.",
    "Travellers stop here to rest. See the camp by the road? Two logs and a fire. That fire is never quite out. Somebody always adds a stick before they leave.",
    "Follow the river that way and it runs through the forest, past the mill, and down to the sea. Follow the road, and you reach the city. Everybody has to choose.",
    "I like the ford because it slows people down. You can't rush a river. You roll up your robe, you step in, and for one whole minute, you are not in a hurry.",
  ], looks: [
    { at: [0, 0], r: [62, 40], h: [24, 12], th: 1, sweep: 0.5 },
    { at: [0, 0], r: 22, h: 2.6, th: 1.2, from: 2.4, sweep: 0.4 },                                // someone wading across
    { at: [0, 0], r: 30, h: 5, th: 1, from: 4.2, sweep: 0.4 },                                    // up the river, the way the water comes
    { at: [0, 0], r: 34, h: 9, th: 1, from: 3.3, sweep: 0.4 },
    { at: [0, 0], r: 85, h: 48, th: 0, from: 1.0, sweep: 0.5 },                                   // river one way, road the other
    { at: [0, 0], r: [27, 17], h: 2.4, th: 1.2, from: 2.2, sweep: 0.3 },
  ], join: "Speaking of taking your time. Nobody here got a home on their first day. You show up, you speak up, you come back. That's how a stranger becomes a familiar name. And I never forget a name. Up the hill we go." },

  { key: 'hills', name: "The Shepherds' Hill", lines: [
    "The Shepherds' Hill. A stone hut, a thatched roof, and a thin line of smoke from the hearth. Population: one shepherd, one dog, and a great many opinions with wool on.",
    "Let's be clear about who is in charge here. It's the dog. The shepherd thinks it's him. The sheep know it's the dog. I've looked into it, and I side with the sheep.",
    "The hut is built from stones off this very hill, stacked dry, no mortar. The roof is thatch. It leaks in exactly one place, and the shepherd has put his bed everywhere except there.",
    "From up here you can see the whole valley laid out. The village behind us, the river, the fields, and far off, the walls of the city catching the light.",
    "The flock wanders, the dog circles, the shepherd counts. He gets a different number every time. Nobody's worried. The dog knows the real one.",
    "It's quiet up here. Proper quiet. No market, no arguments about flour. If the city is where you go to be seen, this is where you go to breathe.",
  ], looks: [
    { at: [0, 0], r: [32, 20], h: [10, 5], th: 2, toward: [10, 12], sweep: 0.5 },                  // the hut on its hill
    { at: [7, 8], r: 7.5, h: 1.9, th: 1.2, toward: [16, 14], sweep: 0.5 },                        // the shepherd
    { at: [0, 0], r: 11.5, h: 3.2, th: 2.2, toward: [8, 6], sweep: 0.6 },                         // the hut close: stones and thatch
    { at: [0, 0], r: [40, 72], h: [14, 42], th: 6, sweep: 0.5 },                                  // up and out: the valley
    { at: [14, 10], r: 17, h: 3, th: 1, sweep: 0.5 },                                             // the flock
    { at: [0, 0], r: 17, h: 2.2, th: 4.5, toward: [-10, 10], sweep: 0.3 },                        // the roof and its smoke
  ], join: "Not everybody wants the big house in the city, you know. Some people want a hut on a hill. That's the point of this place. When you earn your ground here, what you build on it is yours to choose." },

  { key: 'farm', name: 'A Farm in the Fields', lines: [
    "A farm in the fields. A stone house with a pergola out front, a barn, and a pen held together by twelve lengths of fence and a great deal of optimism.",
    "See the haystacks? Stacked by hand, and gold as honey. Every one of those is a winter of dinners for the oxen, who have never once said thank you.",
    "The barn's the big one with the wide doors and the lamp. Tools on one side, animals on the other, and a cat somewhere in the roof who believes she owns the place.",
    "The neighbours down the lane keep bees. Wicker hives with little roofs. They say the bees are perfectly calm. They've also been stung four times this week. I count things. It's what I do.",
    "That cart will be loaded by morning and on the road to the city by noon. Everything the city eats starts on a farm like this one. They'd like the city to remember that.",
    "Under the pergola, in the shade. That's where the day ends. Bread, olives, and a long look at a field you ploughed yourself. I'm told nothing beats it.",
  ], looks: [
    { at: [0, 0], r: [36, 24], h: [11, 6], th: 3, sweep: 0.5 },                                    // the farmhouse (at: metres to its front, metres to its right)
    { at: [-15, -25], r: 9.5, h: 2.5, th: 1.7, sweep: 0.6 },                                      // a haystack
    { at: [-2, -19], r: [17, 12], h: 3.6, th: 3, sweep: 0.4 },                                    // the barn
    { at: [-16, 2], r: 13, h: 2.7, th: 1, sweep: 0.5 },                                           // the pen
    { at: [3, -8], r: 9, h: 2.2, th: 1.3, sweep: 0.5 },                                           // the cart
    { at: [0, 9], r: 10, h: 2, th: 2.2, toward: [0, 22], sweep: 0.35 },                           // the pergola
  ], join: "Here's something I love about this world. The ones who truly stand behind it, the ones who lift the whole room when it counts, Zeus gives them ground. A real plot, with their name on it. And then the fun starts." },

  { key: 'grove', name: 'The Olive Grove', lines: [
    "The Olive Grove. Sixty old trees in crooked rows, every one of them older than the city and twice as stubborn. Nobody planted them in straight lines, and nobody dares fix it now.",
    "In the middle sits the oil press. Stone and timber, worked by hand. The olives go in, everybody leans on the beam, and out comes the best thing you will ever put on bread.",
    "Those tall clay jars are amphorae. Each one holds a season of oil. They're sealed, stamped, and carted off to the city, where it's all gone before the cart has even stopped.",
    "The leaves are silver on one side and green on the other. When the wind comes through, the whole grove flickers. I could watch it all day. I have, actually.",
    "There's a hay cart parked in the shade, and a little hut at the far end for whoever's turn it is to guard the harvest. They always fall asleep. The olives have never minded.",
    "They say an olive tree planted today feeds your grandchildren. The people who made this place were thinking a long way ahead. I respect that enormously.",
  ], looks: [
    { at: [0, 0], r: [72, 45], h: [27, 12], th: 3, sweep: 0.5 },
    { at: [0, 0], r: 9.5, h: 2.5, th: 1.7, from: 0.8, sweep: 0.75 },                              // the oil press
    { at: [-6.5, 0.5], r: 6.5, h: 1.9, th: 1, toward: [4, 0.5], sweep: 0.5 },                     // the jars
    { at: [13, 13], r: 10, h: 1.6, th: 4.6, from: 2.0, sweep: 0.5 },                              // under the leaves, looking up
    { at: [9, 6], r: 8.5, h: 2.1, th: 1.3, sweep: 0.5 },                                          // the hay cart
    { at: [0, 0], r: 42, h: 8, th: 3, from: 4.0, sweep: 0.4 },                                    // down the rows
  ], join: "So. You've earned your plot. Now what? You build. First a foundation. Then walls. Then a roof. And you don't stop there. Keep showing up for this world, and your little cottage grows into something the neighbours talk about." },

  { key: 'ruins', name: 'The Old Stones', lines: [
    "Now this is my favourite. The Old Stones. An older temple, lost in the forest. Broken columns, fallen blocks, and ferns growing where the altar used to be.",
    "Nobody alive knows who built it. It was here before Riverbend, before the city, before the road. Somebody stood on this exact spot once and thought, yes. Here.",
    "Look at the columns. Some still standing, some lying where they fell, all of them green with moss. The forest has been politely taking this place back for a very long time.",
    "People leave things here. A flower, a ribbon, a little clay cup. Nobody admits to it. But every morning there's something new on the steps.",
    "I have theories about this place. Several. Most of them are wrong, and one of them I'm keeping to myself until I'm sure. Ask me again next week.",
    "What I do know is this. Somebody built something here, and it lasted. Longer than they did. That's the whole idea of this world, really.",
  ], looks: [
    { at: [0, 0], r: [31, 20], h: [12, 7], th: 3, sweep: 0.5 },
    { at: [0, 0], r: 12.5, h: 1.7, th: 3.6, from: 1.2, sweep: 0.5 },                              // low, the columns above
    { at: [0, 0], r: 9.5, h: 3.2, th: 2.5, from: 3.0, sweep: 0.8 },                               // round the columns
    { at: [2, 2], r: 6.5, h: 1.5, th: 0.7, from: 4.4, sweep: 0.4 },                               // the steps
    { at: [0, 0], r: 15, h: 15, th: 0, from: 0.4, sweep: 0.6 },                                   // from above
    { at: [0, 0], r: [22, 60], h: [8, 52], th: 2, from: 2.2, sweep: 0.5 },                        // rising out of the trees
  ], join: "Because what you build here stays. That's a promise. Miss a night, miss a week, and your home is still standing when you come back. Nothing you earn in this world is ever taken away. Now. Brace yourself for the view." },

  { key: 'crest', name: 'First Sight Hill', lines: [
    "First Sight Hill. Every traveller on this road stops right here. Nobody tells them to. They come over the top, they see that, and their feet just quit.",
    "That's Olympus. The city by the sea. Walls, towers, the temple roof shining in the middle, and the harbour beyond. First time you see it, you go quiet. It's fine. I'll wait.",
    "There are always one or two people resting up here. They'll tell you they're tired from the climb. They're not. They're looking. I've watched hundreds of them do it, and I still love it.",
    "From here the road runs straight down through the farms to the west gate. An hour's walk, if you don't stop. Everybody stops.",
    "Here's what I want you to notice. That city wasn't found. It was built. Wall by wall, roof by roof, by people who turned up, night after night.",
    "And it isn't finished. There are empty plots down there right now, waiting. I know exactly how many. I'm not telling you. I'd rather you came and looked.",
  ], looks: [
    { at: [0, 0], r: [27, 18], h: [6.5, 3.2], th: 1.8, toward: 'from-city', sweep: 0.3 },         // over the brow, towards the city
    { shot: 1 },                                                                                  // the place's long lens on the city
    { at: [3.6, 7.6], r: 6.5, h: 1.9, th: 1.3, toward: 'from-city', sweep: 0.25 },                // the two resting, the city past them
    { at: [0, 0], r: 62, h: 32, th: 2, toward: 'from-city', sweep: 0.2 },                         // the road running down
    { shot: 1 },
    { at: [0, 0], r: [30, 85], h: [10, 62], th: 4, toward: 'from-city', sweep: 0.25 },
  ], join: "Quick recap, because I know some of you just got here. Speak up, and the valley learns your name. Keep your hands busy, and you get noticed. Stand behind this world when it matters, and you get ground to build on. Let's go down." },

  { key: 'city', name: 'Olympus', lines: [
    "Olympus. Through the west gate, under the towers. Nobody at this gate asks where you came from. They ask your name, and then they remember it. That's the custom.",
    "The walls go all the way round. Stone, with a tower at every corner. They've held against every rival that ever came knocking. And trust me, rivals do come knocking.",
    "Right in the middle stands the temple of Zeus. White columns, a great roof, and steps wide enough for the whole city to sit on. On a good evening, the whole city does.",
    "Now the homes, because this is the good part. The small ones, one room and a red roof? Those are cottages. That's where everybody starts. Everybody. Even the show-offs.",
    "Then they grow. A second floor. A porch with columns. A garden wall, a bench, a lantern by the door. Each of those is somebody deciding their home deserved a little more.",
    "And the big ones with the courtyards? Grand villas. Nobody was handed one of those. Every grand villa in this city began as a bare plot and a lot of patience.",
    "Every home here belongs to somebody, and their name goes on it, where the whole city can read it. Imagine that. Your name, on a roof, in a city by the sea.",
    "It isn't only houses. There's a library, a bathhouse, a gymnasium, a council hall, and an amphitheatre, for when people need to be dramatic in public. Which is often.",
    "A bakery, a forge, a café, a fountain in the square. And the aqueduct, which brings all the water in. Nobody ever thanks the aqueduct. I thank the aqueduct.",
    "Down by the water, the lighthouse, and the Colossus, a statue so tall the ships steer by his knees. This is what people make when they build together. And it's still growing.",
  ], looks: [
    { at: [-56, 0], r: [32, 19], h: [5.5, 3.6], th: 4, toward: [-110, 2], sweep: 0.2 },            // the west gate, from the road (the city's own metres: its middle is 0, 0)
    { at: [-56, 30], r: 30, h: 13, th: 6, toward: [-105, 55], sweep: 0.5 },                       // a wall tower
    { at: [0, -44], r: [36, 25], h: 6.5, th: 6.5, toward: [0, 0], sweep: 0.4 },                   // the temple
    { at: [-204, -16], r: 11.5, h: 2.7, th: 1.9, toward: [-204, 2], sweep: 0.6 },                 // a cottage, on the road outside the gate
    { at: [-20, 46], r: 21, h: 4.2, th: 3.6, toward: [-20, 18], sweep: 0.5 },                     // the row of taller homes
    { at: [42, 44], r: [23, 15.5], h: 5.2, th: 4, toward: [28, 18], sweep: 0.5 },                 // the grand villa
    { at: [-12, 46], r: 12.5, h: 2.1, th: 5.2, toward: [-12, 24], sweep: 0.3 },                   // a roof from below
    { at: [34, 24], r: [31, 22], h: 12.5, th: 3, toward: [0, 10], sweep: 0.5 },                   // the amphitheatre
    { at: [0, 4], r: 12.5, h: 3.2, th: 2, from: 1.0, sweep: 0.85 },                               // the fountain
    { at: [72, -44], r: [42, 29], h: 11, th: 12, toward: [18, -30], sweep: 0.4 },                 // the Colossus
  ], join: "And here's the part people miss. The ones who build here don't just get a house. They shape the place. What rises next, which street grows, what this city turns into. The builders decide that. You could be one of them." },

  { key: 'coast', name: 'The Coast', lines: [
    "The coast road, north of the city. Sea on one side, hills on the other, and a wind that will rearrange your hair whether you asked it to or not.",
    "Look back. That's Olympus from the water side. The lighthouse, the harbour wall, the Colossus standing guard. Sailors call it the best sight in the world after a long trip. Sailors are sentimental.",
    "The gulls own this stretch. They circle, they shout, they steal. I once watched one take a whole fish off a moving cart. I was impressed. The fisherman was not.",
    "Nobody lives out here yet. Not one house. Just grass, rock, and the best view in the valley, going completely to waste.",
    "Which, if you think about it, is an opportunity. Somebody is going to be the first to build on this coast. I wonder who.",
  ], looks: [null, null, null, null, null], join: "This world doesn't have edges, by the way. It grows when the people in it grow. More voices, more hands, more builders, and suddenly there's a new street, a new harbour, a whole new town. You're watching it happen." },

  { key: 'harbour', name: 'Thalassa', lines: [
    "Thalassa. The harbour town, a day down the coast. If Olympus is the proud older sister, Thalassa is the younger one who's a lot more fun at parties.",
    "A long stone quay runs along the shore, with three wooden jetties out into the water. Fishing boats tied up at every one, rocking as if they had somewhere better to be.",
    "On the quay there's a crane for the heavy loads, and crates, barrels, and jars of oil, all waiting for a ship. Everything the valley makes leaves through here.",
    "The market is the long hall with the columns. Five stalls in a row. Two of them sell fish, and they are locked in a silent, deadly war over who has the bigger catch.",
    "Every fish caught in Thalassa gets bigger each time the story is told. By the time the news reaches the city, somebody has landed a whale. I keep the real numbers. They're small.",
    "The houses climb the slope behind the quay. Stone and ochre, a blue roof here and there. Every one of them has a view of the water. The builders insisted on that first.",
    "And out in the bay, the trireme. A proper warship, oars and all. It hasn't gone anywhere in years. It doesn't need to. It just sits there and looks important.",
  ], looks: [
    { at: [-20, 0], r: [150, 90], h: [52, 26], th: 3, sweep: 0.5 },                                // at: from the middle of the quay; the sea is to the east (+x)
    { at: [10, 0], r: 16.5, h: 3.2, th: 1, toward: [-12, -14], sweep: 0.5 },                      // a jetty and its boats
    { at: [-1, -22], r: 11.5, h: 3.2, th: 3, toward: [-18, -14], sweep: 0.5 },                    // the crane
    { at: [-10, 26], r: 18.5, h: 2.7, th: 1.5, toward: [8, 26], sweep: 0.4, fov: 44 },            // the row of stalls
    { at: [-10, 15.5], r: 7.5, h: 2.1, th: 1.4, toward: [5, 15], sweep: 0.4 },                    // the two fish stalls
    { at: [-42, 8], r: 42, h: 13, th: 5, toward: [14, 8], sweep: 0.3 },                           // the houses up the slope
    { at: [52, 78], r: [36, 25], h: 10, th: 7, toward: [8, 58], sweep: 0.4, min: 2.5 },           // the trireme
  ], join: "A town like this started with one person and one plot. Then a neighbour. Then a street. That's how you grow here. You begin small, you keep going, and one day there's a whole harbour with your name somewhere in it." },

  { key: 'falls', name: 'The Falls of Zeus', lines: [
    "The Falls of Zeus. This is where the river leaves the high country, and it does not go quietly. Eighty metres, straight down. You can hear it from half the valley.",
    "Yes, it's named after him. Your host. The one whose stream you're sitting in right now. I'd say it went to his head, but honestly? Look at it. I'd name it after myself too.",
    "The mist never clears at the bottom. In the morning it catches the light and the whole gorge turns gold. People walk two hours from the village just to stand in it.",
    "Every drop of water in this world starts here. The ford, the mill wheel, the fields, the fountains in the city. All of it comes over this edge first.",
    "They say that when Zeus is pleased, the falls run louder. I've measured it. I'm not saying it's true. I'm saying my numbers are interesting.",
    "Stand here long enough and you feel very small and very lucky at the same time. That's not a bad way to feel. I recommend it.",
  ], looks: [null, null, null, null, null, null], join: "Zeus started this world. He didn't build it, and he'll tell you that himself. The people in his stream built it. Every voice, every tap, every one who stood behind it. That's who it belongs to." },

  { key: 'sanctuary', name: 'The High Sanctuary', lines: [
    "The High Sanctuary. Above the falls, on the plateau, facing the whole valley. This is the house of Zeus. I'm going to keep my voice down, and you'll notice that's not like me.",
    "The temple stands at the edge, white columns, looking out over everything. From those steps you can see the village, the river, the city, and the sea, all at once.",
    "In front of it, an altar, and four fires that never go out. Somebody climbs up here every single night to feed them. Nobody is asked to. They just do.",
    "A ring of tall cypress trees all the way round, like a wall that grew. Banners in red and blue. And two marble benches, for anyone who made the climb and needs a minute.",
    "And the eagles. Look up. They circle this plateau all day long. They have never landed while I've been watching. And I am always watching.",
    "This is where the big moments are marked. When someone does something this valley will remember, this is where the fire burns higher.",
  ], looks: [
    { at: [0, 0], r: [92, 60], h: [31, 16], th: 6, toward: [70, 0], sweep: 0.4 },
    { at: [-6, 0], r: [25, 17.5], h: 3.2, th: 6.2, toward: [24, 0], sweep: 0.3 },                 // the temple's columns
    { at: [20, 0], r: 9.5, h: 2.3, th: 1.5, toward: [36, 7], sweep: 0.7 },                        // the altar and its fires
    { at: [30, 16], r: 8.5, h: 1.9, th: 1, toward: [18, 4], sweep: 0.5 },                         // a bench, banners, the cypress ring
    { at: [0, 0], r: 72, h: 3, th: 56, from: 0.5, sweep: 0.3, fov: 50 },                          // up, at the eagles
    { at: [14, -10], r: 5.5, h: 1.9, th: 1.5, toward: [24, -3], sweep: 0.6 },                     // one fire, close
  ], join: "He sees all of it from up here, you know. Who talks. Who stays. Who comes back. Who stands behind this place. You don't have to be loud about it. He notices. And so do I." },

  { key: 'mountains', name: 'The High Country', lines: [
    "The High Country. Beyond the falls, the mountains. Snow on top, cloud round the middle, and nobody at all for as far as you can see.",
    "The river is born somewhere up here. Nobody has found exactly where. Three people have gone looking. All three came back with a different answer, and a cold.",
    "There are no roads up here. No houses. No names on any map. Just rock, and wind, and a sky that's a little too big.",
    "And that's what I love about it. All of this is still unwritten. Whatever gets built up here, it'll be because somebody in this stream made it happen.",
    "So that's the valley. A village, a mill, a river, a city by the sea, and mountains nobody has claimed yet. And it's only ever as big as the people in it.",
  ], looks: [null, null, null, null, null], join: "That's the tour. If you just arrived, here's all you need. Talk, and the valley learns your name. Tap, and you get noticed. Stand behind this world, and you earn a plot, build a home, and watch it grow. Shall we go round again? Back to Riverbend." },
];
// every recording: its file and its words, in the order they are heard
// The places whose close shots have been looked at in stills (assets/looksheet.mjs) and put right. A place not listed here keeps its own
// shots until its close shots have been checked: a camera pointed at the wrong thing is worse than a general view.
export const LOOKS_CHECKED = ['village', 'mill', 'ford'];
export const CLIPS = TOUR.flatMap((p) => [...p.lines.map((text, i) => ({ file: `${p.key}-${String(i + 1).padStart(2, '0')}`, text })), { file: `${p.key}-join`, text: p.join }]);
