'use strict';

// All shipped media, with the opening screens and music first.
const startupMedia = [
  "assets/credit-feather-rock.webp",
  "assets/credit-inspire-logo.webp",
  "assets/credits-overlook.webp",
  "assets/audio/opening-credits.mp3",
  "assets/audio/woodland-theme.mp3",
  "assets/menu-leaf-cast.webp?v=smile-with-teeth",
  "assets/menu-leaf-cast-portrait.webp?v=smile-with-teeth",
  "assets/alien-comic-listen.webp",
  "assets/alien.webp",
  "assets/bear-trap.svg",
  "assets/bigfoot-comic-listen.webp",
  "assets/bigfoot-comic-speak.webp",
  "assets/bigfoot-concern.webp",
  "assets/bigfoot-creek-ask.webp",
  "assets/bigfoot-creek-listen.webp",
  "assets/bigfoot-creek-relief.webp",
  "assets/bigfoot-eyeline-concern.webp",
  "assets/bigfoot-eyeline-listen.webp",
  "assets/bigfoot-eyeline-open.webp",
  "assets/bigfoot-eyeline-relief.webp",
  "assets/bigfoot-eyeline-talk.webp",
  "assets/bigfoot-hopeful.webp",
  "assets/bigfoot-listen-close.webp",
  "assets/bigfoot-relieved.webp",
  "assets/bigfoot-resolve.webp",
  "assets/bigfoot-shore-listen.webp",
  "assets/bigfoot-shore-speak.webp",
  "assets/bigfoot-worried.webp",
  "assets/bigfoot.webp",
  "assets/chupacabra-comic-listen.webp",
  "assets/chupacabra-comic-speak.webp",
  "assets/chupacabra-look-up.webp",
  "assets/chupacabra.webp",
  "assets/cub-comic-listen.webp",
  "assets/cub-comic-speak.webp",
  "assets/cub-curious.webp",
  "assets/cub-joy.webp",
  "assets/cub.webp",
  "assets/forest-floor.webp",
  "assets/hero.webp",
  "assets/home-at-last.webp",
  "assets/kraken-comic-listen.webp",
  "assets/kraken-guide.webp",
  "assets/kraken-in-water.webp",
  "assets/kraken.webp",
  "assets/menu-mothman.webp",
  "assets/menu-ranger-mary.webp",
  "assets/menu-wendigo.webp",
  "assets/mothman-comic-listen.webp",
  "assets/mothman-comic-speak.webp",
  "assets/mothman-creek-guide.webp",
  "assets/mothman-guide.webp",
  "assets/mothman-watchful.webp",
  "assets/mothman.webp",
  "assets/mrs-bigfoot-leaf-mantle.webp",
  "assets/mrs-bigfoot.webp",
  "assets/nessie-coast-portrait.webp",
  "assets/nessie-comic-listen.webp",
  "assets/nessie-comic-speak.webp",
  "assets/nessie-dialogue.webp",
  "assets/nessie-in-water.webp",
  "assets/nessie.webp",
  "assets/park-0.webp",
  "assets/park-1.webp",
  "assets/park-2.webp",
  "assets/park-3.webp",
  "assets/park-4-kraken.webp",
  "assets/park-4-nessie.webp",
  "assets/park-4-siren.webp",
  "assets/park-4-water-cast.webp",
  "assets/park-4.webp",
  "assets/park-5.webp",
  "assets/pip.webp",
  "assets/prologue-cover.webp",
  "assets/prologue-flood.webp",
  "assets/prologue-rescue-panel-7.webp",
  "assets/prologue-rescue-safe-bank.webp",
  "assets/prologue-rescue.webp",
  "assets/prologue-tracks.webp",
  "assets/ranger-alert.webp",
  "assets/ranger-comic-listen.webp",
  "assets/ranger-comic-speak.webp",
  "assets/ranger-farewell.webp",
  "assets/ranger-field-radio.webp",
  "assets/ranger-little-foot.webp",
  "assets/ranger-look-up.webp",
  "assets/ranger-reassure.webp",
  "assets/ranger-soft.webp",
  "assets/ranger.webp",
  "assets/siren-in-water.webp",
  "assets/siren.webp",
  "assets/skunkape.webp",
  "assets/snowman.webp",
  "assets/story-0.webp",
  "assets/story-1.webp",
  "assets/story-2.webp",
  "assets/story-3.webp",
  "assets/story-4.webp",
  "assets/story-5.webp",
  "assets/story-wide-3.webp",
  "assets/story-wide-4.webp",
  "assets/story-wide-5.webp",
  "assets/wendigo-comic-listen.webp",
  "assets/wendigo-folded.webp",
  "assets/wendigo-guide.webp",
  "assets/wendigo-trail-guide.webp",
  "assets/wendigo.webp",
];

async function loadGameMedia() {
  const modal = document.getElementById('game-loading');
  const progress = document.getElementById('loading-progress');
  const status = document.getElementById('loading-status');
  const controller = new AbortController();
  let next = 0;
  let completed = 0;
  progress.max = startupMedia.length;
  modal.showModal();

  // Allow startup to recover on offline or unusually slow connections.
  const deadline = setTimeout(() => controller.abort(), 30000);
  async function warmWorker() {
    while (next < startupMedia.length && !controller.signal.aborted) {
      const path = startupMedia[next++];
      try {
        if (path.startsWith('assets/audio/')) {
          await woodlandAudio.preload(path, controller.signal);
        } else {
          const response = await fetch(path, { cache: 'force-cache', signal: controller.signal });
          if (!response.ok) throw new Error(`Media request failed: ${response.status}`);
          await response.arrayBuffer();
        }
      } catch {
        // Failed files can still load normally when the relevant screen opens.
      }
      completed++;
      progress.value = completed;
      status.textContent = `${Math.round(completed / startupMedia.length * 100)}%`;
    }
  }
  try {
    await Promise.all(Array.from({ length: 6 }, warmWorker));
  } finally {
    clearTimeout(deadline);
    modal.close();
  }
}
