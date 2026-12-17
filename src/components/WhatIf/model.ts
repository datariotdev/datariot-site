// Numeric inputs are stored in the units on each slider. Planet data rounded from
// https://nssdc.gsfc.nasa.gov/planetary/factsheet/ (spherical, non-rotating bodies).
export const worlds = [
  { name: 'Earth', g: 9.81, radius: 6371, escape: 11.2, color: '#479CE6' },
  { name: 'Moon', g: 1.62, radius: 1737, escape: 2.38, color: '#ABC0D7' },
  { name: 'Mars', g: 3.71, radius: 3390, escape: 5.03, color: '#F79464' },
];
type Input = {
  label: string;
  unit: string;
  min: number;
  max: number;
  step: number;
  start: number;
  options?: string[];
};
function range(label: string, unit: string, min: number, max: number, step: number, start: number): Input {
  return { label, unit, min, max, step, start };
}
const world: Input = { ...range('World', '', 0, 2, 1, 0), options: worlds.map((w) => w.name) };
type Model = {
  name: string;
  question: string;
  metric: string;
  unit: string;
  inputs: Input[];
  calc: (v: number[]) => number;
  note: string;
  formula: string;
  match: RegExp;
};
export const models = {
  impact: {
    name: 'Asteroid',
    question: 'What if the asteroid were bigger?',
    metric: 'Impact energy',
    unit: 'TJ',
    match: /asteroid|meteor|crater|comet|астероид|метеор|кратер|комет/i,
    inputs: [range('Diameter', 'm', 10, 200, 5, 40), range('Approach speed', 'km/s', 2, 40, 1, 12), world],
    calc: ([d, v, w]) => (((Math.PI * d ** 3) / 6) * 3000 * (v ** 2 + worlds[w].escape ** 2)) / 2e6,
    formula: 'E = ½ × (πd³ρ / 6) × (v∞² + vₑ²)',
    note: 'Double the diameter and the mass grows eightfold. The world adds speed through gravity. This rocky sphere starts far away, with density 3,000 kg/m³. Air and breakup are ignored.',
  },
  kick: {
    name: 'Free kick',
    question: 'Which kick goes farthest?',
    metric: 'Flight distance',
    unit: 'm',
    match: /football|soccer|kick|basketball|baseball|\bgolf\b|\bball\b|футбол|баскетбол/i,
    inputs: [range('Launch angle', '°', 5, 85, 1, 35), range('Kick speed', 'm/s', 5, 35, 1, 20), world],
    calc: ([a, v, w]) => (v ** 2 * Math.sin((a * Math.PI) / 90)) / worlds[w].g,
    formula: 'R = v² sin(2θ) / g',
    note: 'A higher kick stays up longer but moves forward more slowly. At equal launch and landing heights, 45° gives the longest flight without drag or spin.',
  },
  bridge: {
    name: 'Bridge',
    question: 'How much will the deck bend?',
    metric: 'Midpoint deflection',
    unit: 'mm',
    match: /\bbridges?\b|beam deflection|load.bearing|мост(?:а|у|ы)?(?![а-яё])|прогиб/i,
    inputs: [
      range('Span', 'm', 2, 10, 0.5, 6),
      range('Centre load', 'kN', 1, 30, 1, 10),
      range('Deck depth', 'cm', 20, 60, 2, 30),
    ],
    calc: ([l, f, h]) => (f * 1e6 * l ** 3) / (48 * 200e9 * ((0.15 * (h / 100) ** 3) / 12)),
    formula: 'δ = FL³ / (48EI)   ·   I = bh³ / 12',
    note: 'Doubling the span gives eight times the bend. A simply supported 15 cm wide rectangular beam, E = 200 GPa, with one static load. Display exaggerated. Ignores self-weight and failure. For illustration only.',
  },
  brake: {
    name: 'Braking',
    question: 'What changes when speed doubles?',
    metric: 'Stopping distance',
    unit: 'm',
    match: /\bbrak|\bcars?\b|\bdriving\b|\btires?\b|truck|vehicle|formula 1|racing|тормож|автомобил/i,
    inputs: [
      range('Speed', 'km/h', 10, 120, 5, 50),
      range('Reaction time', 's', 0.5, 2.5, 0.1, 1),
      range('Friction coefficient', '', 0.2, 1, 0.05, 0.7),
    ],
    calc: ([speed, t, mu]) => (speed / 3.6) * t + (speed / 3.6) ** 2 / (2 * 9.81 * mu),
    formula: 'd = vt + v² / (2μg)',
    note: 'Reaction distance grows with speed. Braking distance grows with speed squared. A level track with constant friction and instant full braking after the delay. Never use this estimate for real driving.',
  },
  prices: {
    name: 'Inflation',
    question: 'What will the same basket cost?',
    metric: 'Future basket cost',
    unit: '$',
    match: /inflation|\bprices?\b|cost of living|инфляц|рост цен/i,
    inputs: [
      range('Basket today', '$', 10, 500, 10, 100),
      range('Annual inflation', '%', 0, 15, 0.5, 4),
      range('Time', 'yr', 1, 30, 1, 10),
    ],
    calc: ([price, rate, years]) => price * (1 + rate / 100) ** years,
    formula: 'Price = initial cost × (1 + rate)ʸᵉᵃʳˢ',
    note: 'Each year starts from the previous year’s higher price. This assumes a fixed annual rate and an unchanged basket. It is a hypothetical scenario, not a forecast.',
  },
  sun: {
    name: 'Sunlight',
    question: 'What if Earth moved farther away?',
    metric: 'Light vs. Earth today',
    unit: '%',
    match: /solar|\bsun\b|sunlight|starlight|солнеч|солнц/i,
    inputs: [
      range('Distance from star', 'AU', 0.5, 4, 0.05, 1.5),
      range('Star luminosity', '× Sun', 0.5, 3, 0.1, 1),
    ],
    calc: ([r, l]) => (100 * l) / r ** 2,
    formula: 'Relative light = luminosity / distance²',
    note: 'At twice the distance the same light spreads over four times the area. One AU is the average Earth–Sun distance. This measures incoming light above the atmosphere.',
  },
  orbit: {
    name: 'Satellite',
    question: 'How long does one orbit take?',
    metric: 'Orbital period',
    unit: 'min',
    match: /orbit|satellite|space station|space telescope|webb|spacecraft|орбит|спутник|МКС/i,
    inputs: [range('Altitude', 'km', 200, 30000, 100, 400), world],
    calc: ([h, w]) =>
      (2 * Math.PI * Math.sqrt((worlds[w].radius + h) ** 3 / ((worlds[w].g / 1000) * worlds[w].radius ** 2))) / 60,
    formula: 'T = 2π √(r³ / GM)',
    note: 'A higher orbit covers more distance at lower speed. This model assumes a circular orbit, one spherical body, and no air resistance. Surface gravity and mean radius approximate GM.',
  },
  drop: {
    name: 'Free fall',
    question: 'How long before it lands?',
    metric: 'Time to ground',
    unit: 's',
    match: /free.?fall|gravity|гравитац|свободное падение/i,
    inputs: [range('Drop height', 'm', 1, 100, 1, 20), world],
    calc: ([h, w]) => Math.sqrt((2 * h) / worlds[w].g),
    formula: 't = √(2h / g)',
    note: 'We release the object from rest in a vacuum. With weaker gravity, the same fall takes longer. Mass cancels out of this model.',
  },
  pendulum: {
    name: 'Pendulum',
    question: 'Would a clock keep time on Mars?',
    metric: 'Time per swing cycle',
    unit: 's',
    match: /pendulum|маятник/i,
    inputs: [range('String length', 'm', 0.2, 4, 0.1, 1), world],
    calc: ([l, w]) => 2 * Math.PI * Math.sqrt(l / worlds[w].g),
    formula: 'T ≈ 2π √(L / g)',
    note: 'Longer strings and weaker gravity slow the swing. Each cycle returns to the starting side. Assumes a small angle, a massless string and no friction.',
  },
  rocket: {
    name: 'Rocket',
    question: 'What does more fuel buy you?',
    metric: 'Ideal change in speed',
    unit: 'km/s',
    match: /rocket|propulsion|thruster|ракет/i,
    inputs: [range('Propellant fraction', '%', 10, 90, 5, 70), range('Exhaust speed', 'km/s', 1, 4.5, 0.1, 3)],
    calc: ([f, v]) => -v * Math.log(1 - f / 100),
    formula: 'Δv = vₑ ln(m₀ / m₁)',
    note: 'The rocket accelerates as it sheds propellant. This is an ideal single burn in free space, with constant exhaust speed, no gravity or drag.',
  },
} satisfies Record<string, Model>;
export type LabId = keyof typeof models;
export type Run = { id: LabId; values: number[] };
export const ids = Object.keys(models) as LabId[];
export const modelFor = (id: LabId): Model => models[id];
export const defaults = (id: LabId): Run => ({ id, values: models[id].inputs.map((p) => p.start) });
export function matchClip(clip: { title: string; category?: string | null; hashtag?: string }) {
  for (const text of [clip.title, clip.hashtag, clip.category]) {
    const id = text && ids.find((key) => models[key].match.test(text));
    if (id) return id;
  }
}
export const result = (run: Run) => models[run.id].calc(run.values);
export const format = (n: number) => n.toLocaleString('en-US', { maximumFractionDigits: n < 1 ? 4 : 2 });
export const quantity = (n: number, unit: string) =>
  unit === '$' ? '$' + format(n) : format(n) + (unit === '%' || unit === '°' ? '' : ' ') + unit;
