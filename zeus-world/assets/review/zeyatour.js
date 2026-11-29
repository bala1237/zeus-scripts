// Zeya's tour of Zeus World (ZW-072): what she says at each place, and what she says on the way to the next one.
// This file is the script. The recordings are made from it by assets/zeyarecord.mjs, one file a line:
//   public/zeya/tour/<key>-01.mp3 …  the lines at a place, in order       public/zeya/tour/<key>-join.mp3  said during the flight onwards
// `key` is the place's key in cinecam.js (PLACE). The order here is the order of the tour; after the last place it starts again.
// Rules the words keep (the owner's, and the constitution's): never the word "gift"; no amounts; nobody ranked by what they gave;
// nothing is given for arriving, a place is earned: the five who speak most, the five who tap most, and a plot for those who stand
// behind the world; then build, and grow. What stands at a place is described as it is built in worldplaces.js.
export const TOUR = [
  { key: 'village', name: 'Riverbend', lines: [
    "Welcome to Zeus World. I'm Zeya, and I'll be your guide, your gossip, and occasionally your bad influence. This is Riverbend, the village where every road in the valley begins.",
    "See the square? Paved by hand, one stone at a time. In the middle, the well. Everybody in Riverbend meets at that well twice a day, and nobody ever leaves with just water.",
    "Four stalls round the square. Fruit, cloth, fish, and pottery. The fish seller and the cloth seller have not spoken since the incident. I am not allowed to tell you about the incident.",
    "Those houses with the porches? Stone walls, terracotta roofs, columns out front. Every one of them started as an empty patch of ground and somebody's stubborn idea.",
    "Down the east road you'll find the forge and the bakery, side by side. The smith gets warm bread. The baker gets sharp knives. That is what we call a good neighbourhood.",
    "On the west side, the potter and the olive press. And at the top of the square, the long hall with the columns, where the village argues about everything and agrees on lunch.",
    "There's a shrine, an altar, lanterns, and two marble benches for people who like to sit and judge. Honestly? Those are my people. Riverbend. Small, loud, and exactly where you'd want to start.",
  ], join: "Now, how do you get in on this? You don't sign up. You earn it. Start by talking. The five loudest voices in the chat tonight, the valley learns their names. Simple as that. Come on. I'll show you the mill." },

  { key: 'mill', name: 'The Mill', lines: [
    "This is the mill, tucked on the river just behind the village. That big wooden wheel has been turning since before anyone here can remember, and it has no plans to stop.",
    "The river pushes the wheel. The wheel turns the stone. The stone grinds the grain. And the miller stands there taking all the credit. It's a beautiful system.",
    "Look at it, sitting right at the water's edge. Timber walls, and a little lamp by the door. At night that lamp is the only light on this whole stretch of river.",
    "Every loaf in Riverbend starts right here. The baker says her bread is the best in the valley. The miller says it's his flour. They've had that argument for years, and both of them are right.",
    "There's a little jetty just downstream, and somebody is always fishing off the end of it and catching absolutely nothing. I've been keeping count. It's nothing.",
    "I love this spot. It's the sound. Water, wood, and one man humming badly. If you ever get a home in this world, you'll want it within earshot of this wheel.",
  ], join: "And you can get a home here. Really. Keep your hands busy. Tap, tap, tap. The five busiest pairs of hands in this stream get noticed, every single night. This valley was built by busy hands. Onwards, to the ford." },

  { key: 'ford', name: 'The Old Ford', lines: [
    "The Old Ford. This is where the road walks straight into the river and comes out the other side, slightly embarrassed. No bridge. There never has been.",
    "There's a rule here. Shoes off. Nobody wrote it down, nobody enforces it, and in all my watching, not one single person has broken it. I find that deeply suspicious.",
    "The water is shallow, clear, and cold enough to make you say words your mother wouldn't like. It comes all the way down from the Falls of Zeus, high up in the west.",
    "Travellers stop here to rest. See the camp by the road? Two logs and a fire. That fire is never quite out. Somebody always adds a stick before they leave.",
    "Follow the river that way and it runs through the forest, past the mill, and down to the sea. Follow the road, and you reach the city. Everybody has to choose.",
    "I like the ford because it slows people down. You can't rush a river. You roll up your robe, you step in, and for one whole minute, you are not in a hurry.",
  ], join: "Speaking of taking your time. Nobody here got a home on their first day. You show up, you speak up, you come back. That's how a stranger becomes a familiar name. And I never forget a name. Up the hill we go." },

  { key: 'hills', name: "The Shepherds' Hill", lines: [
    "The Shepherds' Hill. A stone hut, a thatched roof, and a thin line of smoke from the hearth. Population: one shepherd, one dog, and a great many opinions with wool on.",
    "Let's be clear about who is in charge here. It's the dog. The shepherd thinks it's him. The sheep know it's the dog. I've looked into it, and I side with the sheep.",
    "The hut is built from stones off this very hill, stacked dry, no mortar. The roof is thatch. It leaks in exactly one place, and the shepherd has put his bed everywhere except there.",
    "From up here you can see the whole valley laid out. The village behind us, the river, the fields, and far off, the walls of the city catching the light.",
    "The flock wanders, the dog circles, the shepherd counts. He gets a different number every time. Nobody's worried. The dog knows the real one.",
    "It's quiet up here. Proper quiet. No market, no arguments about flour. If the city is where you go to be seen, this is where you go to breathe.",
  ], join: "Not everybody wants the big house in the city, you know. Some people want a hut on a hill. That's the point of this place. When you earn your ground here, what you build on it is yours to choose." },

  { key: 'farm', name: 'A Farm in the Fields', lines: [
    "A farm in the fields. A stone house with a pergola out front, a barn, and a pen held together by twelve lengths of fence and a great deal of optimism.",
    "See the haystacks? Stacked by hand, and gold as honey. Every one of those is a winter of dinners for the oxen, who have never once said thank you.",
    "The barn's the big one with the wide doors and the lamp. Tools on one side, animals on the other, and a cat somewhere in the roof who believes she owns the place.",
    "The neighbours down the lane keep bees. Wicker hives with little roofs. They say the bees are perfectly calm. They've also been stung four times this week. I count things. It's what I do.",
    "That cart will be loaded by morning and on the road to the city by noon. Everything the city eats starts on a farm like this one. They'd like the city to remember that.",
    "Under the pergola, in the shade. That's where the day ends. Bread, olives, and a long look at a field you ploughed yourself. I'm told nothing beats it.",
  ], join: "Here's something I love about this world. The ones who truly stand behind it, the ones who lift the whole room when it counts, Zeus gives them ground. A real plot, with their name on it. And then the fun starts." },

  { key: 'grove', name: 'The Olive Grove', lines: [
    "The Olive Grove. Sixty old trees in crooked rows, every one of them older than the city and twice as stubborn. Nobody planted them in straight lines, and nobody dares fix it now.",
    "In the middle sits the oil press. Stone and timber, worked by hand. The olives go in, everybody leans on the beam, and out comes the best thing you will ever put on bread.",
    "Those tall clay jars are amphorae. Each one holds a season of oil. They're sealed, stamped, and carted off to the city, where it's all gone before the cart has even stopped.",
    "The leaves are silver on one side and green on the other. When the wind comes through, the whole grove flickers. I could watch it all day. I have, actually.",
    "There's a hay cart parked in the shade, and a little hut at the far end for whoever's turn it is to guard the harvest. They always fall asleep. The olives have never minded.",
    "They say an olive tree planted today feeds your grandchildren. The people who made this place were thinking a long way ahead. I respect that enormously.",
  ], join: "So. You've earned your plot. Now what? You build. First a foundation. Then walls. Then a roof. And you don't stop there. Keep showing up for this world, and your little cottage grows into something the neighbours talk about." },

  { key: 'ruins', name: 'The Old Stones', lines: [
    "Now this is my favourite. The Old Stones. An older temple, lost in the forest. Broken columns, fallen blocks, and ferns growing where the altar used to be.",
    "Nobody alive knows who built it. It was here before Riverbend, before the city, before the road. Somebody stood on this exact spot once and thought, yes. Here.",
    "Look at the columns. Some still standing, some lying where they fell, all of them green with moss. The forest has been politely taking this place back for a very long time.",
    "People leave things here. A flower, a ribbon, a little clay cup. Nobody admits to it. But every morning there's something new on the steps.",
    "I have theories about this place. Several. Most of them are wrong, and one of them I'm keeping to myself until I'm sure. Ask me again next week.",
    "What I do know is this. Somebody built something here, and it lasted. Longer than they did. That's the whole idea of this world, really.",
  ], join: "Because what you build here stays. That's a promise. Miss a night, miss a week, and your home is still standing when you come back. Nothing you earn in this world is ever taken away. Now. Brace yourself for the view." },

  { key: 'crest', name: 'First Sight Hill', lines: [
    "First Sight Hill. Every traveller on this road stops right here. Nobody tells them to. They come over the top, they see that, and their feet just quit.",
    "That's Olympus. The city by the sea. Walls, towers, the temple roof shining in the middle, and the harbour beyond. First time you see it, you go quiet. It's fine. I'll wait.",
    "There are always one or two people resting up here. They'll tell you they're tired from the climb. They're not. They're looking. I've watched hundreds of them do it, and I still love it.",
    "From here the road runs straight down through the farms to the west gate. An hour's walk, if you don't stop. Everybody stops.",
    "Here's what I want you to notice. That city wasn't found. It was built. Wall by wall, roof by roof, by people who turned up, night after night.",
    "And it isn't finished. There are empty plots down there right now, waiting. I know exactly how many. I'm not telling you. I'd rather you came and looked.",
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
  ], join: "And here's the part people miss. The ones who build here don't just get a house. They shape the place. What rises next, which street grows, what this city turns into. The builders decide that. You could be one of them." },

  { key: 'coast', name: 'The Coast', lines: [
    "The coast road, north of the city. Sea on one side, hills on the other, and a wind that will rearrange your hair whether you asked it to or not.",
    "Look back. That's Olympus from the water side. The lighthouse, the harbour wall, the Colossus standing guard. Sailors call it the best sight in the world after a long trip. Sailors are sentimental.",
    "The gulls own this stretch. They circle, they shout, they steal. I once watched one take a whole fish off a moving cart. I was impressed. The fisherman was not.",
    "Nobody lives out here yet. Not one house. Just grass, rock, and the best view in the valley, going completely to waste.",
    "Which, if you think about it, is an opportunity. Somebody is going to be the first to build on this coast. I wonder who.",
  ], join: "This world doesn't have edges, by the way. It grows when the people in it grow. More voices, more hands, more builders, and suddenly there's a new street, a new harbour, a whole new town. You're watching it happen." },

  { key: 'harbour', name: 'Thalassa', lines: [
    "Thalassa. The harbour town, a day down the coast. If Olympus is the proud older sister, Thalassa is the younger one who's a lot more fun at parties.",
    "A long stone quay runs along the shore, with three wooden jetties out into the water. Fishing boats tied up at every one, rocking as if they had somewhere better to be.",
    "On the quay there's a crane for the heavy loads, and crates, barrels, and jars of oil, all waiting for a ship. Everything the valley makes leaves through here.",
    "The market is the long hall with the columns. Five stalls in a row. Two of them sell fish, and they are locked in a silent, deadly war over who has the bigger catch.",
    "Every fish caught in Thalassa gets bigger each time the story is told. By the time the news reaches the city, somebody has landed a whale. I keep the real numbers. They're small.",
    "The houses climb the slope behind the quay. Stone and ochre, a blue roof here and there. Every one of them has a view of the water. The builders insisted on that first.",
    "And out in the bay, the trireme. A proper warship, oars and all. It hasn't gone anywhere in years. It doesn't need to. It just sits there and looks important.",
  ], join: "A town like this started with one person and one plot. Then a neighbour. Then a street. That's how you grow here. You begin small, you keep going, and one day there's a whole harbour with your name somewhere in it." },

  { key: 'falls', name: 'The Falls of Zeus', lines: [
    "The Falls of Zeus. This is where the river leaves the high country, and it does not go quietly. Eighty metres, straight down. You can hear it from half the valley.",
    "Yes, it's named after him. Your host. The one whose stream you're sitting in right now. I'd say it went to his head, but honestly? Look at it. I'd name it after myself too.",
    "The mist never clears at the bottom. In the morning it catches the light and the whole gorge turns gold. People walk two hours from the village just to stand in it.",
    "Every drop of water in this world starts here. The ford, the mill wheel, the fields, the fountains in the city. All of it comes over this edge first.",
    "They say that when Zeus is pleased, the falls run louder. I've measured it. I'm not saying it's true. I'm saying my numbers are interesting.",
    "Stand here long enough and you feel very small and very lucky at the same time. That's not a bad way to feel. I recommend it.",
  ], join: "Zeus started this world. He didn't build it, and he'll tell you that himself. The people in his stream built it. Every voice, every tap, every one who stood behind it. That's who it belongs to." },

  { key: 'sanctuary', name: 'The High Sanctuary', lines: [
    "The High Sanctuary. Above the falls, on the plateau, facing the whole valley. This is the house of Zeus. I'm going to keep my voice down, and you'll notice that's not like me.",
    "The temple stands at the edge, white columns, looking out over everything. From those steps you can see the village, the river, the city, and the sea, all at once.",
    "In front of it, an altar, and four fires that never go out. Somebody climbs up here every single night to feed them. Nobody is asked to. They just do.",
    "A ring of tall cypress trees all the way round, like a wall that grew. Banners in red and blue. And two marble benches, for anyone who made the climb and needs a minute.",
    "And the eagles. Look up. They circle this plateau all day long. They have never landed while I've been watching. And I am always watching.",
    "This is where the big moments are marked. When someone does something this valley will remember, this is where the fire burns higher.",
  ], join: "He sees all of it from up here, you know. Who talks. Who stays. Who comes back. Who stands behind this place. You don't have to be loud about it. He notices. And so do I." },

  { key: 'mountains', name: 'The High Country', lines: [
    "The High Country. Beyond the falls, the mountains. Snow on top, cloud round the middle, and nobody at all for as far as you can see.",
    "The river is born somewhere up here. Nobody has found exactly where. Three people have gone looking. All three came back with a different answer, and a cold.",
    "There are no roads up here. No houses. No names on any map. Just rock, and wind, and a sky that's a little too big.",
    "And that's what I love about it. All of this is still unwritten. Whatever gets built up here, it'll be because somebody in this stream made it happen.",
    "So that's the valley. A village, a mill, a river, a city by the sea, and mountains nobody has claimed yet. And it's only ever as big as the people in it.",
  ], join: "That's the tour. If you just arrived, here's all you need. Talk, and the valley learns your name. Tap, and you get noticed. Stand behind this world, and you earn a plot, build a home, and watch it grow. Shall we go round again? Back to Riverbend." },
];
// every recording: its file and its words, in the order they are heard
export const CLIPS = TOUR.flatMap((p) => [...p.lines.map((text, i) => ({ file: `${p.key}-${String(i + 1).padStart(2, '0')}`, text })), { file: `${p.key}-join`, text: p.join }]);
