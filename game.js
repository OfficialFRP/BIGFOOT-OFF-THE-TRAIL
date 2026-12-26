'use strict';

const parks = [
  { name: 'Shenandoah', title: 'The Blurry Photograph', size: 6, danger: 4, allies: ['bigfoot'],
    story: 'Ranger Mary radios in a blurry trail-camera photo. Two sets of suspicious footprints cross the mud. The smaller ones are fresh. Your family came through here.',
    aid: 'Follow the smaller tracks', end: 'You slip past the trailhead. The small prints lead toward the next park.' },
  { name: 'Big Bend', title: 'Tracks in the Arroyo', size: 7, danger: 7, allies: ['chupacabra'],
    story: 'Mary follows suspicious footprints into the wash. The Chupacabra drags a branch across your tracks and taps a safe piece of ground with one claw.',
    aid: 'Take the Chupacabra’s shortcut', end: 'As the rangers search the wash, your new friend sends you toward a moth-wing mark on a canyon wall.',
    terrain: [1, 2, 12, 19, 26], obstacle: 'cliff' },
  { name: 'Great Smoky Mountains', title: 'Red Eyes in the Mist', size: 7, danger: 8, allies: ['mothman'],
    story: 'Suspicious footprints disappear at the creek. Above the fog, Mothman flashes his red eyes twice, showing you which bank the ranger patrol skipped.',
    aid: 'Follow Mothman’s signal', end: 'On the far bank, small prints appear again. One of your family left a pinecone pointing west.',
    terrain: [1, 8, 15, 29, 36, 43], obstacle: 'creek' },
  { name: 'Yellowstone', title: 'Footprints in the Steam', size: 8, danger: 11, allies: ['wendigo'],
    story: 'The rangers find suspicious footprints that end at the steaming flats. A Wendigo steps out of the snow and brushes frost from a safe boardwalk plank.',
    aid: 'Follow the Wendigo’s boardwalk', end: 'You cross the steam as Mary calls her team toward the coast.',
    terrain: [3, 4, 12, 20, 44, 52, 60], obstacle: 'hot spring' },
  { name: 'Olympic', title: 'The Whirlpool Coast', size: 8, danger: 12, allies: ['nessie', 'kraken', 'siren'],
    story: 'Suspicious footprints stop at the tide line. The Loch Ness Monster ferries you through the breakers, the Kraken holds a whirlpool open, and the sirens sing whenever a safe rock rises above the water.',
    aid: 'Follow the sirens through the whirlpool', end: 'The Kraken lowers you onto dry ground. Your family left fresh footprints above the high tide line.',
    terrain: [9, 10, 13, 14, 17, 22, 41, 46, 49, 50, 53, 54], obstacle: 'whirlpool', tide: true },
  { name: 'Mount Rainier', title: 'The Crop Circle Signal', size: 8, danger: 14, allies: ['alien', 'bigfoot'],
    story: 'Suspicious footprints run into a field of crop circles below Rainier. Green aliens descend in UFOs. Their circles mark safe ground, and they shine a beam down the route your family took.',
    aid: 'Read the aliens’ crop circles', end: 'Mary lowers her radio when she sees the little footprints beside yours. She sends her team back down the mountain. You follow those tracks into the trees, and your family is there.' ,
    crop: [10, 13, 18, 21, 42, 45] }
];

const $ = id => document.getElementById(id);
let mode = 'story';
const difficultyModes = { easy: -2, medium: 0, hard: 4 };
const difficultyControl = $('difficulty');
try {
  const savedDifficulty = localStorage.getItem('bigfoot-difficulty');
  if (Object.hasOwn(difficultyModes, savedDifficulty)) difficultyControl.value = savedDifficulty;
} catch {}
difficultyControl.addEventListener('change', () => {
  try { localStorage.setItem('bigfoot-difficulty', difficultyControl.value); } catch {}
});
const skins = [
  { id: 'bigfoot', name: 'Bigfoot', requirement: 'Available from the start' },
  { id: 'snowman', name: 'Abominable Snowman', achievement: 'snow', requirement: 'Clear Yellowstone in Story Mode' },
  { id: 'skunkape', name: 'Skunk Ape', achievement: 'tide', requirement: 'Clear Olympic in Story Mode' }
];
const achievements = [
  { id: 'first', name: 'First Footprints', requirement: 'Clear your first Story chapter', earns: () => mode === 'story' },
  { id: 'unseen', name: 'Gone Without a Trace', requirement: 'Clear a board without a sighting', earns: () => hits === 0 },
  { id: 'friends', name: 'A Little Help', requirement: 'Clear a board after using an ally hint', earns: () => revealsLeft < revealLimit },
  { id: 'snow', name: 'Snow Tracks', requirement: 'Clear Yellowstone in Story Mode', earns: () => mode === 'story' && stage === 3 },
  { id: 'tide', name: 'Swamp Stomper', requirement: 'Clear Olympic in Story Mode', earns: () => mode === 'story' && stage === 4 },
  { id: 'home', name: 'Home at Last', requirement: 'Finish Story Mode', earns: () => mode === 'story' && stage === parks.length - 1 },
  { id: 'wanderer', name: 'Weekend Wanderer', requirement: 'Clear three different parks in Free Play', earns: save => save.freeParks.length >= 3 },
  { id: 'weekender', name: 'Trail Day', requirement: 'Clear your first Free Play board', earns: () => mode === 'free' },
  { id: 'tour', name: 'Park Passport', requirement: 'Clear all six parks in Free Play', earns: save => save.freeParks.length === parks.length },
  { id: 'desert', name: 'Desert Footprints', requirement: 'Clear Big Bend in Story Mode', earns: () => mode === 'story' && stage === 1 },
  { id: 'creek', name: 'Across the Creek', requirement: 'Clear the Great Smoky Mountains in Story Mode', earns: () => mode === 'story' && stage === 2 },
  { id: 'quick', name: 'Quick on Your Feet', requirement: 'Clear a board in under one minute', earns: (save, seconds) => seconds < 60 },
  { id: 'independent', name: 'Trust Your Tracks', requirement: 'Clear a board without a safe reveal', earns: () => revealsLeft === revealLimit },
  { id: 'comeback', name: 'Close Call', requirement: 'Clear a board after triggering two traps', earns: () => hits === 2 },
  { id: 'all-hints', name: 'Good Company', requirement: 'Use all three safe reveals and clear the board', earns: () => revealsLeft === 0 }
];

const saveKey = 'bigfoot-save-files-v1';
const emptySave = () => ({ name: '', unlocked: 0, storyParks: [], freeParks: [], achievements: [], skin: 'bigfoot', bestTimes: {} });
const files = Array(3).fill(null);
try {
  const stored = JSON.parse(localStorage.getItem(saveKey));
  if (Array.isArray(stored)) {
    for (let index = 0; index < files.length; index++) {
      if (stored[index]) files[index] = { ...emptySave(), ...stored[index] };
    }
  } else {
    const legacy = Number(localStorage.getItem('bigfoot-chapter'));
    if (Number.isInteger(legacy) && legacy > 0) {
      const unlocked = Math.min(legacy, parks.length - 1);
      const earned = ['first'];
      if (unlocked > 3) earned.push('snow');
      if (unlocked > 4) earned.push('tide');
      files[0] = {
        ...emptySave(), unlocked, achievements: earned,
        storyParks: Array.from({ length: unlocked }, (_, index) => index)
      };
    }
  }
} catch {}

let slot = -1;
const currentSave = () => files[slot];
const privilegedSave = () => ['KING JAK', 'QUEEN MARY'].includes(currentSave()?.name?.trim().toUpperCase());
const hasAchievement = id => privilegedSave() || currentSave().achievements.includes(id);
const storyUnlocked = index => privilegedSave() || index <= currentSave().unlocked;
function canEnter(index) {
  if (mode === 'story' || privilegedSave()) return storyUnlocked(index);
  const save = currentSave();
  const current = save.currentStoryPark ?? save.unlocked;
  return save.storyParks.includes(index) || index === (storyUnlocked(current) ? current : save.unlocked);
}
function persist() {
  try { localStorage.setItem(saveKey, JSON.stringify(files)); } catch {}
}

function showSaves() {
  $('slots').replaceChildren(...files.map((save, index) => {
    const form = document.createElement('form');
    const label = document.createElement('label');
    const input = document.createElement('input');
    const button = document.createElement('button');
    const detail = document.createElement('small');
    const fallback = `Save ${index + 1}`;
    input.id = `save-name-${index + 1}`;
    input.maxLength = 24;
    input.value = save?.name ?? '';
    input.placeholder = fallback;
    input.autocomplete = 'off';
    label.htmlFor = input.id;
    label.textContent = `${fallback} name`;
    detail.textContent = save
      ? `${save.storyParks.length} of ${parks.length} chapters cleared · ${save.achievements.length} achievements`
      : 'Empty file';
    button.textContent = save ? 'Load' : 'Start';
    button.autofocus = index === Math.max(0, slot);
    button.setAttribute('aria-label', `${button.textContent} ${fallback}`);
    form.append(label, input, button, detail);
    form.onsubmit = event => {
      event.preventDefault();
      slot = index;
      files[index] ??= emptySave();
      files[index].name = input.value.trim();
      persist();
      $('save-switch').textContent = files[index].name || fallback;
      $('saves').close();
      home();
    };
    return form;
  }));
  $('save-x').hidden = slot < 0;
  $('save-home').hidden = slot < 0;
  $('save-resume').hidden = slot < 0;
  $('saves').showModal();
}

const speakers = {
  bigfoot: 'Bigfoot', ranger: 'Ranger Mary', chupacabra: 'Chupacabra',
  mothman: 'Mothman', wendigo: 'Wendigo', nessie: 'Nessie', kraken: 'Kraken',
  siren: 'Siren', alien: 'Green Alien', cub: 'Little Foot'
};

