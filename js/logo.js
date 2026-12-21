/*
  NumForge logo mark (V2: CRT monitor hammer with pixel eyes). Fill follows the text colour.
  The eyes read "1 1" (both open). At random moments the left eye turns into a "0": a wink.
*/
const LOGO_MARK = '<svg class="mark" viewBox="0 0 200 204" role="img" aria-label="NumForge logo"><g fill="currentColor"><g class="head">'
 + '<path fill-rule="evenodd" d="M29 6 H139 V98 H29 Z M47 18 H121 A6 6 0 0 1 127 24 V70 A6 6 0 0 1 121 76 H47 A6 6 0 0 1 41 70 V24 A6 6 0 0 1 47 18 Z M113 84 H124 V91 H113 Z"/>'
 + '<polygon points="143,16 171,28 171,72 143,84"/>'
 // left eye, open: "1"
 + '<g class="eye-open"><rect x="67" y="37" width="5" height="20"/><rect x="63" y="40" width="4" height="4"/><rect x="63" y="53" width="13" height="4"/></g>'
 // left eye, winking: "0"
 + '<path class="eye-wink" fill-rule="evenodd" d="M62 37 H77 V57 H62 Z M66 41 H73 V53 H66 Z"/>'
 // right eye: always "1"
 + '<g><rect x="95" y="37" width="5" height="20"/><rect x="91" y="40" width="4" height="4"/><rect x="91" y="53" width="13" height="4"/></g>'
 + '</g>'
 + '<g class="tie"><polygon points="72,102 96,102 91,118 77,118"/>'
 + '<polygon points="77,122 91,122 99,178 84,198 69,178"/></g>'
 + '</g></svg>';
document.querySelectorAll('[data-logo]').forEach(el => el.insertAdjacentHTML('afterbegin', LOGO_MARK));

/*
  Head tilt + wink, every 3 to 9 seconds at random.
  The motion is simulated with springs instead of hand-made keyframes, so it
  eases like a spline: a quick anticipation dip, a snappy swing that overshoots
  and settles, a hold while winking, then a snap back that settles. The tie is
  a little pendulum hanging from the knot, so it lags behind the head
  (follow-through). Squash and stretch follow the head's speed.
  The left eye does not just swap: the "1" squeezes shut, then the "0" pops in
  with a small overshoot, and the reverse when it opens.
*/
const DUR = 1000; // ms

function simulate() {
  // target angle (degrees) over time: anticipation, tilt, return
  const target = t => t < 70 ? 5 : t < 470 ? -10 : 0;
  const head = { x: 0, v: 0, k: 900, c: 26 };   // stiff, underdamped -> snappy overshoot
  const tie = { x: 0, v: 0, k: 520, c: 14 };     // looser -> swings and lags
  const frames = [], dt = 1, step = 16;
  let prevV = 0;
  for (let t = 0; t <= DUR; t += dt) {
    const s = dt / 1000;
    const a = head.k * (target(t) - head.x) - head.c * head.v;
    head.v += a * s; head.x += head.v * s;
    // pendulum driven by the head's angular acceleration (it gets "left behind")
    const acc = (head.v - prevV) / s; prevV = head.v;
    const ta = -tie.k * tie.x - tie.c * tie.v - acc * 0.4;
    tie.v += ta * s; tie.x += tie.v * s;
    if (t % step === 0 || t === DUR) {
      const speed = Math.min(1, Math.abs(head.v) / 260);
      frames.push({ t, head: head.x, tie: tie.x, sq: speed });
    }
  }
  const last = frames[frames.length - 1]; last.head = 0; last.tie = 0; last.sq = 0;
  return frames;
}
const FRAMES = simulate();
const headKeys = FRAMES.map(f => ({ offset: f.t / DUR,
  transform: `rotate(${f.head.toFixed(2)}deg) scale(${(1 - f.sq * .04).toFixed(3)},${(1 + f.sq * .05).toFixed(3)})` }));
const tieKeys = FRAMES.map(f => ({ offset: f.t / DUR, transform: `rotate(${f.tie.toFixed(2)}deg)` }));

const SNAP = 'cubic-bezier(.2,.9,.3,1.35)'; // ease-out spline with overshoot
const SHUT = 'cubic-bezier(.5,0,.9,.4)';   // quick ease-in to close
function eye(open, wink, at, closing) {
  // closing: "1" squeezes shut, "0" pops in. Opening: the reverse.
  const out = closing ? open : wink, inn = closing ? wink : open;
  out.animate([{ transform: 'scale(1,1)', opacity: 1 }, { transform: 'scale(1.15,.08)', opacity: 1 }, { opacity: 0, transform: 'scale(1.15,.08)' }],
    { duration: 80, delay: at, easing: SHUT, fill: 'forwards' });
  inn.animate([{ transform: 'scale(1.2,.1)', opacity: 1 }, { transform: 'scale(.96,1.08)', opacity: 1, offset: .6 }, { transform: 'scale(1,1)', opacity: 1 }],
    { duration: 190, delay: at + 70, easing: SNAP, fill: 'forwards' });
}
function play() {
  document.querySelectorAll('svg.mark').forEach(svg => {
    svg.querySelector('.head').animate(headKeys, { duration: DUR, easing: 'linear' });
    svg.querySelector('.tie').animate(tieKeys, { duration: DUR, easing: 'linear' });
    const open = svg.querySelector('.eye-open'), wink = svg.querySelector('.eye-wink');
    eye(open, wink, 150, true);   // wink as the head lands
    eye(open, wink, 520, false);  // open as it swings back
  });
}
(function loop() {
  if (matchMedia('(prefers-reduced-motion: reduce)').matches || !Element.prototype.animate) return;
  setTimeout(() => { if (!document.hidden) play(); loop(); }, 3000 + Math.random() * 6000);
})();
