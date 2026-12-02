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
let unlocked = 0;
try {
  unlocked = Math.max(0, Math.min(parks.length - 1, Number(localStorage.getItem('bigfoot-chapter')) || 0));
} catch {}
let stage, level, tiles, buttons, start, exit, width, hits, marking, ended, aidUsed, route, connected;
const limit = () => mode === 'story' ? 3 : Infinity;

function selection(nextMode) {
  mode = nextMode;
  $('menu').hidden = false;
  $('game').hidden = true;
  $('selection').hidden = false;
  $('selection-title').textContent = mode === 'story' ? 'Story chapters' : 'Free Play · Choose a park';
  $('parks').replaceChildren(...parks.map((park, index) => {
    const button = document.createElement('button');
    button.className = 'park-card';
    button.style.backgroundImage = `linear-gradient(0deg,#0a170ff0,#0a170f34),url('assets/park-${index}.webp')`;
    button.disabled = mode === 'story' && index > unlocked;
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
      glyph = tile.danger ? '!' : tile.count || ({ cache: '◎', start: '◈', exit: '✦' }[role] || '');
      label = tile.danger ? 'Hazard' : `${role ? role + ', ' : ''}${tile.count} adjacent hazards`;
    }
    button.textContent = glyph;
    button.dataset.count = tile.open && !tile.danger ? tile.count : '';
    button.setAttribute('aria-label', `Row ${Math.floor(index / width) + 1}, column ${index % width + 1}. ${label}`);
    button.disabled = Boolean(tile.blocked);
  });
  $('meter').textContent = mode === 'story' ? `Sightings ${hits} / 3` : `Sightings ${hits} · Unlimited`;
  $('hazards').textContent = `${tiles.filter(tile => tile.danger).length} hazards · ${tiles.filter(tile => tile.marked).length} marked`;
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
    $('status').textContent = level.tide ? 'A ranger boat spotted you in the spray.' : 'A ranger spotted you.';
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
  if (won && mode === 'story') {
    unlocked = Math.max(unlocked, Math.min(stage + 1, parks.length - 1));
    try { localStorage.setItem('bigfoot-chapter', String(unlocked)); } catch {}
  }
  $('result-title').textContent = won ? finalChapter && mode === 'story' ? 'Home at last' : 'You made it through' : 'The rangers closed in';
  $('result-text').textContent = won ? mode === 'story' ? level.end : 'Your safe route is complete.' : 'Try another route and watch the numbered clues.';
  $('again').textContent = won && mode === 'story' && !finalChapter ? 'Next chapter' : won ? 'Play again' : 'Try again';
  $('again').onclick = () => {
    $('result').close();
    launch(won && mode === 'story' && !finalChapter ? stage + 1 : stage);
  };
  $('aid').disabled = true;
  $('result').showModal();
}

function setMark(value) {
  marking = value;
  $('boots').setAttribute('aria-pressed', String(!value));
  $('flag').setAttribute('aria-pressed', String(value));
}

function launch(index) {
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
  $('portraits').replaceChildren(...level.allies.map(name => {
    const sprite = document.createElement('img');
    sprite.src = `assets/${name}.webp`;
    sprite.alt = { nessie: 'Loch Ness Monster', alien: 'Green alien', bigfoot: 'Bigfoot' }[name] || name;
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
}

$('campaign').onclick = () => selection('story');
$('free').onclick = () => selection('free');
$('home').onclick = () => {
  $('game').hidden = true;
  $('menu').hidden = false;
  $('selection').hidden = true;
  window.scrollTo(0, 0);
};
$('parks-back').onclick = () => {
  $('result').close();
  selection(mode);
};
$('result').addEventListener('cancel', event => event.preventDefault());
$('retry').onclick = () => launch(stage);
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
