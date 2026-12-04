'use strict';

const parks = [
  { name: 'Shenandoah', title: 'The Blurry Photograph', size: 6, danger: 6, allies: ['bigfoot'],
    story: 'Ranger Mara Vale radios in a blurry trail-camera photo. Two sets of suspicious footprints cross the mud. The smaller ones are fresh. Your family came through here.',
    aid: 'Follow the smaller tracks', end: 'You slip past the trailhead. The small prints lead toward the next park.' },
  { name: 'Big Bend', title: 'Tracks in the Arroyo', size: 7, danger: 9, allies: ['chupacabra'],
    story: 'Vale follows suspicious footprints into the wash. The Chupacabra drags a branch across your tracks and taps a safe piece of ground with one claw.',
    aid: 'Take the Chupacabra’s shortcut', end: 'As the rangers search the wash, your new friend sends you toward a moth-wing mark on a canyon wall.',
    terrain: [1, 2, 12, 19, 26], obstacle: 'cliff' },
  { name: 'Great Smoky Mountains', title: 'Red Eyes in the Mist', size: 7, danger: 10, allies: ['mothman'],
    story: 'Suspicious footprints disappear at the creek. Above the fog, Mothman flashes his red eyes twice, showing you which bank the ranger patrol skipped.',
    aid: 'Follow Mothman’s signal', end: 'On the far bank, small prints appear again. One of your family left a pinecone pointing west.',
    terrain: [1, 8, 15, 29, 36, 43], obstacle: 'creek' },
  { name: 'Yellowstone', title: 'Footprints in the Steam', size: 8, danger: 13, allies: ['wendigo'],
    story: 'The rangers find suspicious footprints that end at the steaming flats. A Wendigo steps out of the snow and brushes frost from a safe boardwalk plank.',
    aid: 'Follow the Wendigo’s boardwalk', end: 'You cross the steam as Vale calls her team toward the coast.',
    terrain: [3, 4, 12, 20, 44, 52, 60], obstacle: 'hot spring' },
  { name: 'Olympic', title: 'The Whirlpool Coast', size: 8, danger: 14, allies: ['nessie', 'kraken', 'siren'],
    story: 'Suspicious footprints stop at the tide line. The Loch Ness Monster ferries you through the breakers, the Kraken holds a whirlpool open, and the sirens sing whenever a safe rock rises above the water.',
    aid: 'Follow the sirens through the whirlpool', end: 'The Kraken lowers you onto dry ground. Your family left fresh footprints above the high tide line.',
    terrain: [9, 10, 13, 14, 17, 22, 41, 46, 49, 50, 53, 54], obstacle: 'whirlpool', tide: true },
  { name: 'Mount Rainier', title: 'The Crop Circle Signal', size: 8, danger: 16, allies: ['alien', 'bigfoot'],
    story: 'Suspicious footprints run into a field of crop circles below Rainier. Green aliens descend in UFOs. Their circles mark safe ground, and they shine a beam down the route your family took.',
    aid: 'Read the aliens’ crop circles', end: 'Vale lowers her radio when she sees the little footprints beside yours. She sends her team back down the mountain. You follow those tracks into the trees, and your family is there.' ,
    crop: [10, 13, 18, 21, 42, 45] }
];

const $ = id => document.getElementById(id);
let mode = 'story';
const skins = [
  { id: 'bigfoot', name: 'Bigfoot', requirement: 'Available from the start' },
  { id: 'snowman', name: 'Abominable Snowman', achievement: 'snow', requirement: 'Clear Yellowstone in Story Mode' },
  { id: 'skunkape', name: 'Skunk Ape', achievement: 'tide', requirement: 'Clear Olympic in Story Mode' }
];
const achievements = [
  { id: 'first', name: 'First Footprints', requirement: 'Clear your first Story chapter', earns: () => mode === 'story' },
  { id: 'unseen', name: 'Gone Without a Trace', requirement: 'Clear a board without a sighting', earns: () => hits === 0 },
  { id: 'friends', name: 'A Little Help', requirement: 'Clear a board after using an ally hint', earns: () => aidUsed },
  { id: 'snow', name: 'Snow Tracks', requirement: 'Clear Yellowstone in Story Mode', earns: () => mode === 'story' && stage === 3 },
  { id: 'tide', name: 'Swamp Stomper', requirement: 'Clear Olympic in Story Mode', earns: () => mode === 'story' && stage === 4 },
  { id: 'home', name: 'Home at Last', requirement: 'Finish Story Mode', earns: () => mode === 'story' && stage === parks.length - 1 },
  { id: 'wanderer', name: 'Weekend Wanderer', requirement: 'Clear three different parks in Free Play', earns: save => save.freeParks.length >= 3 }
];