const floodPages = {
  flood: [
    ['Ranger Mary', 'Base, close the trail. Water’s over the bridge!', 'Mary radios from the footbridge as rain pounds the swollen creek.'],
    ['Ranger Mary', 'The bridge is breaking up!', 'The flood tears the center span free and Mary loses her footing.'],
    ['Ranger Mary', 'Help! The current’s too strong!', 'The current sweeps Mary downstream as Pip clings to her.'],
    ['Bigfoot', 'Hold on, Ranger! I see you!', 'Bigfoot spots Mary in the rapids and rushes toward the bank.']
  ],
  rescue: [
    ['Bigfoot', 'Reach up! I’m right here.', 'Bigfoot braces against a tree and reaches down to Mary.'],
    ['Ranger Mary', 'I’ve got your hand!', 'Their hands clasp above the rushing water.'],
    ['Ranger Mary', 'We’re on dry ground. Pip, are you okay?', 'Mary is safely on the grassy bank beside Bigfoot, with Pip at her shoulder.'],
    ['Ranger Mary', 'I thought I was gone. Thank you. I’m Mary.', 'Mary catches her breath on dry ground while Pip peeks out at her shoulder.']
  ],
  tracks: [
    ['Ranger Mary', 'The whole bridge is gone. We’ll take the ridge trail.', 'In the morning, Mary and Bigfoot look back at the missing bridge span.'],
    ['Bigfoot', 'Little Foot’s tracks! My family was across the creek.', 'Bigfoot points out small tracks and a bent fern above the flood line.'],
    ['Ranger Mary', 'You saved me. I’ll help you find your family.', 'Mary and Pip stand beside Bigfoot as the rain clears.'],
    ['Bigfoot', 'Look, a bent fern, Littlefoot wants us to follow.', 'The three friends follow the higher forest trail into dawn.']
  ]
};

const prologue = [
  ['comic-cover', 'Bigfoot: Off the Trail', 'cover', -1],
  ['comic-page', 'The Shenandoah Washout', 'flood', -1],
  ['comic-page', 'A Hand in the Flood', 'rescue', -1],
  ['comic-page', 'Tracks Above the Water', 'tracks', -1]
];

const scenes = [
  {
    arrival: [
      ['ranger', 'Base, the bridge is gone. Keep the trail closed. We’re following tracks on the ridge.', 'field-radio'],
      ['bigfoot', 'Little Foot’s tracks are still fresh. They must have found higher ground.', 'concern'],
      ['ranger', 'I’ll keep an eye out for tracks and have Pip scan the area from the trees.', 'look-up'],
      ['bigfoot', 'Another bent fern. Little Foot only leaves those where the trail splits.', 'hopeful'],
      ['bigfoot', 'It points south. Pip has spotted another one!', 'hopeful']
    ],
    departure: [
      ['ranger', 'Pip tucked a fern tip into her nest once. I think she knows just how clever your cub is.'],
      ['bigfoot', 'Little Foot will want to thank her. Does Pip like acorns?'],
      ['bigfoot', 'Two bent ferns and a trail of muddy toes. Little Foot knew I’d come looking.', 'hopeful'],
      ['ranger', 'The smaller tracks are still fresh. We’ll pick up the search at the next trailhead.', 'look-up'],
      ['bigfoot', 'If my family reaches the old meeting grove, they’ll wait there as long as they can.', 'concern']
    ]
  },
  {
    arrival: [
      ['chupacabra', 'You leave suspicious footprints everywhere. Has anyone ever offered you shoes?', 'look-up'],
      ['bigfoot', 'Once. They offered me the boxes. Did another set of feet like mine come through?', 'concern'],
      ['chupacabra', 'Half your size, twice your speed! Your cub told me to send you to my friend with wings.', 'look-up'],
      ['chupacabra', 'I saw your family catch up with your cub on the ridge. They’re looking for the old meeting grove.'],
      ['bigfoot', 'Show me which way. I’ll help you erase the tracks as we go.', 'resolve']
    ],
    departure: [
      ['bigfoot', 'Were they scared to cross the canyon?'],
      ['chupacabra', 'A little. I told them how brave you can be even when your knees shake.', 'gesture'],
      ['chupacabra', 'That moth-wing mark on the canyon wall means the Smokies. My friend will be watching the creek.'],
      ['bigfoot', 'Thanks for keeping a secret bigger than your whole canyon.', 'relieved'],
      ['chupacabra', 'Go on. I’ll sweep the last prints away before the next hikers come through.']
    ]
  },
  {
    arrival: [
      ['bigfoot', 'The suspicious footprints stop at the creek. Can you see across?', 'concern'],
      ['mothman', 'I flew the creek twice. The little one crossed before the water rose.', 'watch'],
      ['mothman', 'The whole family made it. Little Foot stuck close to Mom when the creek got loud.', 'watchful'],
      ['bigfoot', 'I can’t follow those prints underwater. I need another way.', 'concern'],
      ['mothman', 'Two flashes means the bank is clear. Three means I blinked by mistake.', 'creek-guide']
    ],
    departure: [
      ['bigfoot', 'Can you fly in all this fog?', 'listen-close'],
      ['mothman', 'I can hear the creek below me. Follow my voice and we’ll both find the bank.', 'gesture'],
      ['mothman', 'Someone left you a pinecone on the far bank. It points west.', 'creek-guide'],
      ['bigfoot', 'That’s how my kid leaves directions. West it is.', 'creek-relief'],
      ['ranger', 'I’ll put up a washout sign behind you. That should give your family time to get farther west.', 'field-radio']
    ]
  },
  {
    arrival: [
      ['wendigo', 'Stay on the boards. The ground can look solid even when there’s hot water underneath.', 'folded'],
      ['bigfoot', 'I can barely see my toes. How did Little Foot find the way?', 'concern'],
      ['wendigo', 'I walked beside your cub. Give me your hand and wait for the steam to thin.', 'trail-guide'],
      ['wendigo', 'Your family crossed one plank at a time. Little Foot counted out loud so nobody fell behind.', 'guide'],
      ['bigfoot', 'Lead on. If I grab your hand, pretend it was for balance.', 'hopeful']
    ],
    departure: [
      ['bigfoot', 'Did Little Foot get scared when the steam hid the trail?'],
      ['wendigo', 'We counted our steps together. By ten, your cub was laughing.'],
      ['wendigo', 'The boardwalk is clear. At the coast, call for Nessie. Little Foot asked her to wait for you.', 'trail-guide'],
      ['ranger', 'Base, both sets of prints are headed toward the coast. Get those boats out of the shallows.', 'field-radio'],
      ['bigfoot', 'Thanks, Mary. Little Foot hates the sound of boat motors.', 'hopeful']
    ]
  },
  {
    arrival: [
      ['bigfoot', 'Suspicious footprints stop at the tide line. Anyone here know how to swim?', 'concern'],
      ['nessie', 'Hop on. I ferried the little one through here yesterday.'],
      ['nessie', 'Your family waited on the far shore until I brought everyone across. We’ll get you there too.'],
      ['kraken', 'See that big whirlpool? I’ll hold the water back. When I call out, paddle!', 'watch'],
      ['siren', 'Each time I sing, look for a rock above the water. The waves can hide the next step.'],
      ['bigfoot', 'A piggyback, a lookout, and a choir. I’m never traveling alone again.', 'hopeful']
    ],
    departure: [
      ['nessie', 'Hold on tight! The waves get bumpy here.', 'gesture'],
      ['bigfoot', 'My knees are bouncing higher than the waves!'],
      ['kraken', 'Dry land. You can let go of my tentacle now.', 'guide'],
      ['bigfoot', 'Look! Little footprints above the tide, and a light over the ridge.', 'hopeful'],
      ['siren', 'That light swept back when it saw your tracks. I think someone up there wants you to follow.'],
      ['bigfoot', 'Our meeting grove is beyond that ridge. The storm changed the trail. Let’s see what the light can show us.', 'hopeful']
    ]
  },
  {
    arrival: [
      ['alien', 'I followed your family’s footprints from my saucer. When the bridge washed out, I pointed them toward the grove.'],
      ['bigfoot', 'That was your light over the ridge! Can you show me where they crossed?', 'concern'],
      ['alien', 'I flew low to spot the traps. Every circle marks safe ground. Follow them to the big cedar.'],
      ['cub', 'Dad! I’m by the big cedar. Follow the circles the saucer made!', 'curious'],
      ['cub', 'Everyone’s here! We’ve been taking turns watching for you from the high branches.', 'joy'],
      ['ranger', 'Stay by the cedar, Little Foot. Your dad will be there in a minute.', 'reassure']
    ],
    departure: [
      ['ranger', 'Base, the family is together. We’ll pick up the traps and give them some room.', 'field-radio'],
      ['ranger', 'Roger that, Ranger Mary. This is Special Agent Reed. We’ll send a team to extract you as soon as he’s safe.', 'radio-reply'],
      ['alien', 'The trail from the grove to your den is clear. I’ll light the way from above.'],
      ['bigfoot', 'You got us to the same patch of woods. Thanks for bringing our family home.', 'hopeful'],
      ['cub', 'I saved you a seat by the fire.'],
      ['bigfoot', 'Save the spot beside you. I want to hear what you saw from up in that tree.'],
      ['cub', 'I left prints all the way here. I got pretty good at making the muddy ones.', 'joy'],
      ['bigfoot', 'You sure did. Next time we’ll leave prints side by side.', 'relieved'],
      ['cub', 'Can we go home now? I’m starving.', 'joy'],
      ['ranger', 'Your ride home is waiting. Pip and I will come visit when the creek goes down.', 'farewell']
    ]
  }
];

const parkTransitions = [
  'Fresh footprints lead away from the washed-out bridge.',
  'Little Foot’s trail bends south from Shenandoah into a sandstone canyon.',
  'A moth-wing mark points out of Big Bend toward a creek in the mist.',
  'Little Foot’s pinecone points west, where steam rises above a wooden trail.',
  'The Wendigo’s boardwalk leads out of the steam. At the coast, Nessie is waiting.',
  'Beyond the tide line, a light guides Bigfoot toward the mountain.',
];

