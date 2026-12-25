// Fine graduations and hand-drawn zodiac glyphs stay crisp at any pixel ratio.
const signs = [
  'M-10 0C-16-14 0-19 0 10C0-19 16-14 10 0',
  'M-11-10Q-3 3 0-4Q6-2 11-10M0-4a7.5 7.5 0 1 0 .1 0',
  'M-10-10Q0-6 10-10M-10 10Q0 6 10 10M-5-8V8M5-8V8',
  'M11-5C-5-14-16-2-6 1A4 4 0 1 0-9-5M-11 5C5 14 16 2 6-1A4 4 0 1 0 9 5',
  'M-7-2a5 5 0 1 0 .1 0L-9-6C-8-15 9-14 6-2S4 13 11 7',
  'M-11-9Q-7-10-7-5V6M-7-5Q-1-16-1-4V6M-1-5Q5-16 5-5V4Q5 9 11 10M5 0Q13-9 10 0Q8 8 0 10',
  'M-11 8H11M-11 3H-4A7 7 0 1 1 4 3H11',
  'M-11-9Q-7-10-7-5V6M-7-5Q-1-16-1-4V6M-1-5Q5-16 5-5V4Q5 9 12 8L9 5M12 8 9 11',
  'M-9 9 9-9M0-9H9V0M-9-2 2 9',
  'M-12-7Q-7-16-6 2L-1-9Q3-13 3-1C2 12 14 7 10 0C5-6 3 11-5 10',
  'M-12 0-6-5-3-1 3-6 6-2 12-7M-12 8-6 3-3 7 3 2 6 6 12 1',
  'M-9-10Q1 0-9 10M9-10Q-1 0 9 10M-10 0H10',
]
export function sky() {
  const repeat = (n, fn) => Array.from({ length: n }, (_, i) => fn(i)).join('')
  document.querySelector('#wheel').innerHTML =
    `<svg viewBox="-210 -210 420 420" aria-hidden="true"><g fill="none" stroke="#f5d095" stroke-width=".94">
    <circle r="194"/>
    <circle r="166" opacity=".46"/>
    ${repeat(
      12,
      (i) => `<g transform="rotate(${30 * i})">
      <path d="M0-199 2.6-194 0-189-2.6-194Z" fill="#f7d89a"/>
      <path d="${signs[i]}" transform="rotate(15) translate(0 -180) scale(.73)" stroke-width="1.55"/>
      <circle cx="0" cy="-180" r="1.2" fill="#f7d89a"/>
    </g>`,
    )}
   </g></svg>`
}