const saveKey = 'bigfoot-save-files-v1';
const emptySave = () => ({ name: '', unlocked: 0, storyParks: [], freeParks: [], achievements: [], skin: 'bigfoot' });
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
  $('saves').showModal();
}

const speakers = {
  bigfoot: 'Bigfoot', ranger: 'Ranger Mara Vale', chupacabra: 'Chupacabra',
  mothman: 'Mothman', wendigo: 'Wendigo', nessie: 'Nessie', kraken: 'Kraken',
  siren: 'Siren', alien: 'Green Alien', cub: 'Little Foot'
};

const scenes = [
  {
    arrival: [['ranger', 'Base, I’ve got a blurry picture and two sets of suspicious footprints. Take the trail slowly.'], ['bigfoot', 'One set is too small to be mine. Hang on, kiddo. I’m coming.']],
    departure: [['bigfoot', 'The little prints head south. Guess I’m taking the long way home.']]
  },
  {
    arrival: [['chupacabra', 'You leave suspicious footprints everywhere. Has anyone ever offered you shoes?'], ['bigfoot', 'Once. They offered me the boxes.'], ['chupacabra', 'I’ll brush out the tracks. Step where I tap my claw.']],
    departure: [['chupacabra', 'See that moth-wing mark on the canyon wall? A friend in the Smokies left it. Follow it.']]
  },
  {
    arrival: [['bigfoot', 'The suspicious footprints stop at the creek. Can you see across?'], ['mothman', 'Two flashes means the bank is clear. Three means I blinked by mistake.']],
    departure: [['mothman', 'Someone left you a pinecone on the far bank. It points west.'], ['bigfoot', 'That’s how my kid leaves me directions.']]
  },
  {
    arrival: [['wendigo', 'The rangers found suspicious footprints by the steam vents. The frost-free planks are the ones you want.'], ['bigfoot', 'I can barely see my toes. Glad you’re here.']],
    departure: [['ranger', 'The prints are headed toward the coast. Stay together when you reach the water.']]
  },
  {
    arrival: [['bigfoot', 'Suspicious footprints stop right at the tide line. Anyone here know how to swim?'], ['nessie', 'Hop on. I’ll get you through the breakers.'], ['kraken', 'I’ll hold the current back. Keep those feet out of the whirlpool.'], ['siren', 'Each time I sing, look for a rock above the water.']],
    departure: [['kraken', 'Dry land! You can let go of my tentacle now.'], ['bigfoot', 'There are fresh little footprints above the tide. I’m close.']]
  },
  {
    arrival: [['alien', 'We studied your suspicious footprints from orbit. Yours were easy to spot.'], ['bigfoot', 'Did you see smaller ones?'], ['alien', 'We did. The crop circles mark safe ground. Follow our lights toward the trees.']],
    departure: [['ranger', 'Base, I found little footprints next to the big ones. Let’s give this family some room.'], ['cub', 'I knew you’d find my tracks!'], ['bigfoot', 'Even in the dark. Come on, let’s go home.']]
  }
];

let sceneLines, scenePosition, afterScene;

function playerSkin() {
  return skins.find(option => option.id === currentSave().skin && canEquip(option)) || skins[0];
}

function showConversation(lines, done) {
  sceneLines = lines;
  scenePosition = 0;
  afterScene = done;
  $('conversation-scene').style.backgroundImage = `linear-gradient(0deg,#0c211a66,#142b1633),url('assets/park-${stage}.webp')`;
  renderConversation();
  $('conversation').showModal();
}