function parkTransition(index) {
  return ['park-title', parkTransitions[index], null, index];
}

const cryptids = [
  ['bigfoot', 'Bigfoot', 'North American folklore describes a large, hairy figure that walks upright. The modern Sasquatch legend is closely associated with the Pacific Northwest and stories of oversized tracks.', 'https://www.si.edu/sidedoor/ep-7-seriously-seeking-sasquatch'],
  ['chupacabra', 'Chupacabra', 'The modern goat-sucker legend spread from Puerto Rico in 1995 after reports of a strange creature and mysterious livestock deaths.', 'https://www.mcgill.ca/oss/article/critical-thinking-history/mythical-creature-known-chupacabra-walked-out-movie'],
  ['mothman', 'Mothman', 'Reports of a winged figure around Point Pleasant, West Virginia, began in 1966 and became a local legend.', 'https://wvencyclopedia.org/entries/1369'],
  ['wendigo', 'Wendigo', 'A figure in the storytelling traditions of several Algonquian-speaking peoples, often associated with hunger and the dangers of greed. The game depicts an original dark forest spirit.', 'https://www.encyclopedia.com/science/encyclopedias-almanacs-transcripts-and-maps/wendigo-or-windigo'],
  ['nessie', 'Loch Ness Monster', 'Reported sightings of a creature in Scotland’s Loch Ness drew wide attention in 1933. Nessie became a fixture of modern monster folklore.', 'https://www.history.com/this-day-in-history/may-2/loch-ness-monster-sighted'],
  ['kraken', 'Kraken', 'Scandinavian sea stories describe a colossal creature capable of dragging ships under. Later illustrations often give it squid- or octopus-like arms.', 'https://www.horniman.ac.uk/story/sea-monster-stories/'],
  ['siren', 'Siren', 'In Homer’s Odyssey, the Sirens lure sailors with a captivating song. The game borrows that famous voice for a character who guides travelers to safety.', 'https://academic.oup.com/edited-volume/61673/chapter-abstract/550498562'],
  ['alien', 'Green Alien', 'Little green visitors belong to modern flying-saucer folklore and science fiction. The U.S. Air Force investigated UFO reports through Project Blue Book.', 'https://www.archives.gov/research/military/air-force/ufos'],
  ['snowman', 'Abominable Snowman', 'The Yeti is a figure from Himalayan folklore. English-language accounts popularized the name Abominable Snowman.', 'https://www.discoverwildlife.com/animal-facts/mammals/separating-fact-from-fiction-the-truth-about-the-yeti'],
  ['skunkape', 'Skunk Ape', 'Florida’s Everglades legend describes a hairy, foul-smelling figure often compared with Bigfoot.', 'https://www.merlot.org/merlot/viewMaterial.htm?id=849790'],
  ['cub', 'Little Foot', 'Bigfoot’s child leaves tiny footprints and trail signs to lead Bigfoot home.'],
  ['ranger', 'Ranger Mary', 'A park ranger with blue-tipped hair, bunny ears on her hat, and a soft spot for all creatures.'],
  ['pip', 'Pip', 'Mary’s tiny flying squirrel companion likes acorns and rides on her shoulder.'],
  ['mrs-bigfoot', 'Mrs. Bigfoot', 'Little Foot’s mom helps keep the family together after the storm.']
];

const cryptidDetails = {
  bigfoot: ['Stories of large tracks remain central to the modern legend. Casts of footprints helped bring Sasquatch into popular culture.', 'Bigfoot follows his cub’s tracks through six parks. The Yeti and Skunk Ape appearances are alternate skins for him.'],
  chupacabra: ['One early description came from Madelyne Tolentino in Canóvanas, Puerto Rico. Later descriptions vary widely, from a spiny upright figure to a hairless, doglike animal.', 'The quick-witted Chupacabra brushes away tracks in Big Bend and points Bigfoot toward the Smokies.'],
  mothman: ['Many reports described red eyes near an abandoned munitions site known as the TNT plant. Later writers linked the sightings to the Silver Bridge collapse in retellings of the legend.', 'At the creek in the Smokies, Mothman uses flashes of light to signal which bank is clear.'],
  wendigo: ['Stories vary across communities. Some versions connect the figure with winter starvation and what happens when hunger overwhelms a person’s obligations to others.', 'The game’s forest spirit shows Bigfoot which planks are clear of frost near Yellowstone’s hot springs.'],
  nessie: ['A famous 1934 photograph seemed to show a slender head and neck rising from the water. It was later exposed as a hoax, but that silhouette remained part of the legend.', 'Nessie ferries Bigfoot through the breakers off the Olympic coast.'],
  kraken: ['In Scandinavian sea lore, the Kraken was so large it could overwhelm a ship. Its many arms made it a lasting figure in stories about what might hide beneath the water.', 'The crowned Kraken holds back the current so Bigfoot can cross the whirlpool.'],
  siren: ['Odysseus has his crew plug their ears with wax and tie him to the ship’s mast so he can hear the Sirens without following them.', 'The Siren sings to mark the moments when stepping stones rise above the water.'],
  alien: ['Project Blue Book collected more than 12,000 reports from 1947 to 1969. The green visitor in the game comes from science-fiction imagery.', 'The alien reads Bigfoot’s tracks from above and helps mark safe ground with crop circles near Mount Rainier.'],
  snowman: ['The Yeti has long been part of stories told in the Himalayas. DNA studies of several purported Yeti specimens have identified known animals, including regional bears.', 'Clear Yellowstone in Story Mode to earn the snowy Bigfoot skin.'],
  skunkape: ['Reports place the figure in Florida’s swamps, where the dense vegetation and strong smells are part of the story.', 'Clear Olympic in Story Mode to earn the swamp-styled Bigfoot skin.'],
  ranger: ['Bigfoot pulls Mary to safety when a footbridge gives way in Shenandoah.', 'Mary closes the trail and helps Bigfoot follow Little Foot’s tracks.'],
  pip: ['Pip stays close to Mary as they travel through the parks.', 'At Shenandoah, Pip spots a bent fern that points the way toward Little Foot.'],
  'mrs-bigfoot': ['The storm splits the family when their trail washes out.', 'Mrs. Bigfoot reunites with Bigfoot and Little Foot at their forest den.'],
  cub: ['Little Foot marks the way with bent ferns, a pinecone, and small footprints. Those trail signs connect the chapters.', 'Bigfoot’s search for Little Foot leads to the final reunion at the family den.']
};

const waterCharacters = new Set(['nessie', 'siren', 'kraken']);

let cryptidIndex = 0;
function guidePortrait(asset) {
  return `assets/${asset === 'nessie' ? 'nessie-coast-portrait' : asset === 'mrs-bigfoot' ? 'mrs-bigfoot-leaf-mantle' : asset}.webp`;
}

function showCryptid(index) {
  cryptidIndex = (index + cryptids.length) % cryptids.length;
  const [asset, name, description, source] = cryptids[cryptidIndex];
  const [history, role] = cryptidDetails[asset];
  $('cryptid-detail-image').src = guidePortrait(asset);
  $('cryptid-detail-title').textContent = name;
  $('cryptid-detail-summary').textContent = description;
  $('cryptid-detail-history').textContent = history;
  $('cryptid-detail-role').textContent = role;
  const link = $('cryptid-detail-source');
  link.hidden = !source;
  if (source) link.href = source;
  if (!$('cryptid-detail').open) $('cryptid-detail').showModal();
}

const parkNotes = {
  Shenandoah: {
    description: 'Shenandoah protects a long stretch of Virginia’s Blue Ridge Mountains. It became a national park in 1935, and President Franklin D. Roosevelt dedicated it the next year.',
    fact: 'Skyline Drive follows the ridge for 105 miles, and roughly 101 miles of the Appalachian Trail pass through the park.',
    source: 'https://www.nps.gov/shen/learn/management/statistics.htm'
  },
  'Big Bend': {
    description: 'In far west Texas, the Rio Grande bends around a landscape of desert, canyons, and mountains. Texas set aside the first land as a state park in 1933, and Big Bend became a national park in 1944.',
    fact: 'The river, Chihuahuan Desert, and mountain habitats support very different kinds of plants and animals within the same park.',
    source: 'https://www.nps.gov/bibe/learn/management/statistics.htm'
  },
  'Great Smoky Mountains': {
    description: 'Forested ridges span the Tennessee–North Carolina border. People lived in these mountains for thousands of years before the national park was established in 1934.',
    fact: 'The park’s timeline records that President Roosevelt dedicated it at Newfound Gap in 1940, on the state line.',
    source: 'https://www.nps.gov/grsm/learn/historyculture/timeline.htm'
  },
  Yellowstone: {
    description: 'Yellowstone’s geysers and hot springs sit amid high plains, forests, and river valleys. The Yellowstone National Park Protection Act created the first national park in 1872.',
    fact: 'The Washburn–Langford–Doane Expedition named Old Faithful in 1870, two years before the park was established.',
    source: 'https://www.nps.gov/yell/learn/historyculture/timeline.htm'
  },
  Olympic: {
    description: 'Established in 1938 on Washington’s Olympic Peninsula, the park protects forests from the Pacific coast to the mountain tree line.',
    fact: 'The west side supports temperate rain forests. Mosses and other plants grow on branches and bark throughout the wet valleys.',
    source: 'https://www.nps.gov/olym/learn/nature/forests.htm'
  },
  'Mount Rainier': {
    description: 'Mount Rainier is a glacier-covered volcano in Washington’s Cascade Range. The national park surrounding it was established in 1899.',
    fact: 'Glaciers have shaped the park’s valleys, and ice still covers much of the upper mountain.',
    source: 'https://www.nps.gov/articles/nps-geodiversity-atlas-mount-rainier-national-park-washington.htm'
  }
};

