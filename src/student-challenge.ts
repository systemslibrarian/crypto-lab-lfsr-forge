import 'crypto-lab-hidden-bit/experiments/style.css'
import { mountStudentWorkspace, type StudentExercise, type StudentWorkspace } from 'crypto-lab-hidden-bit/experiments'

import geffeSolution from '../python/solutions/geffe.py?raw'
import singleRegisterSolution from '../python/solutions/single_register.py?raw'
import geffeStarter from '../python/starters/geffe.py?raw'
import singleRegisterStarter from '../python/starters/single_register.py?raw'
import {
  createNextBitsChallenge, INFO_LIMIT, LONGEST_REGISTER, OBSERVED_BITS, PREDICT_BITS, SHORTEST_REGISTER,
} from './challenge/next-bits'
import type { Bit } from './lfsr/lfsr'

/** The shared panel can also run JavaScript. This lab offers Python only, so this is never shown. */
const UNUSED_JAVASCRIPT = 'async function attack() { return []; }'

const ANSWER = `Return a list of exactly ${PREDICT_BITS} numbers, each 0 or 1. The first item is the bit that comes directly after the last observed bit.`

const MASSEY = {
  href: 'https://doi.org/10.1109/TIT.1969.1054260',
  label: 'J. L. Massey, Shift-register synthesis and BCH decoding (1969): how to find the shortest register for given bits',
}
const SIEGENTHALER = {
  href: 'https://doi.org/10.1109/TC.1985.1676518',
  label: 'T. Siegenthaler, Decrypting a class of stream ciphers using ciphertext only (1985): how correlation makes the search much shorter',
}

const SUCCESS = `Success is the share of fresh games that you won. A game counts as won only when all ${PREDICT_BITS} predicted bits are right. The result is about the small generators of this lab. It says nothing about a modern stream cipher.`

const singleRegisterApi = `def predict(scenario) -> list[int]. Call scenario.info() with nothing between the parentheses. It returns a dictionary with "bits", a list of the ${OBSERVED_BITS['single-register']} observed bits, "predict", the number ${PREDICT_BITS}, and "longest_register", the number ${LONGEST_REGISTER}.`
const geffeApi = `def predict(scenario) -> list[int]. scenario.info() returns a dictionary with "bits", a list of the ${OBSERVED_BITS.geffe} observed bits, "predict", the number ${PREDICT_BITS}, and "taps", which gives the taps of the registers "R1", "R2" and "R3".`

export const singleRegister: StudentExercise<Bit[]> = {
  id: 'lfsr-single-register',
  label: 'Predict one hidden register',
  description:
    'One shift register produces all the bits. The first bits are the ones that it holds at the start. After them, each new bit is the XOR of some earlier bits, and the taps say which ones. A tap t means: use the bit t places back. Panels 02 and 03 call this rule a recurrence. The largest tap is also the length of the register. The length and all taps are hidden.',
  inputHint: ANSWER,
  apiHint: singleRegisterApi,
  metric: { kind: 'prediction', explanation: SUCCESS },
  card: {
    construction: `A linear-feedback shift register, as in panels 01 to 03, but longer: its length is between ${SHORTEST_REGISTER} and ${LONGEST_REGISTER}. Length 24 allows about 8 million different sets of taps, and length 32 about 2 billion. A program that tries them one by one runs out of time in most games.`,
    game: `You receive the first ${OBSERVED_BITS['single-register']} output bits. Return the next ${PREDICT_BITS} bits.`,
    budget: `Reading the bits is free, and you may do it up to ${INFO_LIMIT} times. You get one answer per game.`,
    predict: `Before you run anything, decide how many observed bits you need for a register of length L. Are ${OBSERVED_BITS['single-register']} bits enough for every length in this game?`,
    links: [MASSEY],
  },
  starter: UNUSED_JAVASCRIPT,
  python: { starter: singleRegisterStarter, apiHint: singleRegisterApi },
  worked: {
    source: UNUSED_JAVASCRIPT,
    pythonSource: singleRegisterSolution,
    title: 'Find the shortest register that fits, then let it run on',
    prediction: 'Every fresh game is won: 100% success.',
    explanation: `This is the Berlekamp–Massey algorithm from panel 02. It keeps the shortest register that fits all bits so far, and changes it each time the next bit does not fit. The game uses only registers that no shorter one can replace. For such a register of length L, 2L output bits are enough: no other register of length L or less fits them. Here L is at most ${LONGEST_REGISTER}, so ${OBSERVED_BITS['single-register']} bits are always enough. The register that fits is the hidden one, so it also gives all later bits. If the program fits only the first 24 bits, it finds a shorter register that is wrong, and it loses. When each new output bit is only the XOR of earlier output bits, an observer who has seen enough of them can predict all later ones. That is why a stream cipher needs a nonlinear part.`,
  },
  createGame: () => createNextBitsChallenge('single-register'),
}

