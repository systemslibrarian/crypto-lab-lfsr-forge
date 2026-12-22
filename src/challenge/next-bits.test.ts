import { readFileSync } from 'node:fs'
import type { StudentGame } from 'crypto-lab-hidden-bit/experiments'
import { describe, expect, it } from 'vitest'
import { correlationAttack } from '../geffe/correlation'
import { GEFFE, geffeBits, type GeffeStates } from '../geffe/geffe'
import { berlekampMasseyTrace, forecast } from '../lfsr/bm'
import { connection, generate, parseBits, type Bit } from '../lfsr/lfsr'
import {
  createNextBitsChallenge, drawRegister, drawStates, evaluatePrediction, explainPrediction, INFO_LIMIT, isFairRegister,
  LONGEST_REGISTER, OBSERVED_BITS, PREDICT_BITS, SHORTEST_REGISTER, tapsOf, type GeneratorName, type HiddenRegister,
} from './next-bits'

type Row = { taps: number[]; state: string }
/** Values computed with the galois package for Python. See python/fixtures/next-bits.json. */
const fixture = JSON.parse(readFileSync(new URL('../../python/fixtures/next-bits.json', import.meta.url), 'utf8')) as {
  published: { bits: string; length: number; taps: number[] }
  registers: (Row & { observed: string; next: string })[]
  shorter: Row & { shortest_length: number; stream: string }
  repeating: Row & { period: number; stream: string }
  geffe: { taps: Record<string, number[]>; states: Record<'R1' | 'R2' | 'R3', string>; observed: string; next: string; linear_complexity: number }
}

const registerOf = ({ taps, state }: Row): HiddenRegister => ({ coefficients: connection(Math.max(...taps), taps), initial: parseBits(state) })
const fixedRegister = registerOf(fixture.registers[1])
const fixedStates: GeffeStates = {
  r1: parseBits(fixture.geffe.states.R1), r2: parseBits(fixture.geffe.states.R2), r3: parseBits(fixture.geffe.states.R3),
}
const fixedNext: Record<GeneratorName, Bit[]> = { 'single-register': parseBits(fixture.registers[1].next), geffe: parseBits(fixture.geffe.next) }
const fixedGame = (exercise: GeneratorName) => createNextBitsChallenge(exercise, { register: fixedRegister, states: fixedStates })

type Info = { bits: Bit[]; predict: number }
const info = async (game: StudentGame<Bit[]>): Promise<Info> => await game.oracles.info([]) as unknown as Info
const play = async (game: StudentGame<Bit[]>, answer: readonly number[]) => game.finish(game.parseResult([...answer]))

/** Panel 03's attack: fit the shortest recurrence and continue it. `used` is the number of bits it may fit. */
function fitAndContinue(bits: readonly Bit[], used = bits.length): Bit[] {
  const fit = berlekampMasseyTrace(bits.slice(0, used))
  return forecast(bits, fit.coefficients, fit.length, PREDICT_BITS)
}

