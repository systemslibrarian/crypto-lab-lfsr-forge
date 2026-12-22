/**
 * One deliberate mistake per entry, in the code that decides who wins the Challenge.
 * check-challenge-mutations.mjs applies them one at a time and requires the named test to fail.
 */
export const sourceFile = 'src/challenge/next-bits.ts';
export const testFile = 'src/challenge/next-bits.test.ts';

const facts = 'pins the sizes, the free info calls and the facts that each exercise discloses';
const published = 'reproduces the values that a separate tool computed';
const register = 'draws a new length, new taps and a new nonzero state for every register';
const states = 'draws three new states for every Geffe game';
const fresh = 'is won in fresh games by the attacks of panels 03 and 05, and never by the controls';
const fair = 'refuses a register that a shorter one replaces, and one whose bits repeat';
const all64 = 'counts a prediction only when all 64 bits are right';
const wording = 'explains a win and a loss in plain words';
const errors = 'stops the game on a wrong answer shape, an argument to info() or too many calls';
const records = 'records the answer, the true bits and the secret only after the game';

export const mutations = [
  // The win rule.
  { name: 'one wrong bit is forgiven', owner: all64,
    before: 'won: wrong.length === 0 }',
    after: 'won: wrong.length <= 1 }' },
  { name: 'only the first 63 bits are compared', owner: all64,
    before: 'const wrong = next.flatMap((bit, offset) =>',
    after: 'const wrong = next.slice(0, 63).flatMap((bit, offset) =>' },
  { name: 'the first bit is not compared', owner: all64,
    before: '(answer[offset] === bit ? [] : [offset])',
    after: '(answer[offset] === bit || offset === 0 ? [] : [offset])' },
  { name: 'the answer is compared with the observed bits', owner: published,
    before: 'const next = generator.run(observed + PREDICT_BITS).slice(observed)',
    after: 'const next = generator.run(observed + PREDICT_BITS).slice(0, PREDICT_BITS)' },
  { name: 'the last wrong bit is reported as the first', owner: all64,
    before: 'firstWrong: wrong[0] ?? null,',
    after: 'firstWrong: wrong.at(-1) ?? null,' },
  { name: 'wrong bits are counted as right', owner: wording,
    before: 'correct: next.length - wrong.length,',
    after: 'correct: wrong.length,' },
  { name: 'a near miss is explained as a win', owner: wording,
    before: 'if (result.firstWrong === null) {',
    after: 'if (result.correct > 60) {' },
  { name: 'the answer is checked against another hidden generator', owner: fresh,
    before: 'const next = generator.run(observed + PREDICT_BITS).slice(observed)',
    after: 'const next = openGenerator(exercise, options).run(observed + PREDICT_BITS).slice(observed)' },

  // The sizes and the limit.
  { name: 'fewer bits to predict', owner: facts,
    before: 'export const PREDICT_BITS = 64',
    after: 'export const PREDICT_BITS = 32' },
  { name: 'too few observed bits of the single register', owner: facts,
    before: "'single-register': 64, geffe: 300 }",
    after: "'single-register': 48, geffe: 300 }" },
  { name: 'enough Geffe bits for the first program', owner: facts,
    before: "'single-register': 64, geffe: 300 }",
    after: "'single-register': 64, geffe: 466 }" },
  { name: 'short registers that can be searched', owner: facts,
    before: 'export const SHORTEST_REGISTER = 24',
    after: 'export const SHORTEST_REGISTER = 12' },
  { name: 'registers longer than the page says', owner: facts,
    before: 'export const LONGEST_REGISTER = 32',
    after: 'export const LONGEST_REGISTER = 33' },
  { name: 'more free calls than the page says', owner: facts,
    before: 'export const INFO_LIMIT = 8',
    after: 'export const INFO_LIMIT = 80' },
  { name: 'the limit on info() is not applied', owner: errors,
    before: 'publicLimit: INFO_LIMIT,',
    after: 'publicLimit: 1_000,' },

  // Fresh secrets.
  { name: 'every register has the same length', owner: register,
    before: 'const length = randomLength()',
    after: 'const length = SHORTEST_REGISTER' },
  { name: 'the longest register is never drawn', owner: register,
    before: 'const choices = LONGEST_REGISTER - SHORTEST_REGISTER + 1',
    after: 'const choices = LONGEST_REGISTER - SHORTEST_REGISTER' },
  { name: 'every register has the same taps', owner: register,
    before: '(coin & 1 ? [index + 1] : [])',
    after: '(index % 3 === 0 || coin > 255 ? [index + 1] : [])' },
  { name: 'every register starts in the same state', owner: register,
    before: 'initial: randomNonzeroState(length) }',
    after: 'initial: Array.from({ length }, (_, index): Bit => (index === 0 ? 1 : 0)) }' },
  { name: 'a register is not checked before it is used', owner: register,
    before: 'if (isFairRegister(register)) return register',
    after: 'return register' },
  { name: 'every Geffe state is the same', owner: states,
    before: 'const fresh = (coefficients: Connection) => randomNonzeroState(coefficients.length - 1)',
    after: 'const fresh = (coefficients: Connection) => coefficients.slice(1)' },
  { name: 'R1 starts in a fixed state', owner: states,
    before: 'return { r1: fresh(GEFFE.r1),',
    after: 'return { r1: GEFFE.r1.slice(1),' },
  { name: 'R2 starts in a fixed state', owner: states,
    before: 'r2: fresh(GEFFE.r2),',
    after: 'r2: GEFFE.r2.slice(1),' },
  { name: 'R3 starts in a fixed state', owner: states,
    before: 'r3: fresh(GEFFE.r3) }\n}',
    after: 'r3: GEFFE.r3.slice(1) }\n}' },
  { name: 'a register that a shorter one replaces is used', owner: fair,
    before: 'if (berlekampMasseyTrace(bits).length !== initial.length) return false',
    after: 'if (bits.length === 0) return false' },
  { name: 'a register whose bits repeat is used', owner: fair,
    before: 'for (let period = 1; period < observed; period++) {',
    after: 'for (let period = 1; period < observed - 1; period++) {' },
  { name: 'only the longest repeat is looked for', owner: fair,
    before: 'for (let period = 1; period < observed; period++) {',
    after: 'for (let period = observed - 1; period < observed; period++) {' },

  // What info() gives out.
  { name: 'the bits to predict are given away', owner: facts,
    before: 'bits: generator.run(observed), predict',
    after: 'bits: generator.run(observed + PREDICT_BITS), predict' },
  { name: 'the longest length is wrong', owner: facts,
    before: 'facts: { longest_register: LONGEST_REGISTER },',
    after: 'facts: { longest_register: SHORTEST_REGISTER },' },
  { name: 'the real length is given away', owner: facts,
    before: 'facts: { longest_register: LONGEST_REGISTER },',
    after: 'facts: { longest_register: LONGEST_REGISTER, length: initial.length },' },
  { name: 'the state of R2 is given away', owner: facts,
    before: 'facts: { taps: { R1:',
    after: "facts: { state: states.r2.join(''), taps: { R1:" },
  { name: 'the public taps are mixed up', owner: facts,
    before: 'R2: tapsOf(GEFFE.r2), R3: tapsOf(GEFFE.r3) } }',
    after: 'R2: tapsOf(GEFFE.r3), R3: tapsOf(GEFFE.r2) } }' },
  { name: 'the constant term is listed as a tap', owner: published,
    before: '(bit && lag ? [lag] : [])',
    after: '(bit ? [lag] : [])' },

  // The shape of the answer and the arguments.
  { name: 'text is accepted as an answer', owner: errors,
    before: 'if (!Array.isArray(raw)) {',
    after: "if (typeof raw === 'string') raw = [...raw].map(Number)\n  if (!Array.isArray(raw)) {" },
  { name: 'a short list is accepted', owner: errors,
    before: 'if (raw.length !== PREDICT_BITS) {',
    after: 'if (raw.length > PREDICT_BITS) {' },
  { name: 'a long list is accepted', owner: errors,
    before: 'if (raw.length !== PREDICT_BITS) {',
    after: 'if (raw.length < PREDICT_BITS) {' },
  { name: 'any item counts as 0 or 1', owner: errors,
    before: 'if (item === 0 || item === 1) return item',
    after: 'if (item || !item) return item ? 1 : 0' },
  { name: 'True counts as 1', owner: errors,
    before: 'if (item === 0 || item === 1) return item',
    after: 'if (item === 0 || item === 1 || item === true) return item ? 1 : 0' },
  { name: 'info() accepts an argument', owner: errors,
    before: 'if (!Array.isArray(argument) || argument.length !== 0) throw',
    after: 'if (argument === undefined) throw' },

  // The record of a finished game.
  { name: 'the record shows the observed bits as the next bits', owner: records,
    before: "next_bits: next.join(''),",
    after: "next_bits: generator.run(PREDICT_BITS).join('')," },
  { name: 'the record mixes up the Geffe states', owner: records,
    before: "state_r1: states.r1.join('')",
    after: "state_r1: states.r3.join('')" },
  { name: 'the record leaves out the secret', owner: records,
    before: '          ...generator.secret,\n',
    after: '' },
];
