/**
 * Challenge game: read the first output bits of a hidden generator and predict its next 64 bits.
 *
 * Every game draws a new secret. The student receives only the observed bits and the public
 * facts that the exhibits also disclose. After the answer is given, the lab's own generate()
 * or geffeBits() continues the hidden generator, and all 64 bits must match. Nothing here
 * re-implements a register.
 */
import {
  createBudgetedGame,
  type KitJudgement,
  type StudentGame,
  type WireValue,
} from 'crypto-lab-hidden-bit/experiments'
import { GEFFE, geffeBits, type GeffeStates } from '../geffe/geffe'
import { berlekampMasseyTrace } from '../lfsr/bm'
import { connection, generate, randomNonzeroState, type Bit, type Connection, type State } from '../lfsr/lfsr'

export type GeneratorName = 'single-register' | 'geffe'

/** How many bits the student must predict in both exercises. */
export const PREDICT_BITS = 64
/** Observed bits: twice the longest register, and the 300 bits of panel 05. */
export const OBSERVED_BITS: Readonly<Record<GeneratorName, number>> = { 'single-register': 64, geffe: 300 }
/** Lengths of the hidden single register. */
export const SHORTEST_REGISTER = 24
export const LONGEST_REGISTER = 32
/** `scenario.info()` is free and always returns the same values within one game. */
export const INFO_LIMIT = 8

export interface HiddenRegister { readonly coefficients: Connection; readonly initial: State }

export interface PredictionEvaluation {
  readonly correct: number
  /** Offset of the first wrong bit, counted from 0. Null when every bit is right. */
  readonly firstWrong: number | null
  readonly won: boolean
}

/** Tap positions of a connection polynomial. The largest one is the register's length. */
export const tapsOf = (coefficients: Connection): number[] => coefficients.flatMap((bit, lag) => (bit && lag ? [lag] : []))

/**
 * A register is used only when no shorter one gives the same bits, and when its bits do not
 * simply repeat. Without the second rule, copying the observed bits would sometimes win.
 */
export function isFairRegister({ coefficients, initial }: HiddenRegister): boolean {
  const observed = OBSERVED_BITS['single-register']
  const { bits } = generate(coefficients, initial, observed + PREDICT_BITS)
  if (berlekampMasseyTrace(bits).length !== initial.length) return false
  for (let period = 1; period < observed; period++) {
    if (bits.slice(period).every((bit, index) => bit === bits[index])) return false
  }
  return true
}

function randomLength(): number {
  const choices = LONGEST_REGISTER - SHORTEST_REGISTER + 1
  const value = new Uint8Array(1)
  do { crypto.getRandomValues(value) } while (value[0] >= 256 - (256 % choices))
  return SHORTEST_REGISTER + (value[0] % choices)
}

/** A new length, new tap positions and a new nonzero state. */
export function drawRegister(): HiddenRegister {
  for (;;) {
    const length = randomLength()
    const coins = crypto.getRandomValues(new Uint8Array(length - 1))
    const taps = [...coins].flatMap((coin, index) => (coin & 1 ? [index + 1] : []))
    const register = { coefficients: connection(length, [...taps, length]), initial: randomNonzeroState(length) }
    if (isFairRegister(register)) return register
  }
}

/** Three new nonzero states for the lab's Geffe generator. Its tap positions are public. */
export function drawStates(): GeffeStates {
  const fresh = (coefficients: Connection) => randomNonzeroState(coefficients.length - 1)
  return { r1: fresh(GEFFE.r1), r2: fresh(GEFFE.r2), r3: fresh(GEFFE.r3) }
}

/** The win rule: every predicted bit equals the generator's own next bit. */
export function evaluatePrediction(answer: readonly Bit[], next: readonly Bit[]): PredictionEvaluation {
  const wrong = next.flatMap((bit, offset) => (answer[offset] === bit ? [] : [offset]))
  return { correct: next.length - wrong.length, firstWrong: wrong[0] ?? null, won: wrong.length === 0 }
}

