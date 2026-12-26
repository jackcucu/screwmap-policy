// The laptop on the front page: mark screws, then put them back, the way the app does it.
// The circles are what the app found on this photo. scripts/make-demo.mjs writes them to screws.js.
import { screws } from './screws.js';

const photo = document.querySelector('.photo'), panel = document.querySelector('.panel');
const marks = new Map(), back = new Set(), refused = new Set();
let kind = 'A', isBack = false, offer = null, lastAdded = [];

const count = (n, word = 'screw') => `${n} ${word}${n === 1 ? '' : 's'}`;
const spots = screws.map(({ x, y }, i) => {
  const spot = document.createElement('button');
  spot.type = 'button';
  spot.className = 'spot';
  spot.style.left = `${x * 100}%`;
  spot.style.top = `${y * 100}%`;
  spot.append(document.createElement('span'));
  spot.addEventListener('click', () => tap(i));
  photo.append(spot);
  return spot;
});

function tap(i) {
  if (isBack) {
    back.has(i) ? back.delete(i) : back.add(i);
  } else if (marks.has(i)) {
    marks.delete(i);
    offer = null;
  } else {
    marks.set(i, kind);
    const more = refused.has(kind) ? [] : screws[i].like.filter((n) => !marks.has(n));
    offer = more.length ? { kind, more } : null;
    lastAdded = [];
  }
  draw();
}

function part(html) {
  const box = document.createElement('template');
  box.innerHTML = html;
  return box.content.firstElementChild;
}

function button(label, action, name = '') {
  const b = document.createElement('button');
  b.type = 'button';
  b.className = name;
  b.append(label);
  b.addEventListener('click', () => { action(); draw(); });
  return b;
}

function draw() {
  spots.forEach((spot, i) => {
    const mark = marks.get(i), isLike = !isBack && offer?.more.includes(i);
    spot.hidden = isBack && !mark;
    spot.toggleAttribute('data-back', isBack && back.has(i));
    for (const [name, value] of [['kind', mark], ['like', isLike && offer.kind]]) value ? spot.dataset[name] = value : delete spot.dataset[name];
    spot.firstChild.textContent = isBack && back.has(i) ? '✓' : mark ?? '';
    spot.setAttribute('aria-label', isBack ? `Screw ${mark}, ${back.has(i) ? 'back in' : 'not back yet'}` : mark ? `Screw ${mark}. Take the mark off` : `Likely screw ${i + 1}. Mark it as screw ${kind}`);
  });

  const sides = part('<div class="sides" role="group" aria-label="What you’re doing"></div>');
  const apart = button('Take apart', () => { isBack = false; back.clear(); });
  const together = button('Put back', () => { isBack = true; offer = null; });
  apart.setAttribute('aria-pressed', !isBack);
  together.setAttribute('aria-pressed', isBack);
  together.disabled = !marks.size;
  sides.append(apart, together);
  const text = part('<p class="count" role="status"></p>'), hint = part('<p class="fine"></p>');
  const parts = [sides];

  if (isBack) {
    const left = marks.size - back.size;
    text.textContent = left ? `Take ${count(marks.size)} from cup 1` : `${marks.size === 1 ? 'It’s' : `All ${marks.size} are`} back in. None left over.`;
    hint.textContent = left ? `Tap each one as it goes in. ${back.size} of ${marks.size} back in.` : 'That’s the whole idea.';
    parts.push(text, hint);
    if (left) parts.push(button('All of them are in', () => marks.forEach((_, i) => back.add(i))));
  } else {
    const kinds = part('<div class="kinds" role="group" aria-label="Which screw"></div>');
    for (const letter of ['A', 'B']) {
      const b = button(`Screw ${letter}`, () => { kind = letter; });
      b.prepend(part(`<span class="badge ${letter.toLowerCase()}" aria-hidden="true">${letter}</span>`));
      b.setAttribute('aria-pressed', kind === letter);
      kinds.append(b);
    }
    text.textContent = marks.size ? `Put ${marks.size === 1 ? 'it' : 'them'} in cup 1` : 'Tap a circle to mark that screw.';
    parts.push(kinds, text);
    if (offer) {
      const row = part('<div class="offer"></div>');
      row.append(
        button(`Mark ${offer.more.length} more like it`, () => { lastAdded = offer.more; offer.more.forEach((n) => marks.set(n, offer.kind)); offer = null; }, 'yes'),
        button('No', () => { refused.add(offer.kind); offer = null; }),
      );
      parts.push(row);
    } else if (lastAdded.length) {
      parts.push(button('Undo', () => { lastAdded.forEach((n) => marks.delete(n)); lastAdded = []; }));
    }
    hint.textContent = marks.size ? `${count(marks.size)} marked. Pick Screw B for a different kind, or go to Put back.` : 'The circles are the app’s guesses on this photo. It missed some screws, and in the app you can tap those too.';
    parts.push(hint);
  }
  if (marks.size) parts.push(button('Start again', () => { marks.clear(); back.clear(); refused.clear(); offer = null; lastAdded = []; isBack = false; kind = 'A'; }, 'again'));

  // Keeps the keyboard where it was, because every button is made again.
  const place = [...panel.querySelectorAll('button')].indexOf(document.activeElement);
  panel.replaceChildren(...parts);
  if (place >= 0) (panel.querySelectorAll('button')[place] ?? panel.querySelector('button')).focus();
}
draw();