export const geffeGenerator: StudentExercise<Bit[]> = {
  id: 'lfsr-geffe',
  label: 'Predict the Geffe generator',
  description:
    'Three registers run at the same time, and a nonlinear rule combines them. The output is the bit of R1 when R2 gives 1, and the bit of R3 when R2 gives 0. The taps are public. The three first states are hidden.',
  inputHint: ANSWER,
  apiHint: geffeApi,
  metric: { kind: 'prediction', explanation: SUCCESS },
  card: {
    construction: 'The Geffe generator of panels 04 and 05, with registers of length 7, 11 and 13. The three states together allow about 2 billion combinations, which is too many to try one by one.',
    game: `You receive the first ${OBSERVED_BITS.geffe} output bits and the taps. Return the next ${PREDICT_BITS} bits.`,
    budget: `Reading the bits and the taps is free, and you may do it up to ${INFO_LIMIT} times. You get one answer per game.`,
    predict: 'First run the program that won the other exercise here, without changing it. Your code stays in the editor when you choose another exercise. Before you run it, decide how many games it will win.',
    notes: ['The starter contains run_register and geffe, which build this generator for you.'],
    links: [SIEGENTHALER],
  },
  starter: UNUSED_JAVASCRIPT,
  python: { starter: geffeStarter, apiHint: geffeApi },
  worked: {
    source: UNUSED_JAVASCRIPT,
    pythonSource: geffeSolution,
    title: 'Find the three registers one at a time',
    prediction: 'Every fresh game should be won. The calculated chance of losing a game is below one in a million.',
    explanation: `This is the correlation attack from panel 05. The output equals the bit of R1 in about 3 of 4 cases, and the bit of R3 in about 3 of 4 cases. A wrong state agrees in only about half of the cases, and over ${OBSERVED_BITS.geffe} bits this difference is easy to see. So the program tries 127 states for R1 and 8,191 for R3, and then 2,047 for R2, instead of all combinations. The program from the first exercise fails here: the shortest single register for this output has length 233, so Berlekamp–Massey needs 466 observed bits, and it has ${OBSERVED_BITS.geffe}. The nonlinear rule stops that program, but it also gives away the bits of R1 and R3 too often. A better rule makes the output agree with each single register in only about half of the cases. This property is called correlation immunity. Panel 07 checks it, and shows that it is not enough on its own either.`,
  },
  createGame: () => createNextBitsChallenge('geffe'),
}

export function mountLfsrForgeChallenge(panel: HTMLElement): StudentWorkspace {
  panel.classList.add('student-workspace')
  const workspace = mountStudentWorkspace(panel, {
    exercises: [singleRegister, geffeGenerator],
    kind: 'Predict',
    level: 'Intermediate',
    heading: 'Challenge',
    kicker: 'STUDENT-WRITTEN PYTHON',
    goal: `Read the first output bits of a hidden generator and predict its next ${PREDICT_BITS} bits.`,
    intro:
      'The panels above predict hidden generators for you. Now you write the prediction yourself in Python and measure how often it is right. In the first exercise the bits come from one shift register. In the second they come from three registers with a nonlinear rule. Find out whether the program that wins the first exercise still wins there.',
    rules: `Every game draws new hidden values. You win a game when all ${PREDICT_BITS} bits that you return are the bits that the generator produces next. One wrong bit loses the game. An exception, a list of the wrong length, an item that is not 0 or 1, or a timeout stops the run as an error. It is never counted as a win.`,
    runtimeHint:
      'Every game starts your program again from the beginning, with new hidden values. Your Python runs inside this page, in a separate worker. A program that needs more than 4 seconds is stopped, and the next run starts clean.',
    traceHint:
      'This shows what your program received and how many of its bits were right. The file from “Export experiment JSON” also holds the hidden values of this last game.',
    languages: ['python'],
    classroom: {
      title: 'A classroom experiment',
      steps: [
        'Write down how many observed bits you need to predict one register of length L, and why.',
        'Write the program for the first exercise. Then let it fit only the first 24 observed bits, and explain why it now loses.',
        'Run the program that wins the first exercise on the Geffe generator, without changing it. Explain why it loses.',
        'Count for one simulated Geffe generator how often its output equals the bit of R1, of R2 and of R3.',
        'Use these counts to write the program for the second exercise, and compare your measured success with your prediction.',
      ],
      handIn: 'Hand in your two programs, the exported results and two sentences: what does the nonlinear rule protect against, and what does it not protect against?',
    },
    defaultTrials: 10,
    maxTrials: 20,
    pythonKit: { href: 'lfsr-forge-python-kit.zip', label: 'Download the Python kit' },
    exportFilename: 'lfsr-forge-challenge.json',
  })
  // The section and the box inside it carry the same name. A screen reader needs two different names.
  const output = panel.querySelector<HTMLElement>('#student-output')!
  output.removeAttribute('aria-labelledby')
  output.setAttribute('aria-label', 'Printed text')
  return workspace
}