function showGuide(bonus, storyBoard = false) {
  $('menu').hidden = true;
  $('field-guide').hidden = false;
  $('guide-title').textContent = bonus ? 'Bonus Material' : 'Cryptids and Characters';
  $('field-guide').dataset.view = bonus ? 'bonus' : 'cryptids';
  $('bonus-tabs').hidden = !bonus;
  $('story-view-all').hidden = !storyBoard;
  $('park-notes-tab').setAttribute('aria-pressed', String(!storyBoard));
  $('story-board-tab').setAttribute('aria-pressed', String(storyBoard));
  const entries = bonus ? parks.map((park, index) => [
    storyBoard ? illustratedPartners[index] : `park-${index}`, park.name, storyBoard ? park.title : parkNotes[park.name].description,
    storyBoard ? null : parkNotes[park.name].source
  ]) : cryptids;
  $('guide-cards').replaceChildren(...entries.map(([asset, name, description, source], index) => {
    const card = document.createElement('article');
    const image = document.createElement('img');
    const title = document.createElement('strong');
    const info = document.createElement('p');
    card.className = 'collection-card skin-card';
    image.src = guidePortrait(asset);
    image.alt = '';
    image.loading = 'lazy';
    title.textContent = name;
    info.textContent = description;
    if (!bonus) {
      const button = document.createElement('button');
      button.className = 'cryptid-card';
      button.append(image, title);
      button.onclick = () => showCryptid(index);
      card.append(button, info);
      if (source) {
        const link = document.createElement('a');
        link.href = source;
        link.target = '_blank';
        link.rel = 'noopener noreferrer';
        link.textContent = 'Read the folklore source';
        card.append(link);
      }
      return card;
    }
    card.append(image, title, info);
    if (bonus && !storyBoard) {
      const fact = document.createElement('p');
      fact.textContent = parkNotes[name].fact;
      card.append(fact);
    }
    if (source) {
      const link = document.createElement('a');
      link.href = source;
      link.target = '_blank';
      link.rel = 'noopener noreferrer';
      link.textContent = bonus ? 'National Park Service' : 'Folklore source';
      card.append(link);
    }
    if (bonus) {
      const button = document.createElement('button');
      button.disabled = storyBoard ? !storyUnlocked(index) : !privilegedSave() && !currentSave().storyParks.includes(index);
      button.textContent = button.disabled ? storyBoard ? 'Locked' : 'Clear this chapter to unlock' :
        storyBoard ? 'Read slides' : 'Replay scenes';
      button.onclick = storyBoard ? () => openStoryBoard(index) :
        () => showConversation([...scenes[index].arrival, ...scenes[index].departure], undefined, index);
      card.append(button);
    }
    return card;
  }));
  window.scrollTo(0, 0);
}

function openStoryBoard(index) {
  if (!storyUnlocked(index)) return;
  const lines = scenes.flatMap(({ arrival, departure }, chapter) => storyUnlocked(chapter)
    ? [
      parkTransition(chapter),
      ...[...arrival, ...departure].map(([speaker, line, pose]) => [speaker, line, pose, chapter])
    ]
    : []);
  if (storyUnlocked(parks.length - 1)) {
    lines.push([null, 'Together again, Bigfoot and his family return to their den.', null, parks.length - 1]);
  }
  const allSlides = [...prologue, ...lines];
  const firstSlide = index === 0 ? 0 : allSlides.findIndex(line => line[3] === index);
  showConversation(allSlides, undefined, index, firstSlide);
}

let sceneLines, scenePosition, scenePark, afterScene;
let conversationRevision = 0;
const conversationImages = new Map();

function playerSkin() {
  return skins.find(option => option.id === currentSave().skin && canEquip(option)) || skins[0];
}

function showConversation(lines, done, parkIndex = stage, position = 0) {
  sceneLines = lines;
  scenePosition = position;
  scenePark = parkIndex;
  afterScene = done;
  $('conversation-scene').classList.add('loading-panel');
  $('conversation').showModal();
  renderConversation();
}

const comicListening = new Set(['bigfoot', 'ranger', 'cub', 'chupacabra', 'mothman', 'wendigo', 'nessie', 'kraken', 'alien']);
const comicSpeaking = new Set(['bigfoot', 'ranger', 'cub', 'chupacabra', 'mothman', 'nessie']);
const illustratedPartners = ['ranger', 'chupacabra', 'mothman', 'wendigo', 'nessie', 'alien'];

function conversationPartner(speaker, chapter, position) {
  const isPartner = line => line && (line[3] ?? scenePark) === chapter &&
    speakers[line[0]] && line[0] !== speaker;
  for (let distance = 1; distance < sceneLines.length; distance++) {
    const next = sceneLines[position + distance];
    const previous = sceneLines[position - distance];
    if (isPartner(next)) return next[0];
    if (isPartner(previous)) return previous[0];
  }
  if (speaker !== 'bigfoot') return 'bigfoot';
  return parks[Math.max(0, chapter)].allies.find(ally => ally !== 'bigfoot') || 'ranger';
}

function conversationSprite(character, pose, listening = false, facing = null) {
  const asset = character === 'bigfoot' ? playerSkin().id : character;
  if (asset !== character) return `assets/${asset}.webp`;
  if (character === 'bigfoot') {
    if (waterCharacters.has(facing)) return `assets/bigfoot-shore-${listening ? 'listen' : 'speak'}.webp`;
    if (facing === 'mothman') {
      const creekPose = listening ? 'listen' : pose === 'creek-relief' ? 'relief' : 'ask';
      return `assets/bigfoot-creek-${creekPose}.webp`;
    }
    const expression = listening || pose === 'listen-close' ? 'listen' : pose === 'hopeful' ? 'open' :
      pose === 'relieved' ? 'relief' : pose === 'concern' || pose === 'worried' ? 'concern' : 'talk';
    return `assets/bigfoot-eyeline-${expression}.webp`;
  }
  if (character === 'ranger' && facing === 'cub') return 'assets/ranger-little-foot.webp';
  if (listening && (character === 'ranger' || character === 'chupacabra')) return `assets/${character}-look-up.webp`;
  if (listening && character === 'mothman') return 'assets/mothman-watchful.webp';
  if (listening && character === 'wendigo') return 'assets/wendigo-folded.webp';
  if (listening && comicListening.has(character)) return `assets/${character}-comic-listen.webp`;
  if (comicSpeaking.has(character) && (!pose || pose === 'gesture')) return `assets/${character}-comic-speak.webp`;
  if (character === 'nessie') return 'assets/nessie-dialogue.webp';
  const variant = pose && pose !== 'watch' ? `-${pose}` : '';
  return `assets/${character}${variant}.webp`;
}

function renderFloodPage(page) {
  const panels = floodPages[page].map(([name, line, description], index) => {
    const panel = document.createElement('figure');
    const art = document.createElement('div');
    const bubble = document.createElement('figcaption');
    const label = document.createElement('strong');
    const dialogue = document.createElement('p');
    art.className = 'flood-panel-art';
    if (page === 'rescue' && index === 2) {
      art.style.backgroundImage = "url('assets/prologue-rescue-safe-bank.webp')";
      art.classList.add('single-panel');
    } else {
      art.style.backgroundImage = `url('assets/prologue-${page}.webp')`;
      art.style.backgroundPosition = `${index % 2 * 100}% ${Math.floor(index / 2) * 100}%`;
    }
    art.setAttribute('role', 'img');
    art.setAttribute('aria-label', description);
    label.textContent = name;
    dialogue.textContent = line;
    bubble.append(label, dialogue);
    const panelNumber = document.createElement('span');
    panelNumber.className = 'comic-panel-number';
    panelNumber.textContent = `${Object.keys(floodPages).indexOf(page) * 4 + index + 1} / 12`;
    panel.append(art, panelNumber, bubble);
    return panel;
  });
  $('flood-panels').replaceChildren(...panels);
}

function positionSpeechBubble() {
  const scene = $('conversation-scene');
  if (!scene.dataset.speaker) return;
  const frame = scene.getBoundingClientRect();
  if (!frame.height) return;

  const bubble = $('conversation-title').parentElement;
  const minimumEdge = bubble.offsetHeight + 30;
  scene.style.setProperty('--cast-clearance', `${minimumEdge + 13}px`);

  let firstCharacter = frame.height;
  for (const sprite of [$('conversation-portrait'), $('conversation-listener')]) {
    if (sprite.hidden || !sprite.complete || !sprite.naturalWidth) continue;
    const box = sprite.getBoundingClientRect();
    const height = Math.min(box.height, box.width * sprite.naturalHeight / sprite.naturalWidth);
    firstCharacter = Math.min(firstCharacter, box.bottom - frame.top - height);
  }
  if (scene.classList.contains('ocean-conversation')) {
    const illustrationHeight = Math.min(frame.height, frame.width / 2);
    // The swimmers are painted near the center of the shoreline illustration.
    firstCharacter = Math.min(firstCharacter, frame.height / 2 - illustrationHeight * .11);
  }
  const edge = Math.max(minimumEdge, firstCharacter - 13);
  scene.style.setProperty('--speech-bottom', `${frame.height - edge}px`);
}

function conversationFrame(position) {
  const [speaker, line, pose, chapter] = sceneLines[position];
  if (pose === 'radio-reply') {
    return { ...conversationFrame(position - 1), line, radioReply: true };
  }
  const location = chapter ?? scenePark;
  const parkIndex = Math.max(0, location);
  const spoken = Boolean(speakers[speaker]);
  const partner = spoken
    ? pose === 'creek-relief' ? 'mothman' : conversationPartner(speaker, location, position)
    : undefined;
  const ocean = parkIndex === 4 && spoken;
  const swimmer = ocean ? waterCharacters.has(speaker) ? speaker : waterCharacters.has(partner) ? partner : 'nessie' : null;
  const listener = ocean && waterCharacters.has(speaker) && waterCharacters.has(partner) ? 'bigfoot' : partner;
  const stance = pose || (speaker === 'wendigo' && position % 2 ? 'guide' : undefined);
  const portraitSrc = spoken && !(ocean && waterCharacters.has(speaker))
    ? conversationSprite(speaker, stance, false, swimmer || listener) : null;
  const listenerSrc = spoken && !(ocean && waterCharacters.has(listener))
    ? conversationSprite(listener, undefined, true, swimmer || speaker) : null;
  return { speaker, line, pose, location, parkIndex, spoken, partner, ocean, swimmer, listener, portraitSrc, listenerSrc };
}