function renderConversation() {
  const [speaker, line] = sceneLines[scenePosition];
  $('conversation-title').textContent = speakers[speaker];
  $('conversation-line').textContent = line;
  $('conversation-portrait').src = `assets/${speaker === 'bigfoot' ? playerSkin().id : speaker}.webp`;
  $('conversation-next').textContent = scenePosition === sceneLines.length - 1 ? 'Continue' : 'Next';
}

function closeConversation() {
  $('conversation').close();
  const done = afterScene;
  afterScene = undefined;
  done?.();
}

function home() {
  $('game').hidden = true;
  $('journal').hidden = true;
  $('menu').hidden = false;
  $('selection').hidden = true;
  window.scrollTo(0, 0);
}

function canEquip(skin) {
  return !skin.achievement || currentSave().achievements.includes(skin.achievement);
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
    state.textContent = currentSave().achievements.includes(item.id) ? 'Unlocked' : 'Locked';
    card.append(title, detail, state);
    return card;
  }));
  $('skins').replaceChildren(...skins.map(skin => {
    const card = document.createElement('article');
    const img = document.createElement('img');
    const title = document.createElement('strong');
    const detail = document.createElement('p');
    const button = document.createElement('button');
    const equipped = currentSave().skin === skin.id;
    card.className = 'collection-card skin-card';
    img.src = `assets/${skin.id}.webp`;
    img.alt = skin.name;
    title.textContent = skin.name;
    detail.textContent = skin.requirement;
    button.textContent = equipped ? 'Equipped' : canEquip(skin) ? 'Equip' : 'Locked';
    button.setAttribute('aria-label', `${button.textContent} ${skin.name}`);
    button.disabled = equipped || !canEquip(skin);
    button.onclick = () => {
      currentSave().skin = skin.id;
      persist();
      showJournal();
    };
    card.append(img, title, detail, button);
    return card;
  }));
}

const creditCards = [
  ['PRESENTS', 'Feather Rock Productions'],
  ['IN ASSOCIATION WITH', 'Team INSPIRE']
];
let creditIndex = 0;
let creditTimer;
let firstCredits = true;

function closeCredits() {
  clearTimeout(creditTimer);
  $('credits').close();
  if (firstCredits) {
    firstCredits = false;
    showSaves();
  }
}
function renderCredit() {
  clearTimeout(creditTimer);
  const [label, title] = creditCards[creditIndex];
  $('credits-label').textContent = label;
  $('credits-title').textContent = title;
  $('inspire-link').hidden = creditIndex === 0;
  $('credit-next').textContent = creditIndex === 0 ? 'Next' : 'Continue';
  if (!window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
    creditTimer = setTimeout(advanceCredit, 5500);
  }
}
function advanceCredit() {
  creditIndex++;
  if (creditIndex === creditCards.length) closeCredits();
  else renderCredit();
}
function openCredits() {
  creditIndex = 0;
  $('credits').showModal();
  renderCredit();
}

let stage, level, tiles, buttons, start, exit, width, hits, marking, ended, aidUsed, route, connected;
const limit = () => mode === 'story' ? 3 : Infinity;

function selection(nextMode) {
  mode = nextMode;
  $('journal').hidden = true;
  $('menu').hidden = false;
  $('game').hidden = true;
  $('selection').hidden = false;
  $('selection-title').textContent = mode === 'story' ? 'Story chapters' : 'Free Play · Choose a park';
  $('parks').replaceChildren(...parks.map((park, index) => {
    const button = document.createElement('button');
    button.className = 'park-card';
    button.style.backgroundImage = `linear-gradient(0deg,#0a170ff0,#0a170f34),url('assets/park-${index}.webp')`;
    button.disabled = mode === 'story' && index > currentSave().unlocked;
    const subtitle = document.createElement('small');
    subtitle.textContent = button.disabled ? 'Locked' : mode === 'story' ? park.title : `${park.size} × ${park.size} · Unlimited sightings`;
    button.append(park.name, subtitle);
    button.onclick = () => launch(index);
    return button;
  }));
  $('selection').scrollIntoView({ block: 'nearest' });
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
  for (const tile of candidates.slice(0, level.danger)) tile.danger = true;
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
  const queue = [start];
  connected = new Set(queue);
  for (const index of queue) {
    for (const i of neighbors(index)) {
      if (connected.has(i) || !tiles[i].open || tiles[i].danger || tiles[i].blocked) continue;
      connected.add(i);
      queue.push(i);
    }
  }
}