/** Say what happened in plain words. The student sees this only after the game has ended. */
export function explainPrediction(result: PredictionEvaluation): { readonly title: string; readonly detail: string } {
  if (result.firstWrong === null) {
    return { title: 'Next 64 bits predicted', detail: `All ${PREDICT_BITS} bits are the bits that the hidden generator produced next.` }
  }
  return {
    title: 'Prediction failed',
    detail: `${result.correct} of ${PREDICT_BITS} bits are right, and the first wrong bit is at offset ${result.firstWrong}, counted from 0. Pure guessing gets about half of the bits right. To win, all ${PREDICT_BITS} must be right.`,
  }
}

/** The way Python writes it, because the student wrote Python. */
const describeItem = (item: unknown): string => {
  if (typeof item === 'boolean') return item ? 'True' : 'False'
  return typeof item === 'number' ? String(item) : 'not a number'
}

/** A wrong shape is an error that stops the run. It is never counted as a wrong prediction. */
function readBits(raw: unknown): Bit[] {
  if (!Array.isArray(raw)) {
    throw new Error(`predict(scenario) must return a list of ${PREDICT_BITS} bits, for example [0, 1, 1, ...]. Text, bytes and single numbers are not accepted.`)
  }
  if (raw.length !== PREDICT_BITS) {
    throw new Error(`predict(scenario) must return exactly ${PREDICT_BITS} bits, but the list has ${raw.length}.`)
  }
  return raw.map((item: unknown, index) => {
    if (item === 0 || item === 1) return item
    throw new Error(`Item ${index} of your list is ${describeItem(item)}. Every item must be the number 0 or 1. Use int(...) to turn True or False into 1 or 0.`)
  })
}

export interface NextBitsOptions {
  /** Fixed secrets for tests. Real games always draw new ones. */
  readonly register?: HiddenRegister
  readonly states?: GeffeStates
}

interface HiddenGenerator {
  readonly run: (count: number) => Bit[]
  readonly facts: Readonly<Record<string, WireValue>>
  readonly secret: Readonly<Record<string, WireValue>>
}

function openGenerator(exercise: GeneratorName, options: NextBitsOptions): HiddenGenerator {
  if (exercise === 'single-register') {
    const { coefficients, initial } = options.register ?? drawRegister()
    return {
      run: count => generate(coefficients, initial, count).bits,
      facts: { longest_register: LONGEST_REGISTER },
      secret: { register_length: initial.length, register_taps: tapsOf(coefficients), first_state: initial.join('') },
    }
  }
  const states = options.states ?? drawStates()
  return {
    run: count => geffeBits(states, count),
    facts: { taps: { R1: tapsOf(GEFFE.r1), R2: tapsOf(GEFFE.r2), R3: tapsOf(GEFFE.r3) } },
    secret: { state_r1: states.r1.join(''), state_r2: states.r2.join(''), state_r3: states.r3.join('') },
  }
}

/** One fresh game for the browser Challenge. */
export function createNextBitsChallenge(exercise: GeneratorName, options: NextBitsOptions = {}): StudentGame<Bit[]> {
  const observed = OBSERVED_BITS[exercise]
  const generator = openGenerator(exercise, options)
  const info: WireValue = { bits: generator.run(observed), predict: PREDICT_BITS, ...generator.facts }

  return createBudgetedGame<Bit[]>({
    budget: 0,
    publicLimit: INFO_LIMIT,
    methods: {
      info: {
        counted: false,
        run(argument: unknown): WireValue {
          if (!Array.isArray(argument) || argument.length !== 0) throw new Error('Call scenario.info() with nothing between the parentheses.')
          return info
        },
      },
    },
    parseResult: readBits,
    judge(answer: Bit[]): KitJudgement {
      const next = generator.run(observed + PREDICT_BITS).slice(observed)
      const result = evaluatePrediction(answer, next)
      return {
        won: result.won,
        ...explainPrediction(result),
        record: {
          exercise,
          predicted_bits: answer.join(''),
          next_bits: next.join(''),
          correct_bits: result.correct,
          first_wrong_offset: result.firstWrong,
          ...generator.secret,
        },
      }
    },
  })
}