function prepareConversationImage(src) {
  if (!src) return null;
  if (conversationImages.has(src)) return conversationImages.get(src);
  const image = new Image();
  const entry = { image, ready: false, available: false };
  image.src = src;
  entry.promise = image.decode().then(
    () => { entry.available = true; },
    () => { conversationImages.delete(src); }
  ).finally(() => { entry.ready = true; });
  conversationImages.set(src, entry);
  return entry;
}

function renderConversation() {
  const revision = ++conversationRevision;
  const frame = conversationFrame(scenePosition);
  const portraitImage = prepareConversationImage(frame.portraitSrc);
  const listenerImage = prepareConversationImage(frame.listenerSrc);
  const pending = [portraitImage, listenerImage].filter(image => image && !image.ready);
  const show = () => {
    if (revision !== conversationRevision || !$('conversation').open) return;
    paintConversation(frame, portraitImage?.available, listenerImage?.available);
  };
  if (pending.length) Promise.all(pending.map(image => image.promise)).then(show);
  else show();

  for (const position of [scenePosition + 1, scenePosition - 1]) {
    if (!sceneLines[position]) continue;
    const neighbor = conversationFrame(position);
    prepareConversationImage(neighbor.portraitSrc);
    prepareConversationImage(neighbor.listenerSrc);
  }
}

function paintConversation(frame, portraitReady, listenerReady) {
  const { speaker, line, pose, location, parkIndex, spoken, partner, ocean, swimmer, listener: listenerCharacter } = frame;
  const scene = $('conversation-scene');
  const transition = speaker === 'park-title';
  const cover = speaker === 'comic-cover';
  const comic = speaker === 'comic-page';
  const art = $('conversation-art');
  const page = $('flood-page');
  const touch = $('conversation-touch');
  scene.classList.toggle('flood-cover', cover);
  scene.classList.toggle('flood-comic', comic);
  art.hidden = comic;
  page.hidden = !comic;
  const touchSurface = comic ? page : art;
  if (touch.parentElement !== touchSurface) touchSurface.append(touch);
  if (comic) renderFloodPage(pose);
  scene.classList.toggle('park-transition', transition);
  scene.classList.toggle('ocean-conversation', ocean);
  scene.classList.remove('creek-conversation');
  art.style.backgroundImage = cover ? "url('assets/prologue-cover.webp')" :
    speaker && !comic ? `url('assets/park-${ocean ? `4-${swimmer}` : parkIndex}.webp')` : '';
  if (cover) {
    art.setAttribute('role', 'img');
    art.setAttribute('aria-label', 'Bigfoot and Ranger Mary look out over a storm-swollen creek and broken bridge.');
  } else {
    art.removeAttribute('role');
    art.removeAttribute('aria-label');
  }
  $('conversation-progress').textContent = `Panel ${scenePosition + 1} / ${sceneLines.length}`;
  const title = $('conversation-title');
  title.textContent = transition ? `Level ${location + 1} · ${parks[location].name}` :
    cover || comic ? line : frame.radioReply ? 'Special Agent Reed · Radio' : speaker ? speakers[speaker] : 'Home at Last';
  if (cover) {
    const wordmark = document.createElement('span');
    const subtitle = document.createElement('span');
    wordmark.textContent = 'Bigfoot';
    subtitle.textContent = 'Off the Trail';
    title.replaceChildren(wordmark, subtitle);
    title.setAttribute('aria-label', line);
  } else {
    title.removeAttribute('aria-label');
  }
  $('conversation-line').textContent = cover ? 'Prologue · Shenandoah' : comic || transition ? '' : line;
  if (transition) title.setAttribute('aria-description', line);
  else title.removeAttribute('aria-description');
  const portrait = $('conversation-portrait');
  const listener = $('conversation-listener');
  const finale = $('story-finale');
  const cast = $('comic-cast');
  cast.hidden = !spoken;
  finale.hidden = Boolean(speaker);
  scene.classList.toggle('story-home', !speaker);
  scene.dataset.speakerSide = 'caption';
  scene.dataset.speaker = spoken ? speaker : '';
  scene.style.removeProperty('--speech-bottom');
  scene.style.removeProperty('--cast-clearance');
  if (spoken) {
    const left = ocean ? !waterCharacters.has(speaker) :
      partner !== 'bigfoot' && (speaker === 'bigfoot' || speaker.localeCompare(partner) < 0);
    scene.dataset.speakerSide = left ? 'left' : 'right';
    scene.classList.toggle('creek-conversation', parkIndex === 2 && (speaker === 'mothman' || partner === 'mothman'));
    portrait.hidden = !portraitReady;
    listener.hidden = !listenerReady;
    portrait.dataset.character = speaker;
    listener.dataset.character = listenerCharacter;
    portrait.alt = speakers[speaker];
    listener.alt = speakers[listenerCharacter];
    if (portraitReady && portrait.getAttribute('src') !== frame.portraitSrc) portrait.src = frame.portraitSrc;
    if (listenerReady && listener.getAttribute('src') !== frame.listenerSrc) listener.src = frame.listenerSrc;
  } else if (!speaker && !finale.getAttribute('src')) {
    finale.src = 'assets/home-at-last.webp';
  }
  const last = scenePosition === sceneLines.length - 1;
  $('conversation-skip').textContent = transition && last ? 'Enter park' : last ? 'Done' : 'Skip dialogue';
  $('dialogue-previous').disabled = scenePosition === 0;
  const nextLabel = transition && last ? 'Enter park' : last ? 'Finish dialogue' : 'Next slide';
  $('dialogue-next').setAttribute('aria-label', nextLabel);
  $('dialogue-next').title = nextLabel;
  touch.setAttribute('aria-label', nextLabel);
  positionSpeechBubble();
  scene.classList.remove('loading-panel');
}

function closeConversation() {
  conversationRevision++;
  $('conversation').close();
  const done = afterScene;
  afterScene = undefined;
  done?.();
}

function home() {
  stopClock();
  $('game').hidden = true;
  $('journal').hidden = true;
  $('field-guide').hidden = true;
  $('menu').hidden = false;
  if ($('selection').open) $('selection').close();
  window.scrollTo(0, 0);
}

function canEquip(skin) {
  return privilegedSave() || !skin.achievement || currentSave().achievements.includes(skin.achievement);
}

function showJournal() {
  $('menu').hidden = true;
  $('game').hidden = true;
  $('journal').hidden = false;
  $('achievements').replaceChildren(...achievements.map(item => {
    const card = document.createElement('article');
    const title = document.createElement('strong');
    const detail = document.createElement('p');
    const state = document.createElement('span');
    card.className = 'collection-card';
    title.textContent = item.name;
    detail.textContent = item.requirement;
    state.textContent = hasAchievement(item.id) ? 'Unlocked' : 'Locked';
    card.append(title, detail, state);
    return card;
  }));
  const equippedSkin = playerSkin().id;
  $('skins').replaceChildren(...skins.map(skin => {
    const card = document.createElement('article');
    const img = document.createElement('img');
    const title = document.createElement('strong');
    const detail = document.createElement('p');
    const button = document.createElement('button');
    const equipped = equippedSkin === skin.id;
    card.className = 'collection-card skin-card';
    img.src = `assets/${skin.id}.webp`;
    img.alt = skin.name;
    title.textContent = skin.name;
    detail.textContent = skin.achievement && privilegedSave() ? `Unlocked for ${currentSave().name.toUpperCase()}` : skin.requirement;
    button.textContent = equipped ? 'Equipped' : canEquip(skin) ? 'Equip' : 'Locked';
    button.setAttribute('aria-label', `${button.textContent} ${skin.name}`);
    button.disabled = equipped || !canEquip(skin);
    button.onclick = () => {
      if (!canEquip(skin)) return;
      currentSave().skin = skin.id;
      persist();
      showJournal();
    };
    card.append(img, title, detail, button);
    return card;
  }));
}

const creditCards = [
  ['Presents', 'Feather Rock Productions', 'assets/credit-feather-rock.webp'],
  ['IN ASSOCIATION WITH', 'Team INSPIRE', 'assets/credit-inspire-logo.webp'],
  ['', 'Bigfoot: Off the Trail', 'assets/credits-overlook.webp?v=cloak']
];
const creditDuration = 3000;
let creditIndex = 0;
let creditTimer;
let creditFade;
let firstCredits = true;

function closeCredits() {
  clearTimeout(creditTimer);
  creditFade?.cancel();
  $('credits').close();
  woodlandAudio.setScene('theme');
  if (firstCredits) {
    firstCredits = false;
    showSaves();
  }
}
function renderCredit() {
  clearTimeout(creditTimer);
  const [label, title, illustration] = creditCards[creditIndex];
  const art = $('credit-illustration');
  art.src = illustration;
  art.hidden = false;
  $('credit-scene').dataset.credit = String(creditIndex);
  $('credits-label').textContent = label;
  $('credits-title').textContent = title;
  const copy = $('credits-title').parentElement;
  copy.classList.toggle('first-credit', creditIndex === 0);
  copy.classList.toggle('title-credit', creditIndex === creditCards.length - 1);
  $('credits-label').hidden = !label;
  $('credit-inspire').hidden = creditIndex !== 1;
  creditFade?.cancel();
  const held = creditIndex === creditCards.length - 1;
  const prompt = held ? 'Tap anywhere to continue' : 'Tap or click to skip';
  $('credit-skip').querySelector('span').textContent = prompt;
  $('credit-skip').setAttribute('aria-label', prompt);
  if (held) return;
  if (!window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
    creditFade = (creditIndex === 0 ? art : copy).animate([
      { opacity: 0, offset: 0 },
      { opacity: 1, offset: 0.14 },
      { opacity: 1, offset: 0.86 },
      { opacity: 0, offset: 1 }
    ], { duration: creditDuration, fill: 'both' });
  }
  creditTimer = setTimeout(advanceCredit, creditDuration);
}
function advanceCredit() {
  creditIndex++;
  if (creditIndex === creditCards.length) closeCredits();
  else renderCredit();
}
function openCredits() {
  creditIndex = 0;
  $('credits').showModal();
  woodlandAudio.setScene('credits');
  renderCredit();
}