describe('next-bits Challenge', () => {
  it('pins the sizes, the free info calls and the facts that each exercise discloses', async () => {
    expect([SHORTEST_REGISTER, LONGEST_REGISTER, PREDICT_BITS, INFO_LIMIT]).toEqual([24, 32, 64, 8])
    expect(OBSERVED_BITS).toEqual({ 'single-register': 64, geffe: 300 })
    expect(await info(fixedGame('single-register'))).toEqual({
      bits: parseBits(fixture.registers[1].observed), predict: 64, longest_register: 32,
    })
    expect(await info(fixedGame('geffe'))).toEqual({
      bits: parseBits(fixture.geffe.observed), predict: 64, taps: { R1: [1, 7], R2: [2, 11], R3: [1, 3, 4, 13] },
    })
  })

  it('reproduces the values that a separate tool computed', async () => {
    const published = berlekampMasseyTrace(parseBits(fixture.published.bits))
    expect([published.length, tapsOf(published.coefficients)]).toEqual([fixture.published.length, fixture.published.taps])
    for (const row of fixture.registers) {
      const register = registerOf(row)
      expect(generate(register.coefficients, register.initial, 128).bits.join('')).toBe(row.observed + row.next)
      expect(isFairRegister(register)).toBe(true)
      expect(tapsOf(register.coefficients)).toEqual(row.taps)
      expect(fitAndContinue(parseBits(row.observed)).join('')).toBe(row.next)
      expect(await play(createNextBitsChallenge('single-register', { register }), parseBits(row.next))).toMatchObject({ won: true })
    }
    expect({ R1: tapsOf(GEFFE.r1), R2: tapsOf(GEFFE.r2), R3: tapsOf(GEFFE.r3) }).toEqual(fixture.geffe.taps)
    expect(geffeBits(fixedStates, 364).join('')).toBe(fixture.geffe.observed + fixture.geffe.next)
    expect(berlekampMasseyTrace(geffeBits(fixedStates, 466)).length).toBe(fixture.geffe.linear_complexity)
    expect(await play(fixedGame('geffe'), fixedNext.geffe)).toMatchObject({ won: true })
  })

  it('is won in fresh games by the attacks of panels 03 and 05, and never by the controls', async () => {
    for (let trial = 0; trial < 20; trial++) {
      const game = createNextBitsChallenge('single-register')
      expect(await play(game, fitAndContinue((await info(game)).bits))).toMatchObject({ won: true, title: 'Next 64 bits predicted' })
      const control = createNextBitsChallenge('single-register')
      expect(await play(control, fitAndContinue((await info(control)).bits, 24))).toMatchObject({ won: false, title: 'Prediction failed' })
    }
    for (let trial = 0; trial < 2; trial++) {
      const game = createNextBitsChallenge('geffe')
      const { prediction } = await correlationAttack((await info(game)).bits)
      expect(await play(game, prediction!)).toMatchObject({ won: true, title: 'Next 64 bits predicted' })
      // The program that wins the first exercise has 300 bits here, but this output needs 466.
      const control = createNextBitsChallenge('geffe')
      expect(await play(control, fitAndContinue((await info(control)).bits))).toMatchObject({ won: false, title: 'Prediction failed' })
    }
  }, 30_000)

  it('draws a new length, new taps and a new nonzero state for every register', () => {
    const drawn = Array.from({ length: 200 }, drawRegister)
    expect([...new Set(drawn.map(register => register.initial.length))].sort()).toEqual([24, 25, 26, 27, 28, 29, 30, 31, 32])
    // Two equal draws among 200 happen about once in 10,000 runs, so one repeat is allowed.
    expect(new Set(drawn.map(register => register.coefficients.join(''))).size).toBeGreaterThan(198)
    expect(new Set(drawn.map(register => register.initial.join(''))).size).toBeGreaterThan(198)
    for (let lag = 1; lag < SHORTEST_REGISTER; lag++) {
      expect(new Set(drawn.map(register => register.coefficients[lag])), `tap ${lag}`).toEqual(new Set([0, 1]))
    }
    for (const register of drawn) {
      expect(tapsOf(register.coefficients).at(-1)).toBe(register.initial.length)
      expect(isFairRegister(register)).toBe(true)
    }
  }, 30_000)

  it('draws three new states for every Geffe game', async () => {
    const drawn = Array.from({ length: 100 }, drawStates)
    for (const [key, length, atLeast] of [['r1', 7, 40], ['r2', 11, 80], ['r3', 13, 90]] as const) {
      expect(drawn.every(states => states[key].length === length && states[key].includes(1))).toBe(true)
      expect(new Set(drawn.map(states => states[key].join(''))).size, key).toBeGreaterThan(atLeast)
    }
    const [first, second] = [await info(createNextBitsChallenge('geffe')), await info(createNextBitsChallenge('geffe'))]
    expect(first.bits).not.toEqual(second.bits)
  })

  it('refuses a register that a shorter one replaces, and one whose bits repeat', () => {
    const shorter = registerOf(fixture.shorter), repeating = registerOf(fixture.repeating)
    expect(generate(shorter.coefficients, shorter.initial, 128).bits.join('')).toBe(fixture.shorter.stream)
    expect(berlekampMasseyTrace(parseBits(fixture.shorter.stream)).length).toBe(fixture.shorter.shortest_length)
    expect(isFairRegister(shorter)).toBe(false)

    expect(generate(repeating.coefficients, repeating.initial, 128).bits.join('')).toBe(fixture.repeating.stream)
    expect(fixture.repeating.period).toBe(63)
    expect(berlekampMasseyTrace(parseBits(fixture.repeating.stream)).length).toBe(24)
    expect(isFairRegister(repeating)).toBe(false)

    // Made by hand: with tap 24 alone, the 24 first bits come out again and again. No shorter register does this.
    const cycling: HiddenRegister = { coefficients: connection(24, [24]), initial: parseBits('1' + '0'.repeat(23)) }
    const { bits } = generate(cycling.coefficients, cycling.initial, 128)
    expect(bits.join('')).toBe(('1' + '0'.repeat(23)).repeat(6).slice(0, 128))
    expect(berlekampMasseyTrace(bits).length).toBe(24)
    expect(isFairRegister(cycling)).toBe(false)
  })

  it('is never won by a constant answer or by copying the observed bits', async () => {
    for (const exercise of ['single-register', 'geffe'] as const) {
      const { bits } = await info(createNextBitsChallenge(exercise))
      const copies = Array.from({ length: 64 }, (_, back) => Array.from({ length: 64 }, (_, index) => bits[bits.length - 1 - back + (index % (back + 1))]))
      for (const answer of [Array(64).fill(0), Array(64).fill(1), bits.slice(0, 64), bits.slice(-64).map(bit => 1 - bit), ...copies]) {
        expect(await play(createNextBitsChallenge(exercise), answer)).toMatchObject({ won: false })
      }
    }
  }, 30_000)

  it('counts a prediction only when all 64 bits are right', async () => {
    for (const exercise of ['single-register', 'geffe'] as const) {
      const next = fixedNext[exercise]
      expect(evaluatePrediction(next, next)).toEqual({ correct: 64, firstWrong: null, won: true })
      expect(evaluatePrediction(next.map(bit => (1 - bit) as Bit), next)).toEqual({ correct: 0, firstWrong: 0, won: false })
      for (let offset = 0; offset < PREDICT_BITS; offset++) {
        const answer = next.map((bit, index) => (index === offset ? 1 - bit : bit) as Bit)
        expect(evaluatePrediction(answer, next)).toEqual({ correct: 63, firstWrong: offset, won: false })
        expect(await play(fixedGame(exercise), answer)).toMatchObject({ won: false })
      }
    }
  })

  it('explains a win and a loss in plain words', () => {
    const next = fixedNext.geffe
    expect(explainPrediction(evaluatePrediction(next, next))).toEqual({
      title: 'Next 64 bits predicted', detail: 'All 64 bits are the bits that the hidden generator produced next.',
    })
    const answer = next.map((bit, index) => (index === 5 || index === 9 ? 1 - bit : bit) as Bit)
    expect(explainPrediction(evaluatePrediction(answer, next))).toEqual({
      title: 'Prediction failed',
      detail: '62 of 64 bits are right, and the first wrong bit is at offset 5, counted from 0. Pure guessing gets about half of the bits right. To win, all 64 must be right.',
    })
  })

  it('stops the game on a wrong answer shape, an argument to info() or too many calls', async () => {
    const game = fixedGame('single-register')
    const next = fixedNext['single-register']
    expect(game.parseResult([...next])).toEqual(next)
    for (const wrong of [null, 7, next.join(''), Uint8Array.from(next), { bits: next }]) {
      expect(() => game.parseResult(wrong)).toThrow(/must return a list of 64 bits/)
    }
    expect(() => game.parseResult([])).toThrow(/exactly 64 bits, but the list has 0/)
    expect(() => game.parseResult(next.slice(1))).toThrow(/exactly 64 bits, but the list has 63/)
    expect(() => game.parseResult([...next, 0])).toThrow(/exactly 64 bits, but the list has 65/)
    for (const [item, says] of [[2, '2'], [-1, '-1'], [0.5, '0.5'], [true, 'True'], [false, 'False'], ['1', 'not a number'], [null, 'not a number']] as const) {
      expect(() => game.parseResult([next[0], item, ...next.slice(2)])).toThrow(`Item 1 of your list is ${says}. Every item must be the number 0 or 1.`)
    }
    for (const argument of ['bits', null, [1]]) {
      await expect(fixedGame('geffe').oracles.info(argument)).rejects.toThrow(/nothing between the parentheses/)
    }
    const busy = fixedGame('geffe')
    for (let call = 0; call < INFO_LIMIT; call++) await busy.oracles.info([])
    await expect(busy.oracles.info([])).rejects.toThrow(/at most 8 calls/)
  })

  it('records the answer, the true bits and the secret only after the game', async () => {
    const zeros = Array<Bit>(64).fill(0)
    const single = await play(fixedGame('single-register'), zeros)
    const row = fixture.registers[1]
    expect(single.record).toEqual({
      exercise: 'single-register', predicted_bits: '0'.repeat(64), next_bits: row.next,
      correct_bits: row.next.split('0').length - 1, first_wrong_offset: row.next.indexOf('1'),
      register_length: 29, register_taps: row.taps, first_state: row.state,
    })
    const geffe = await play(fixedGame('geffe'), fixedNext.geffe)
    expect(geffe.record).toEqual({
      exercise: 'geffe', predicted_bits: fixture.geffe.next, next_bits: fixture.geffe.next, correct_bits: 64, first_wrong_offset: null,
      state_r1: fixture.geffe.states.R1, state_r2: fixture.geffe.states.R2, state_r3: fixture.geffe.states.R3,
    })
  })
})