function render() {
  updatePath();
  tiles.forEach((tile, index) => {
    const button = buttons[index];
    const role = index === start ? 'start' : index === exit ? 'exit' : tile.cache ? 'cache' : '';
    button.className = ['tile', role, tile.blocked && 'blocked', tile.open && 'open', tile.marked && 'marked',
      tile.open && tile.danger && 'hit', connected.has(index) && 'connected'].filter(Boolean).join(' ');
    let glyph = role === 'exit' ? '✦' : tile.cache ? '◎' : '';
    let label = role === 'exit' ? 'Exit, covered' : tile.cache ? 'Crop circle, covered' : 'Covered';
    if (tile.blocked) {
      glyph = level.tide ? '◉' : '≋';
      label = level.obstacle;
    } else if (tile.marked) {
      glyph = '⚑';
      label = 'Marked';
    } else if (tile.open) {
      glyph = tile.danger ? '' : tile.count || ({ cache: '◎', start: '◈', exit: '✦' }[role] || '');
      label = tile.danger ? 'Bear trap' : `${role ? role + ', ' : ''}${tile.count} adjacent bear traps`;
    }
    button.textContent = glyph;
    button.dataset.count = tile.open && !tile.danger ? tile.count : '';
    button.setAttribute('aria-label', `Row ${Math.floor(index / width) + 1}, column ${index % width + 1}. ${label}`);
    button.disabled = Boolean(tile.blocked);
  });
  $('meter').textContent = mode === 'story' ? `Sightings ${hits} / 3` : `Sightings ${hits} · Unlimited`;
  $('hazards').textContent = `${tiles.filter(tile => tile.danger).length} bear traps · ${tiles.filter(tile => tile.marked).length} marked`;
  $('aid').disabled = aidUsed || ended;
}

function act(index, mark = marking) {
  const tile = tiles[index];
  if (ended || tile.open || tile.blocked) return;
  if (mark) {
    tile.marked = !tile.marked;
    $('status').textContent = tile.marked ? 'Suspicious spot marked.' : 'Marker removed.';
  } else if (tile.marked) {
    $('status').textContent = 'Remove the marker before revealing this tile.';
  } else if (tile.danger) {
    tile.open = true;
    hits++;
    $('status').textContent = level.tide ? 'A trap snapped. A ranger boat heard it through the spray.' : 'A trap snapped. A ranger heard it.';
  } else {
    openTile(index);
    $('status').textContent = index === exit ? 'Connect the exit to your starting tile.' : 'Keep following the safe ground.';
  }
  render();
  checkResult();
}

function checkResult() {
  if (hits >= limit()) finish(false);
  else if (connected.has(exit)) finish(true);
}

function finish(won) {
  ended = true;
  const finalChapter = stage === parks.length - 1;
  const earned = [];
  if (won) {
    const save = currentSave();
    const cleared = mode === 'story' ? save.storyParks : save.freeParks;
    if (!cleared.includes(stage)) cleared.push(stage);
    if (mode === 'story') save.unlocked = Math.max(save.unlocked, Math.min(stage + 1, parks.length - 1));
    for (const item of achievements) {
      if (!save.achievements.includes(item.id) && item.earns(save)) {
        save.achievements.push(item.id);
        const skin = skins.find(option => option.achievement === item.id);
        earned.push(skin ? `${item.name} and the ${skin.name} skin` : item.name);
      }
    }
    persist();
  }
  $('result-title').textContent = won ? finalChapter && mode === 'story' ? 'Home at last' : 'You made it through' : 'The rangers closed in';
  $('result-text').textContent = won ? mode === 'story' ? level.end : 'Your safe route is complete.' : 'Try another route and watch the numbered clues.';
  if (earned.length) $('result-text').textContent += ` Unlocked: ${earned.join(', ')}.`;
  $('again').textContent = won && mode === 'story' && !finalChapter ? 'Next chapter' : won ? 'Play again' : 'Try again';
  $('again').onclick = () => {
    $('result').close();
    const nextChapter = won && mode === 'story' && !finalChapter;
    launch(nextChapter ? stage + 1 : stage, nextChapter);
  };
  $('aid').disabled = true;
  const showResult = () => $('result').showModal();
  if (won && mode === 'story') showConversation(scenes[stage].departure, showResult);
  else showResult();
}