let stage, level, roundDifficulty, tiles, buttons, start, exit, width, hits, marking, ended, revealsLeft, route, connected;
const revealLimit = 3;
const trapLimit = 3;
let startedAt = null;
let pausedAt = null;
let clockInterval;

function elapsedSeconds() {
  return startedAt === null ? 0 : ((pausedAt ?? performance.now()) - startedAt) / 1000;
}

function formatTime(elapsed) {
  const seconds = Math.floor(elapsed);
  const minutes = String(Math.floor(seconds / 60)).padStart(2, '0');
  const remainder = String(seconds % 60).padStart(2, '0');
  return `${minutes}:${remainder}`;
}

function updateClock() {
  const seconds = Math.floor(elapsedSeconds());
  const value = formatTime(seconds);
  $('round-time').textContent = value;
  $('round-time').dateTime = `PT${seconds}S`;
  return value;
}

function recordKey() {
  return `${mode}:${stage}:${roundDifficulty}`;
}

function renderPersonalBest() {
  const difficulty = difficultyControl.querySelector(`option[value="${roundDifficulty}"]`).textContent;
  const best = currentSave().bestTimes?.[recordKey()];
  $('round-difficulty').textContent = difficulty;
  $('best-time').textContent = Number.isFinite(best) ? formatTime(best) : '—';
}

function stopClock() {
  clearInterval(clockInterval);
  const value = updateClock();
  startedAt = null;
  pausedAt = null;
  if ($('round-paused').open) $('round-paused').close();
  return value;
}

function togglePause() {
  const pause = $('round-paused');
  if (pause.open) {
    if (startedAt !== null) {
      startedAt += performance.now() - pausedAt;
      clockInterval = setInterval(updateClock, 250);
    }
    pausedAt = null;
    pause.close();
    updateClock();
    $('pause-round').focus({ preventScroll: true });
  } else if (!$('game').hidden && !ended && !document.querySelector('dialog[open]')) {
    pausedAt = performance.now();
    clearInterval(clockInterval);
    updateClock();
    pause.showModal();
  }
}

function selection(nextMode) {
  woodlandAudio.effect('menu');
  home();
  mode = nextMode;
  $('selection-title').textContent = mode === 'story' ? 'Story chapters' : 'Free Play · Choose a park';
  $('parks').replaceChildren(...parks.map((park, index) => {
    const button = document.createElement('button');
    button.className = 'park-card';
    button.style.backgroundImage = `linear-gradient(0deg,#0a170ff0,#0a170f34),url('assets/park-${index}.webp')`;
    button.disabled = !canEnter(index);
    const subtitle = document.createElement('small');
    subtitle.textContent = button.disabled
      ? mode === 'free' ? 'Reach this park in Story Mode' : 'Locked'
      : mode === 'story' ? park.title : `${park.size} × ${park.size} · 3-trap limit`;
    button.append(park.name, subtitle);
    button.onclick = () => {
      if (mode !== 'story' || index !== 0) {
        launch(index);
        return;
      }
      $('selection').close();
      showConversation(prologue, () => launch(index), 0);
    };
    return button;
  }));
  $('selection').showModal();
}

function neighbors(index, diagonal = false) {
  const row = Math.floor(index / width);
  const col = index % width;
  const nearby = [];
  for (let dy = -1; dy <= 1; dy++) {
    for (let dx = -1; dx <= 1; dx++) {
      if ((!dx && !dy) || (!diagonal && dx && dy)) continue;
      const y = row + dy;
      const x = col + dx;
      if (y >= 0 && y < width && x >= 0 && x < width) nearby.push(y * width + x);
    }
  }
  return nearby;
}

function shuffle(items) {
  for (let i = items.length - 1; i > 0; i--) {
    const pick = Math.floor(Math.random() * (i + 1));
    [items[i], items[pick]] = [items[pick], items[i]];
  }
  return items;
}

function generate() {
  const middle = Math.floor(width / 2);
  start = middle * width;
  exit = start + width - 1;
  tiles = Array.from({ length: width * width }, (_, index) => ({
    index, blocked: level.terrain?.includes(index), cache: level.crop?.includes(index),
    open: false, marked: false, danger: false, count: 0
  }));
  // Vary the reserved route while respecting each park's impassable terrain.
  const frontier = [start];
  const distance = new Map([[start, 0]]);
  const previous = new Map();
  const costs = tiles.map(() => 1 + Math.random() * 9);
  while (frontier.length) {
    frontier.sort((a, b) => distance.get(b) - distance.get(a));
    const current = frontier.pop();
    if (current === exit) break;
    for (const next of neighbors(current)) {
      if (tiles[next].blocked) continue;
      const cost = distance.get(current) + costs[next];
      if (distance.has(next) && distance.get(next) <= cost) continue;
      distance.set(next, cost);
      previous.set(next, current);
      if (!frontier.includes(next)) frontier.push(next);
    }
  }
  route = [exit];
  while (route.at(-1) !== start) route.push(previous.get(route.at(-1)));
  route.reverse();
  const safe = new Set([...route, ...neighbors(start, true), ...tiles.filter(tile => tile.cache).map(tile => tile.index)]);
  const candidates = shuffle(tiles.filter(tile => !tile.blocked && !safe.has(tile.index)));
  const trapCount = Math.max(1, level.danger + difficultyModes[roundDifficulty]);
  for (const tile of candidates.slice(0, trapCount)) tile.danger = true;
  for (const tile of tiles) tile.count = neighbors(tile.index, true).filter(i => tiles[i].danger).length;
}

function openTile(index) {
  const queue = [index];
  for (const i of queue) {
    const tile = tiles[i];
    if (tile.open || tile.marked || tile.blocked || tile.danger) continue;
    tile.open = true;
    if (!tile.count) queue.push(...neighbors(i, true));
  }
}

function updatePath() {
  const queue = tiles[start].open ? [start] : [];
  connected = new Set(queue);
  for (const index of queue) {
    for (const i of neighbors(index)) {
      if (connected.has(i) || !tiles[i].open || tiles[i].danger || tiles[i].blocked) continue;
      connected.add(i);
      queue.push(i);
    }
  }
}

const aidLines = {
  bigfoot: 'Look for the soft ground. I can show you a safe step.',
  chupacabra: 'Tap where I point. That patch is safe.',
  mothman: 'Follow my flash. I can spot a clear tile.',
  wendigo: 'Follow the frost-free planks. I’ll point one out.',
  nessie: 'I can see a clear spot through the breakers.',
  kraken: 'I’ll hold back the current and point out a safe step.',
  siren: 'Listen for my song. I’ll show you where to step.',
  alien: 'I’ve scanned the field. I can mark one safe tile.'
};
function renderAid() {
  const ally = level.allies[(revealLimit - revealsLeft) % level.allies.length];
  const portrait = $('aid-portrait');
  const path = `assets/${ally === 'bigfoot' ? playerSkin().id : ally}.webp`;
  if (portrait.getAttribute('src') !== path) portrait.src = path;
  $('aid-speaker').textContent = speakers[ally];
  $('aid-line').textContent = revealsLeft ? aidLines[ally] : 'You’ve used all three safe reveals.';
}

function render() {
  updatePath();
  const started = tiles[start].open;
  $('pause-round').disabled = ended;
  const captured = ended && hits >= trapLimit;
  $('board').classList.toggle('playing', started);
  $('flag').disabled = !started || ended;
  $('boots').disabled = ended;
  tiles.forEach((tile, index) => {
    const button = buttons[index];
    const role = index === start ? 'start' : index === exit ? 'exit' : tile.cache ? 'cache' : '';
    const dead = tile.open && !role && !tile.count && !tile.danger;
    const revealedTrap = tile.danger && (tile.open || captured);
    const hiddenTrap = captured && tile.danger && !tile.open;
    const incorrect = captured && tile.marked && !tile.danger;
    button.className = ['tile', role, tile.blocked && 'blocked', tile.open && 'open', tile.marked && !revealedTrap && 'marked',
      dead && 'dead', revealedTrap && 'hit', hiddenTrap && 'trap-found', incorrect && 'incorrect',
      connected.has(index) && 'connected'].filter(Boolean).join(' ');
    let glyph = role === 'exit' ? '✦' : tile.cache ? '◎' : '';
    let label = role === 'start' ? 'Bigfoot, start round' : role === 'exit' ? 'Exit, covered' : tile.cache ? 'Crop circle, covered' : 'Covered';
    if (tile.blocked) {
      glyph = level.tide ? '◉' : '≋';
      label = level.obstacle;
    } else if (revealedTrap) {
      glyph = '';
      label = hiddenTrap ? 'Hidden bear trap revealed' : 'Triggered bear trap';
    } else if (tile.marked) {
      glyph = incorrect ? '×' : '⚑';
      label = incorrect ? 'Incorrect marker' : 'Marked';
    } else if (tile.open) {
      glyph = tile.danger ? '' : tile.count || ({ cache: '◎', start: '◈', exit: '✦' }[role] || '');
      label = tile.danger ? 'Bear trap' : `${role ? role + ', ' : ''}${tile.count} adjacent bear traps`;
    }
    button.textContent = glyph;
    button.dataset.count = tile.open && !tile.danger ? tile.count : '';
    button.setAttribute('aria-label', `Row ${Math.floor(index / width) + 1}, column ${index % width + 1}. ${label}`);
    button.disabled = Boolean(ended || tile.blocked || (!started && index !== start));
  });
  const traps = tiles.filter(tile => tile.danger).length;
  const flags = tiles.filter(tile => tile.marked).length;
  $('meter').textContent = `Triggered ${hits} / ${trapLimit}`;
  $('hazards').textContent = `Traps left ${captured ? 0 : Math.max(0, traps - hits - flags)}`;
  renderAid();
  $('aid').textContent = `Safe ×${revealsLeft}`;
  $('aid').setAttribute('aria-label', `Reveal one safe tile, ${revealsLeft} remaining`);
  $('aid').disabled = !started || revealsLeft === 0 || ended;
}