export const inputText = (p: Input, n: number) => p.options?.[n] ?? quantity(n, p.unit).trim();
export const code = (run: Run) => [run.id, ...run.values].join('~');
export function parseCode(raw?: string): Run | undefined {
  if (!raw || raw.length > 80) return;
  const [name, ...parts] = raw.split('~');
  const id = ids.find((k) => k === name);
  if (!id || parts.length !== models[id].inputs.length) return;
  const values = parts.map(Number);
  if (
    !models[id].inputs.every((p, i) => {
      const v = values[i],
        tick = (v - p.min) / p.step;
      return Number.isFinite(v) && v >= p.min && v <= p.max && Math.abs(tick - Math.round(tick)) < 1e-7;
    })
  )
    return;
  const run = { id, values };
  return code(run) === raw ? run : undefined;
}
export const describe = (run: Run) =>
  modelFor(run.id)
    .inputs.map((p, i) => p.label + ' ' + inputText(p, run.values[i]))
    .join(' · ');
export const validClip = (s?: string) => !!s && /^[a-zA-Z0-9_-]{1,80}$/.test(s);
export function shareURL(run: Run, clip?: string, reference?: Run) {
  const compare = reference?.id === run.id && code(reference) !== code(defaults(run.id));
  return (
    'https://datariot.xyz/what-if?run=' +
    code(run) +
    (validClip(clip) ? '&clip=' + clip : '') +
    (compare ? '&ref=' + code(reference) : '')
  );
}
export function replyText(run: Run, clip: string, reference?: Run) {
  const m = modelFor(run.id);
  return [
    'What if? · ' + m.name,
    describe(run),
    m.metric + ' ≈ ' + quantity(result(run), m.unit),
    shareURL(run, clip, reference),
  ].join('\n');
}
export function readReply(content: string, clip: string) {
  if (!content.startsWith('What if? · ') || !validClip(clip)) return;
  const query = content.split('\nhttps://datariot.xyz/what-if?run=')[1];
  const run = parseCode(query?.split('&')[0]);
  const reference = parseCode(query?.split('&ref=')[1]);
  if (run && content === replyText(run, clip, reference)) return { run, reference };
}