function setMark(value) {
  marking = value;
  $('boots').setAttribute('aria-pressed', String(!value));
  $('flag').setAttribute('aria-pressed', String(value));
}

function launch(index, arrival = true) {
  stage = index;
  level = parks[index];
  width = level.size;
  hits = 0;
  ended = false;
  aidUsed = false;
  setMark(false);
  generate();
  openTile(start);
  updatePath();
  while (connected.has(exit)) {
    generate();
    openTile(start);
    updatePath();
  }
  $('menu').hidden = true;
  $('game').hidden = false;
  $('mission').style.backgroundImage = `linear-gradient(90deg,#0a170fe8,#0a170f35),url('assets/park-${index}.webp')`;
  $('chapter').textContent = mode === 'story' ? `CHAPTER ${index + 1} / ${parks.length}` : 'FREE PLAY';
  $('park').textContent = level.name;
  $('subtitle').textContent = mode === 'story' ? level.title : 'Find a safe trail on a fresh board';
  $('speaker').textContent = mode === 'story' ? 'ON THE TRAIL' : 'TRAIL GUIDE';
  $('story').textContent = mode === 'story' ? level.story : 'All parks are open. Take your time and follow the numbered clues to the exit.';
  $('aid').textContent = mode === 'story' ? level.aid : 'Reveal one safe step';
  const skin = playerSkin();
  $('talk').hidden = mode !== 'story';
  $('board').dataset.park = index;
  $('board').style.setProperty('--player-image', `url('assets/${skin.id}.webp')`);
  $('portraits').replaceChildren(...['bigfoot', ...level.allies.filter(name => name !== 'bigfoot')].map(name => {
    const sprite = document.createElement('img');
    sprite.src = `assets/${name === 'bigfoot' ? skin.id : name}.webp`;
    sprite.alt = { nessie: 'Loch Ness Monster', alien: 'Green alien', bigfoot: skin.name }[name] || name;
    return sprite;
  }));
  $('status').textContent = 'Connect Bigfoot’s starting tile to the exit.';
  $('board').style.gridTemplateColumns = `repeat(${width}, minmax(0, 1fr))`;
  buttons = tiles.map(tile => {
    const button = document.createElement('button');
    button.onclick = () => act(tile.index);
    button.oncontextmenu = event => {
      event.preventDefault();
      act(tile.index, true);
    };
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
  if (arrival && mode === 'story') showConversation(scenes[stage].arrival);
}

$('campaign').onclick = () => selection('story');
$('free').onclick = () => selection('free');
$('home').onclick = home;
$('save-switch').onclick = showSaves;
$('collection').onclick = showJournal;
$('credits-replay').onclick = openCredits;
$('credit-next').onclick = advanceCredit;
$('credit-skip').onclick = closeCredits;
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
$('result').addEventListener('cancel', event => event.preventDefault());
$('retry').onclick = () => launch(stage, false);
$('talk').onclick = () => showConversation(scenes[stage].arrival);
$('conversation-next').onclick = () => {
  scenePosition++;
  if (scenePosition === sceneLines.length) closeConversation();
  else renderConversation();
};
$('conversation-skip').onclick = closeConversation;
$('conversation').addEventListener('cancel', event => {
  event.preventDefault();
  closeConversation();
});
$('boots').onclick = () => setMark(false);
$('flag').onclick = () => setMark(true);
$('aid').onclick = () => {
  const next = route.find(index => !tiles[index].open);
  if (next === undefined) return;
  aidUsed = true;
  tiles[next].marked = false;
  openTile(next);
  $('status').textContent = 'One safe tile revealed.';
  render();
  checkResult();
};

openCredits();