function act(index, mark = marking) {
  const tile = tiles[index];
  if (pausedAt !== null || $('conversation').open || ended || tile.open || tile.blocked) return;
  if (!tiles[start].open) {
    if (index !== start || mark) return;
    startedAt = performance.now();
    updateClock();
    clockInterval = setInterval(updateClock, 250);
    openTile(start);
    woodlandAudio.effect('step');
    $('status').textContent = window.matchMedia('(pointer: coarse)').matches
      ? 'Hold a tile to toggle its marker.'
      : 'Reveal every safe tile. Mark the traps.';
    render();
    checkResult();
    return;
  }
  if (mark) {
    tile.marked = !tile.marked;
    woodlandAudio.effect(tile.marked ? 'mark' : 'unmark');
    $('status').textContent = tile.marked ? 'Suspicious spot marked.' : 'Marker removed.';
  } else if (tile.marked) {
    $('status').textContent = 'Remove the marker before revealing this tile.';
  } else if (tile.danger) {
    tile.open = true;
    hits++;
    woodlandAudio.effect('trap');
    $('status').textContent = 'Bear trap triggered.';
  } else {
    openTile(index);
    woodlandAudio.effect('reveal');
    $('status').textContent = 'Keep clearing safe tiles and marking traps.';
  }
  render();
  checkResult();
}

function checkResult() {
  if (hits >= trapLimit) finish(false);
  else if (tiles.every(tile => tile.blocked || tile.open || (tile.danger && tile.marked))) finish(true);
}

function finish(won, shortcut = false) {
  ended = true;
  const seconds = elapsedSeconds();
  const elapsed = stopClock();
  woodlandAudio.effect(won ? 'win' : 'captured');
  $('status').textContent = won ? 'Board cleared.' : 'Captured. Hidden traps are now visible.';
  render();
  const finalChapter = stage === parks.length - 1;
  const earned = [];
  if (won) {
    const save = currentSave();
    if (!shortcut) {
      const bestTimes = save.bestTimes ??= {};
      const key = recordKey();
      if (!Number.isFinite(bestTimes[key]) || seconds < bestTimes[key]) bestTimes[key] = seconds;
      renderPersonalBest();
    }
    const cleared = mode === 'story' ? save.storyParks : save.freeParks;
    if (!cleared.includes(stage)) cleared.push(stage);
    if (mode === 'story') {
      while (save.unlocked < parks.length - 1 && save.storyParks.includes(save.unlocked)) save.unlocked++;
      if (save.currentStoryPark === stage) delete save.currentStoryPark;
    }
    for (const item of achievements) {
      if (!shortcut && !save.achievements.includes(item.id) && item.earns(save, seconds)) {
        save.achievements.push(item.id);
        const skin = skins.find(option => option.achievement === item.id);
        earned.push(skin ? `${item.name} and the ${skin.name} skin` : item.name);
      }
    }
    persist();
  }
  if (shortcut && !finalChapter) {
    launch(stage + 1);
    return;
  }
  if (shortcut && mode === 'free') {
    selection(mode);
    return;
  }
  const finale = won && mode === 'story' && finalChapter;
  const art = $('home-at-last-art');
  art.hidden = true;
  if (finale && !art.firstElementChild) {
    const image = document.createElement('img');
    image.src = 'assets/home-at-last.webp';
    image.alt = 'Bigfoot hugs his cub and family in a sunlit forest clearing outside their den.';
    image.width = 1280;
    image.height = 720;
    art.append(image);
  }
  $('result').classList.toggle('finale', finale);
  $('result').classList.remove('home-at-last');
  $('result').classList.toggle('captured', !won);
  $('review-board').hidden = won;
  $('parks-back').hidden = finale;
  $('result-home').hidden = finale;
  $('result-x').hidden = finale;
  $('result-time').textContent = `Time ${elapsed}`;
  $('result-title').textContent = won ? 'Area Cleared' : 'Captured';
  $('result-text').textContent = won ? 'Every safe tile and bear trap has been identified.' : 'Three traps triggered. Review the board to see where the other traps were hidden.';
  if (earned.length) $('result-text').textContent += ` Unlocked: ${earned.join(', ')}.`;
  const nextChapter = won && mode === 'story' && !finalChapter;
  $('again').textContent = finale ? 'Continue' : nextChapter ? 'Next chapter' : won ? 'Play again' : 'Try again';
  $('again').onclick = () => {
    $('result').close();
    if (finale) {
      showConversation(scenes[stage].departure, () => {
        art.hidden = false;
        $('result').classList.add('home-at-last');
        $('result-title').textContent = 'Home at Last';
        $('result-text').textContent = level.end;
        $('again').onclick = () => {
          $('result').close();
          home();
          $('story-thanks').showModal();
        };
        $('result').showModal();
      });
    } else if (nextChapter) {
      launch(stage + 1);
    } else {
      launch(stage, false);
    }
  };
  $('result').showModal();
}

function setMark(value) {
  marking = value;
  $('boots').setAttribute('aria-pressed', String(!value));
  $('flag').setAttribute('aria-pressed', String(value));
}

function setTileInput(button, index) {
  let touchOrigin;
  let holdTimer;
  let suppressClick = false;
  let touchInput = false;

  function cancelHold() {
    clearTimeout(holdTimer);
    touchOrigin = undefined;
  }

  button.addEventListener('pointerdown', event => {
    if (!event.isPrimary) return;
    cancelHold();
    suppressClick = false;
    touchInput = event.pointerType === 'touch';
    if (!touchInput || button.disabled || !tiles[start].open) return;
    touchOrigin = [event.clientX, event.clientY];
    holdTimer = setTimeout(() => {
      if (!button.isConnected || button.disabled || tiles[index].open) return;
      suppressClick = true;
      act(index, true);
    }, 430);
  });
  button.addEventListener('pointermove', event => {
    if (!event.isPrimary || !touchOrigin) return;
    if (Math.hypot(event.clientX - touchOrigin[0], event.clientY - touchOrigin[1]) > 10) {
      cancelHold();
      suppressClick = true;
    }
  });
  button.addEventListener('pointerup', cancelHold);
  button.addEventListener('pointercancel', cancelHold);
  button.onclick = event => {
    if (suppressClick && event.detail !== 0) return;
    act(index);
  };
  button.oncontextmenu = event => {
    event.preventDefault();
    if (!touchInput && event.pointerType !== 'touch' && !event.sourceCapabilities?.firesTouchEvents) act(index, true);
  };
}

function launch(index, arrival = true) {
  if (!canEnter(index)) return;
  const save = currentSave();
  if (mode === 'story' && !save.storyParks.includes(index) && save.currentStoryPark !== index) {
    save.currentStoryPark = index;
    persist();
  }
  stopClock();
  updateClock();
  stage = index;
  level = parks[index];
  roundDifficulty = difficultyControl.value;
  renderPersonalBest();
  width = level.size;
  hits = 0;
  ended = false;
  revealsLeft = revealLimit;
  setMark(false);
  generate();
  if ($('selection').open) $('selection').close();
  $('menu').hidden = true;
  $('game').hidden = false;
  const landscape = `park-${index}`;
  document.body.style.setProperty('--park-background', `url('assets/${landscape}.webp')`);
  $('mission').style.backgroundImage = `linear-gradient(90deg,#0a170fe8,#0a170f35),url('assets/${landscape}.webp')`;
  $('chapter').textContent = mode === 'story' ? `CHAPTER ${index + 1} / ${parks.length}` : 'FREE PLAY';
  $('park').textContent = level.name;
  $('subtitle').textContent = mode === 'story' ? level.title : 'Clear the board and identify every trap';
  const skin = playerSkin();
  $('talk').hidden = mode !== 'story';
  $('board').dataset.park = index;
  $('board').style.setProperty('--player-image', `url('assets/${skin.id}.webp')`);
  $('status').textContent = 'Tap or click Bigfoot to start the round.';
  $('board').style.gridTemplateColumns = `repeat(${width}, minmax(0, 1fr))`;
  buttons = tiles.map(tile => {
    const button = document.createElement('button');
    setTileInput(button, tile.index);
    button.onkeydown = event => {
      const offsets = { ArrowUp: -width, ArrowDown: width, ArrowLeft: -1, ArrowRight: 1 };
      if (event.key.toLowerCase() === 'm') {
        event.preventDefault();
        act(tile.index, true);
      } else if (event.key in offsets) {
        event.preventDefault();
        const next = tile.index + offsets[event.key];
        if (neighbors(tile.index).includes(next)) buttons[next].focus();
      }
    };
    return button;
  });
  $('board').replaceChildren(...buttons);
  render();
  window.scrollTo(0, 0);
  if (arrival) showConversation([parkTransition(index), ...scenes[index].arrival]);
}

$('campaign').onclick = () => selection('story');
$('free').onclick = () => selection('free');
$('home').onclick = home;
$('selection-x').onclick = () => $('selection').close();
for (const id of ['journal-back', 'journal-x', 'guide-back', 'guide-x']) {
  $(id).onclick = home;
}
$('cryptids-open').onclick = () => showGuide(false);
$('bonus-open').onclick = () => showGuide(true);
$('park-notes-tab').onclick = () => showGuide(true);
$('story-board-tab').onclick = () => showGuide(true, true);
$('story-view-all').onclick = () => openStoryBoard(0);
$('cryptid-detail-x').onclick = () => $('cryptid-detail').close();
$('cryptid-prev').onclick = () => showCryptid(cryptidIndex - 1);
$('cryptid-next').onclick = () => showCryptid(cryptidIndex + 1);
$('game-back').onclick = () => selection(mode);
$('save-x').onclick = () => $('saves').close();
$('save-home').onclick = () => {
  $('saves').close();
  home();
};
$('save-resume').onclick = () => $('saves').close();
$('conversation-home').onclick = () => {
  afterScene = undefined;
  closeConversation();
  home();
};
$('save-switch').onclick = showSaves;
$('collection').onclick = showJournal;
$('credits-replay').onclick = openCredits;
function skipToTitle() {
  if (creditIndex === creditCards.length - 1) return closeCredits();
  creditIndex = creditCards.length - 1;
  renderCredit();
}
$('credit-skip').onclick = skipToTitle;
$('credits').onclick = event => {
  if (event.target === $('credits')) skipToTitle();
};
$('credits').addEventListener('cancel', event => {
  event.preventDefault();
  closeCredits();
});
$('saves').addEventListener('cancel', event => {
  if (slot < 0) event.preventDefault();
});
$('parks-back').onclick = () => {
  $('result').close();
  selection(mode);
};
$('result').addEventListener('cancel', event => {
  event.preventDefault();
  if ($('result').classList.contains('finale')) $('again').onclick();
  else $('parks-back').onclick();
});
$('result-x').onclick = $('parks-back').onclick;
$('thanks-home').onclick = () => $('story-thanks').close();
$('review-board').onclick = () => {
  $('result').close();
  $('retry').focus({ preventScroll: true });
};
$('result-home').onclick = () => {
  $('result').close();
  home();
};
function restartLevel() {
  if ($('game').hidden || $('saves').open || $('credits').open) return;
  if ($('conversation').open) {
    afterScene = undefined;
    closeConversation();
  }
  if ($('result').open) $('result').close();
  launch(stage, false);
}
$('retry').onclick = restartLevel;
function finishLevel() {
  if (!privilegedSave() || ended || $('game').hidden || $('saves').open || $('credits').open) return;
  if ($('conversation').open) {
    afterScene = undefined;
    closeConversation();
  }
  for (const tile of tiles) {
    if (tile.blocked) continue;
    tile.marked = Boolean(tile.danger && !tile.open);
    if (!tile.danger) tile.open = true;
  }
  finish(true, true);
}
function endGame() {
  ended = true;
  afterScene = undefined;
  for (const id of ['saves', 'conversation', 'result']) {
    if ($(id).open) $(id).close();
  }
  home();
}

const optionSelectors = {
  'menu-options': 'button',
  parks: 'button',
  journal: '#skins button',
  'field-guide': '#bonus-tabs:not([hidden]) button:not([hidden]), #guide-cards a, #guide-cards button',
  slots: 'form button',
  'result-options': 'button:not([hidden])'
};
const optionFocus = new Map();

function cycleOptions(group, step) {
  const options = [...$(group).querySelectorAll(optionSelectors[group])].filter(option => !option.disabled);
  if (options.length === 0) return;
  const focused = options.indexOf(document.activeElement);
  const current = focused >= 0 ? focused : options.indexOf(optionFocus.get(group));
  const next = current < 0 ? step > 0 ? 0 : options.length - 1 : (current + step + options.length) % options.length;
  optionFocus.set(group, options[next]);
  options[next].focus();
}

function moveSlide(step) {
  const next = scenePosition + step;
  if (next < 0 || next >= sceneLines.length) return;
  scenePosition = next;
  woodlandAudio.effect('dialogue');
  renderConversation();
}

function nextSlide() {
  if (!$('conversation').open) return;
  if (scenePosition === sceneLines.length - 1) closeConversation();
  else moveSlide(1);
}

function navigate(step, vertical = false) {
  if ($('credits').open || $('story-thanks').open) return false;
  if ($('cryptid-detail').open) {
    if (vertical) return false;
    showCryptid(cryptidIndex + step);
  } else if ($('conversation').open) {
    if (vertical) return false;
    if (step > 0) nextSlide();
    else moveSlide(-1);
  } else if ($('saves').open) cycleOptions('slots', step);
  else if ($('result').open) cycleOptions('result-options', step);
  else if (!$('field-guide').hidden) cycleOptions('field-guide', step);
  else if (!$('journal').hidden) cycleOptions('journal', step);
  else if ($('selection').open) cycleOptions('parks', step);
  else if (!$('menu').hidden) cycleOptions('menu-options', step);
  else return false;
  return true;
}

const directions = { ArrowLeft: -1, ArrowRight: 1, ArrowUp: -1, ArrowDown: 1 };
document.addEventListener('keydown', event => {
  if (event.altKey || event.ctrlKey || event.metaKey ||
    event.target.closest('input, textarea, select, [contenteditable]')) return;
  const key = event.key.toLowerCase();
  if (key === 'f' && !event.repeat) {
    event.preventDefault();
    toggleFullScreen();
    return;
  }
  if (key === 'p' && !$('game').hidden && !event.repeat) {
    event.preventDefault();
    togglePause();
    return;
  }
  if ($('round-paused').open) return;
  if (event.key in directions && navigate(directions[event.key], event.key === 'ArrowUp' || event.key === 'ArrowDown')) {
    event.preventDefault();
    return;
  }
  if ((key !== 'r' && key !== 'e' && key !== 'k') || event.repeat || $('game').hidden) return;
  if (key === 'k' && !privilegedSave()) return;
  event.preventDefault();
  if (key === 'e') endGame();
  else if (key === 'k') finishLevel();
  else restartLevel();
});

const conversationTouch = $('conversation-touch');
let touchStart;
let ignoreSwipeClick = false;
conversationTouch.addEventListener('pointerdown', event => {
  if (!event.isPrimary) return;
  ignoreSwipeClick = false;
  if (event.pointerType !== 'touch' && event.pointerType !== 'pen') return;
  touchStart = { id: event.pointerId, x: event.clientX, y: event.clientY };
});
conversationTouch.addEventListener('pointerup', event => {
  if (touchStart?.id !== event.pointerId) return;
  const deltaX = event.clientX - touchStart.x;
  const deltaY = event.clientY - touchStart.y;
  touchStart = undefined;
  if (Math.abs(deltaX) < 38 || Math.abs(deltaX) <= Math.abs(deltaY)) return;
  ignoreSwipeClick = true;
  if (deltaX > 0) moveSlide(-1);
  else nextSlide();
});
conversationTouch.addEventListener('pointercancel', event => {
  if (touchStart?.id === event.pointerId) touchStart = undefined;
});
conversationTouch.onclick = event => {
  if (ignoreSwipeClick && event.detail !== 0) return;
  nextSlide();
};

$('talk').onclick = () => {
  showConversation(scenes[stage].arrival);
};
$('dialogue-previous').onclick = () => moveSlide(-1);
$('dialogue-next').onclick = nextSlide;
$('conversation-skip').onclick = closeConversation;
$('conversation-x').onclick = closeConversation;
$('conversation').addEventListener('cancel', event => {
  event.preventDefault();
  closeConversation();
});
$('boots').onclick = () => setMark(false);
$('flag').onclick = () => setMark(true);
$('pause-round').onclick = togglePause;
$('resume-round').onclick = togglePause;
$('round-paused').addEventListener('cancel', event => {
  event.preventDefault();
  togglePause();
});
$('aid').onclick = () => {
  if (pausedAt !== null || ended || revealsLeft === 0 || !tiles[start].open) return;
  const safe = tile => !tile.blocked && !tile.danger && !tile.open;
  const tile = tiles.find(tile => safe(tile) && !tile.marked) ?? tiles.find(safe);
  if (!tile) return;
  revealsLeft--;
  tile.marked = false;
  tile.open = true;
  woodlandAudio.effect('hint');
  $('status').textContent = 'One safe tile revealed.';
  render();
  checkResult();
};

function updateFullScreenButton() {
  const active = Boolean(document.fullscreenElement || document.webkitFullscreenElement ||
    document.body.classList.contains('immersive'));
  $('fullscreen').textContent = active ? 'Exit full screen' : 'Full screen';
  $('fullscreen').setAttribute('aria-pressed', String(active));
}

async function toggleFullScreen() {
  const root = document.documentElement;
  if (document.body.classList.contains('immersive')) {
    document.body.classList.remove('immersive');
  } else if (document.fullscreenElement || document.webkitFullscreenElement) {
    const exit = document.exitFullscreen || document.webkitExitFullscreen;
    if (exit) await exit.call(document);
  } else {
    const enter = root.requestFullscreen || root.webkitRequestFullscreen;
    try {
      if (!enter) document.body.classList.add('immersive');
      else await enter.call(root);
    } catch {
      document.body.classList.add('immersive');
    }
  }
  updateFullScreenButton();
}
$('fullscreen').onclick = toggleFullScreen;
document.addEventListener('fullscreenchange', updateFullScreenButton);
document.addEventListener('webkitfullscreenchange', updateFullScreenButton);
updateFullScreenButton();

const boardSpace = document.querySelector('.board-space');
const aidPanel = document.querySelector('.aid-panel');
const boardLayout = new ResizeObserver(() => {
  const space = boardSpace.getBoundingClientRect();
  const board = $('board').getBoundingClientRect();
  aidPanel.style.setProperty('--board-right-inset', `${Math.max(0, space.right - board.right)}px`);
  aidPanel.style.setProperty('--board-bottom-inset', `${Math.max(0, space.bottom - board.bottom)}px`);
});
boardLayout.observe(boardSpace);
boardLayout.observe($('board'));

for (const id of ['conversation-portrait', 'conversation-listener']) {
  $(id).addEventListener('load', positionSpeechBubble);
}
new ResizeObserver(positionSpeechBubble).observe($('conversation-scene'));

$('game-loading').addEventListener('cancel', event => event.preventDefault());
loadGameMedia().then(openCredits);
