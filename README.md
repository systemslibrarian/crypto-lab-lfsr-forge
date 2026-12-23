# LFSR Forge

## What It Is

LFSR Forge is a browser lab for binary Fibonacci linear-feedback shift registers, the Berlekamp–Massey (BM) synthesis algorithm over GF(2), Boolean combining functions, and bounded correlation attacks. Given consecutive known keystream bits, it fits a recurrence, freezes a forecast, checks it against the original generator, and separately compares recovered states with hidden states. Aligned known plaintext and ciphertext from XOR stream encryption can disclose those keystream bits. This is not a ciphertext-only attack, and it is not production crypto — it is a teaching demo with deliberately small registers.

Panel 06 adds a hand-rolled, eSTREAM-vector-checked Trivium: three coupled nonlinear feedback registers, the same existing BM and forecast routines, and an actual public-output key recovery when initialization is deliberately removed.

Panel 07 adds an exact, editable four-input Boolean-function audit. It computes the ANF and degree, all 16 Walsh coefficients, balance, nonlinearity, correlation immunity, resiliency, every fixed-subset restriction, and a complete degree-at-most-two algebraic-immunity search. Three executable counterexamples show why no one of those metrics certifies a stream cipher.

Panel 08 executes a cube sum and superpoly recovery on a separate three-secret/four-public toy oracle over GF(2). It exhausts four cube faces during preprocessing, admits three affine maxterms to a rank-three solve, freezes a three-bit candidate, and checks four disjoint held-out observations before a separate controller comparison. The oracle executes no Trivium state or round and makes no claim against full Trivium.

Panel 09 is a separately labeled historical A5/1 lesson, tied to the reverse-engineered Briceno–Goldberg–Wagner (BGW) definition rather than presented as a modern design. It reproduces the published Kc/COUNT test vector and two consecutive 114-bit bursts, with derived post-key, post-COUNT, and post-100 register checkpoints, then asks the learner to predict a pre-clock majority decision beside a counterfactual regular step. Its second exercise receives an extraordinarily privileged leak of 52 exact bits from one post-100 keystream-start state and enumerates the other 12 state bits; this bounded adaptation is neither a published A5/1 attack nor session-key recovery.

In the Challenge below the nine panels, students write their own attack in Python. The program receives the first output bits of a hidden generator and must predict the next 64. The first exercise uses one hidden register, and the second uses the Geffe generator, where the program that wins the first exercise fails.

The app is a static Vite/TypeScript frontend. All states and generated bits remain in browser memory; there is no backend, account, storage of session secrets, or telemetry. Hiding a challenge from the interface is an experimental boundary, not protection from a browser owner using developer tools.

## Exhibits

1. **Watch a register:** step a visible five-stage LFSR, then collect one or more bits from a fresh hidden primitive register with supported degree 3–12.
2. **Follow BM:** inspect the immutable per-bit discrepancy trace and the finite-prefix complexity profile. User-entered sequences get analysis without a ground-truth verdict.
3. **Freeze and check:** predict 64 bits from a copied hidden prefix, compare them with the original continuation, then separately confirm the original parameters. Reproducible shared-prefix, early-failure, and early-success examples show why fewer than 2r bits can succeed or fail.
4. **Inspect Geffe:** step its three disclosed registers and selector truth table, then measure the equivalent recurrence from 466 bits.
5. **Recover hidden Geffe states:** scan R1 and R3 agreement on 300 copied output bits, derive R2 constraints, test candidate triples, freeze 64 bits, verify the original continuation, and separately confirm all three original states. A later 466-bit inspection measures complexity without changing the attack's 300-bit budget.

6. **The deployed answer: Trivium:** step the real 288-bit state, compare measured BM profiles and frozen forecasts with panel 03’s LFSR, then remove the 1,152-round initialization and recover the key from public IV/output. The worker solves 66 independent equations over 80 unknown bits and checks all 16,384 remaining candidates. A separate controller comparison confirms the hidden key.
7. **Audit a Boolean combiner:** edit all 16 outputs of a four-input truth table and inspect exact ANF, Walsh, balance, nonlinearity, correlation-immunity, resiliency, restriction, and annihilator results. Then run parity recurrence fitting, an order-two pair scan against a first-order-resilient function, and a single-register scan against a function with algebraic immunity two. Worker inputs remain public-only and hidden states are compared separately.
8. **Recover a superpoly:** evaluate every assignment of four two-variable public cubes against an explicit degree-four oracle, recover their superpolys by a Möbius transform, and reject the valid C34 cube from the affine solve because its superpoly is quadratic. Three independent equations filter 8 → 4 → 2 → 1 toy-key candidates; four held-out public rows and a controller comparison then confirm the frozen candidate. Dropping C24 remains ambiguous, while flipping C13's sum produces a wrong candidate that the held-outs reject.
9. **Clock historical A5/1:** zero three distinct 19/22/23-bit registers, load the first displayed Kc byte first with each byte least-significant bit first, load the 22-bit COUNT least-significant bit first, and perform 100 output-disabled majority clocks. Predict which registers advance from their pre-clock control bits, execute clock-before-output, and compare a copied counterfactual regular step. Then enumerate all 4,096 completions of a 52-disclosed/12-hidden post-warm-up state against 32 aligned known-keystream bits, freeze the survivor, test 32 disjoint held-out bits, and compare the controller state separately. Executable ambiguity, wrong-clock-model, and corrupted-observation cases stop or reject rather than overclaim.
10. **Challenge (Predict, Intermediate):** write a Python program that predicts the next 64 bits of a hidden generator, and measure how often it wins. See [Challenge: predict the next 64 bits](#challenge-predict-the-next-64-bits).

The Geffe attack's public profile is R1 `1 + D + D^7`, R2 `1 + D^2 + D^11`, and R3 `1 + D + D^3 + D^4 + D^13`, with lengths 7/11/13. The measured periods are 127/2,047/8,191, and the full Geffe linear complexity is 233. The attacker receives a copied output prefix, public profile, and finite search budgets; it receives no hidden states or callable generator.

## Challenge: predict the next 64 bits

Students write a Python function `predict(scenario)` in the page, or on their own computer with the Python kit. `scenario.info()` returns the observed bits and the public facts. The function returns a list of 64 numbers, each 0 or 1. A game is won only when all 64 are the bits that the generator produces next. The page checks this by running the lab's own `generate()` or `geffeBits()` further. Every game draws new hidden values.

| Exercise | The program receives | Hidden | Predicted result |
| --- | --- | --- | --- |
| Predict one hidden register | the first 64 output bits | a length between 24 and 32, and the taps | Berlekamp–Massey wins every game, because 64 bits are at least twice every allowed length |
| Predict the Geffe generator | the first 300 output bits and the public taps | the first states of R1, R2 and R3 | the correlation attack should win every game; the calculated chance of losing one is below one in a million |

- The starters answer with zeros and win no games. Random guessing wins with probability 2^-64.
- In the first exercise, a program can also try every set of taps one by one. It has time only for the shortest registers. In a test in the page it won 4 of 20 games. Other fast ways to find the recurrence, for example solving the linear equations for the taps, win every game as Berlekamp–Massey does.
- The control for the first exercise fits only 24 of the 64 bits. It finds a register that is too short and loses.
- The control for the second exercise is the program that wins the first one, without any change. The shortest single register for the Geffe output has length 233, so Berlekamp–Massey needs 466 observed bits. It has 300 and loses. This is a statement about that program. A program may also use the public taps, for example to simulate its own Geffe generator and to learn the register of length 233 from it. Then 300 observed bits are enough.
- A register is drawn again when a shorter register gives the same bits, or when its bits repeat with a period below 64. So copying the observed bits never wins in the first exercise.

The Python kit, `lfsr-forge-python-kit.zip`, contains the same two games, the starters, the solutions and a short guide. It needs Python 3.10 or newer and nothing else. Its source is in `python/`. The shared student panel comes from [Hidden Bit](https://github.com/systemslibrarian/crypto-lab-hidden-bit). Python runs in the browser with Pyodide and is loaded only when a student starts the first run.

## When to Use It

Use the lab to learn the difference between fitting a finite prefix, forecasting unseen output, and identifying original state. Use panel 07 to compare Boolean criteria that are often conflated: balance, nonlinearity, correlation immunity, resiliency, algebraic degree, and algebraic immunity. Use panel 08 to distinguish public cube enumeration, offline superpoly recovery, online affine solving, and held-out validation. Use panel 09 to trace how irregular majority clocking changes a state-inference model and why fresh evidence must verify a provisional completion. Do **not** use these tiny constructions for real encryption or generalize the result to every nonlinear combiner, SNOW 3G, ZUC, ChaCha20, Grain, full Trivium, or modern cellular encryption. Their structures and attack assumptions differ. Panel 06 runs the same BM check on Trivium, where the measured frozen forecast fails, then shows why that check is not a security proof: the zero-round variant still has no short measured recurrence while its key is recovered.

## Live Demo

[Open LFSR Forge](https://systemslibrarian.github.io/crypto-lab-lfsr-forge/) to run the nine panels in a browser. Deterministic claim fixtures reach cases in which construction or Boolean-function checks pass while an equivalent recurrence or secret register state is still recovered, cases in which incomplete or corrupted cube evidence must not produce a recovery verdict, and the bounded historical A5/1 state-completion outcomes described above.

## What Can Go Wrong

- A BM fit reproduces supplied bits but can forecast incorrectly on an unseen continuation. `N >= 2L_N` is not, by itself, proof that a hidden generator was identified.
- A 300-bit correlation scan is a finite-budget experiment. No candidate, ties, or a wrong top rank do not certify security. The UI reports actual work, search limits, and checked outcomes.
- Revealed verification bits become observations. New collections retire prior live verdicts; a retry uses the enlarged capture and preserves the earlier run's recorded work.
- The Geffe attack uses known keystream at clock zero and public register structure. It makes no ciphertext-only claim.
- Panel 07's Boolean metrics model independent uniform table inputs. Its LFSR sources are deterministic across time, so the page reports their finite empirical agreement separately from the theoretical Walsh probability.
- The panel-07 scans exhaust only 127 single-register states or 105 state pairs at tiny public degrees. They demonstrate concrete correlations, but are not implementations or performance claims for production fast-correlation attacks.
- Algebraic immunity checks annihilators of `f` and `1+f`; high algebraic immunity does not rule out every low-degree relation used by a fast algebraic attack.
- A public-input cube is valid even when its superpoly is nonlinear. Panel 08's C34 cube is excluded only from this bounded affine solve; nonlinear-superpoly techniques are outside the lesson.
- A full-rank system can encode a corrupted observation. The flipped-C13 case recovers the wrong candidate `000`, which is why the lesson freezes the candidate and checks fresh, disjoint public inputs before comparing ground truth.
- Panel 08's 128 raw preprocessing calls and 16 raw online calls are exact counts for its tiny oracle, not Trivium attack costs. It executes neither the 1,152-round cipher nor the reduced 672-, 735-, and 767-round variants analyzed in the cited paper.
- He, Hu, and Liu report that core monomial prediction reached 851 rounds at EUROCRYPT 2024 and that their weak-key superpoly recovery is the first cryptanalytic result on 852-round Trivium. This weak-key result concerns a round-reduced cipher and does not break full Trivium (1,152 initialization rounds). See [Exploring Core Monomial Prediction Further: Weak-Key Superpoly Recovery for 852-Round Trivium](https://hukaisdu.github.io/files/papers/2025-1330-core-monomial-852-trivium.pdf) (IACR ePrint 2025/1330).
- Panel 09 assumes an already aligned 32-bit known keystream and an exact leak of 52 post-warm-up state bits. The remaining 4,096 raw state completions are not proved reachable from Kc initialization, and the experiment neither recovers Kc nor implements a published A5/1 attack.
- Sixteen observed bits leave 11 completions in the fixed A5/1 fixture. Clocking every register instead leaves none after two bits, which rejects that counterfactual model for this fixture; it does not show that irregular clocking is secure.
- Flipping one-based observed bit 29 selects the wrong completion 1409. Its frozen continuation disagrees with the controller in 11 of 32 positions, so no recovery verdict is issued.
- The A5/1 worker receives only the masked 52-bit disclosure, copied observations, clock model, and run identifier. Cancellation, changed evidence, same-scenario restarts, malformed replies, and pagehide retire results before they can become verdicts.

## Real-World Usage

LFSRs and BM appear in coding theory and stream-cipher analysis. BM can synthesize a shortest linear recurrence from observed sequence bits; it does not necessarily reveal an implementation's internal components. The Geffe generator is a historical example showing that nonlinearity and high linear complexity alone do not prevent correlation-based state recovery. See [Massey's 1969 paper](https://crypto.stanford.edu/~mironov/cs359/massey.pdf) and the [*Handbook of Applied Cryptography*, chapter 6 (1996)](https://cacr.uwaterloo.ca/hac/about/chap6.pdf), especially Algorithm 6.30, Table 6.1, and Example 6.50. Panel 07's definitions and caveats are tied to [Siegenthaler (1984)](https://doi.org/10.1109/TIT.1984.1056949), [Xiao and Massey (1988)](https://doi.org/10.1109/18.6037), [Meier and Staffelbach (1989)](https://doi.org/10.1007/BF02252874), [Courtois and Meier (EUROCRYPT 2003)](https://www.iacr.org/archive/eurocrypt2003/26560345/26560345.pdf), [Meier, Pasalic, and Carlet (EUROCRYPT 2004)](https://www.iacr.org/archive/eurocrypt2004/30270469/finaleurocr.pdf), and [Carlet, Dalai, Gupta, and Maitra (2006)](https://doi.org/10.1109/TIT.2006.876253). Panel 08 follows Dinur and Shamir's definitions of cubes, superpolys, maxterms, preprocessing, and online recovery in [*Cube Attacks on Tweakable Black Box Polynomials* (ePrint 2008/385)](https://eprint.iacr.org/2008/385). Its visible note records an apparent inconsistency rather than silently copying the paper's introductory fixture: direct evaluation of the printed polynomial adds a constant 1 to the stated `v3 = 0` face sum. The real-cipher boundary follows the [original Trivium specification](https://cr.yp.to/streamciphers/trivium/desc.pdf). Panel 09 pins the [BGW pedagogical C source](https://github.com/NSAPlayset/TWILIGHTVEGETABLE/blob/02f25aeade71a9addc06e8f9678742e04d25fd59/A5.1/C/A5.1.c) at commit `02f25aeade71a9addc06e8f9678742e04d25fd59` and records fetched-file SHA-256 `72488fd7e9512e40a246c2b137ef49b4fc60b35a69218bc6bc47f88da3ab1eb1`. [Biryukov, Shamir, and Wagner (FSE 2000)](https://doi.org/10.1007/3-540-44706-7_1) supplies the historical register/setup terminology and real-attack boundary. [ETSI TS 143 020 / 3GPP TS 43.020, Annex C](https://www.etsi.org/deliver/etsi_ts/143000_143099/143020/11.05.00_60/ts_143020v110500p.pdf) documents the external 64-bit Kc, 22-bit COUNT, and two 114-bit blocks while referring the internal algorithm to a GSM Association-managed specification; accordingly, this lab labels its internal definition reverse-engineered rather than public-standard text.

## How to Run Locally

Use Node 22 or newer:

```sh
npm ci
npm run dev
```

For the production bundle and browser gate:

```sh
npm test
npm run build
npx playwright install chromium
npm run test:a11y
npm run test:mutations
```

Vite uses the GitHub Pages subpath `/crypto-lab-lfsr-forge/`. The development server prints its local URL.

## Build & Verify

The unit suite covers the published HAC Example 6.33 trace, an independent brute-force shortest-recurrence oracle on every binary sequence through eight bits, the primitive period registry, single-register recovery at the 24-bit target, the Geffe truth table and three periods, complexity 233, conditional R2 recovery, finite budgets, and cancellation. The browser suite drives rendered early success/failure, verdict retirement, a 300-to-364-bit retry, the negative-claim fixture, and WCAG 2.1 A/AA scans at desktop and 380px. The original 13 unit tests and six browser claims remain unchanged. Trivium adds 11 unit tests and five independent browser claims. Boolean analysis adds eight unit tests and three independent browser claims; one unit test checks production Walsh and ANF transforms against direct definitions for all 65,536 four-input functions. Cube analysis adds seven unit tests and two independent browser claims. Its references separately compute all 128 oracle inputs, cube sums, superpoly ANFs, survive/cancel/zero term partitions, ranks, candidate progression, held-out fingerprints, and malformed-input failures. Historical A5/1 adds nine unit tests and four independent browser claims covering the BGW vector, derived setup checkpoints, register presentation, clock-before-output interaction, masked worker boundary, exact candidate progression, held-out/controller verification, three failure cases, and result retirement. Accessibility walks include all nine panels at 1,280px and 380px plus a 320px extension pass, expanding reached A5/1 success and failure states at each width. `npm run test:a11y` runs all Playwright specs, including claims. Use `npm exec -- vitest list` for the current unit inventory and `npm exec -- playwright test --list` for the browser inventory.

Trivium KATs pin three vectors across eSTREAM sets 1, 3 and 5, each with all four
64-byte slices at offsets 0/192/256/448 and the 64-byte XOR digest over the complete
512-byte stream: 15 checks. `src/trivium/vectors.ts` records the exact archived
source revision and both fetched file SHA-256 hashes. The original ECRYPT host
was unavailable; the pinned 2011 archive contains the original `unverified`
run log, and two separately fetched 80/80 copies are byte-identical. No claim
that the original host’s `verified.test-vectors` was obtained is made.

Properties check the real AND taps, state/bit order, the first 66 linear output
relations across 100 random pairs, eight random key recoveries, three full-warm-up
rejections of all candidates, ambiguity and cancellation. The browser tests
contain a separate three-array Trivium and independent BM/forecast implementation;
they check every plotted profile point, frozen predictions, actual worker payload
isolation, separate ground truth, validation, no-op preservation and retirement.
The original LFSR/BM/Geffe modules and benchmark remain unchanged.

`npm run test:mutations` preserves the six original concrete mutations, five
Trivium faults, six Boolean-analysis faults, six cube-analysis faults, and ten historical A5/1 faults. Each requires a passing baseline, actual source diff,
successful changed build, named assertion failure, exact restored build and
passing owning test. Served JavaScript and workers are SHA-256 checked so stale
assets cannot count as mutation evidence. The workflow reruns all 33 cases rather than trusting earlier evidence in `docs/mutation-results.json`.

The Challenge adds 11 unit tests in `src/challenge/next-bits.test.ts`, 12 tests of the Python kit in `python/tests/` and 12 browser tests in `e2e/challenge.spec.ts`. The accessibility walk also visits a finished and a stopped Challenge at each width. `python/fixtures/next-bits.json` holds expected values that were computed with the separate `galois` package, and both the page's game and the kit must reproduce them. `npm test` runs the Python tests and all unit tests. `npm run test:challenge-mutations` puts 42 deliberate mistakes into the rules of the Challenge, one at a time, and requires the named unit test to fail for each. Its results are in `mutation-evidence-challenge.json`.

The CI workflow runs unit tests, builds the production bundle, runs the concrete mutation gate, and then runs the browser/accessibility gate before uploading the Pages artifact. It also gates pull requests, groups minor/patch dependency updates, auto-merges only gate-passing Dependabot PRs, and dispatches the same deployment workflow after a token-authored merge. GitHub Pages must use the **GitHub Actions** source.

## Performance

`node scripts/benchmark-browser.mjs` runs eight independently selected state triples from recorded xorshift seed `0x1f5f2026` in Chromium with a 300-bit capture and the shipped search budget. The [recorded run](docs/benchmark-results.json) on headless Chromium 156 / macOS arm64 recovered and correctly predicted all eight. Seven runs reached the 16-pair cap while still finding the exact triple; this is a budget limit, not a failure. Measured scan times were about 364–401 ms in that environment. These eight cases do not establish a universal recovery rate or a runtime speedup over exhaustive key search.

## Further reading

<!-- BEGIN GENERATED FURTHER READING -->

The research papers and specifications behind this lab: where each construction comes from, the attacks and analyses that test it, and the standards it follows. Each note says what that source adds to this lab.

- **Original Berlekamp–Massey paper.** J. L. Massey. Shift-register synthesis and BCH decoding. IEEE Transactions on Information Theory 15(1), 1969. [doi:10.1109/TIT.1969.1054260](https://doi.org/10.1109/TIT.1969.1054260). Shows that Berlekamp's decoding algorithm finds the shortest linear feedback shift register that generates a given finite sequence: the algorithm that Exhibits 02 and 03 step through and that wins the first Challenge exercise.
- **Correlation attack on combining generators.** T. Siegenthaler. Decrypting a class of stream ciphers using ciphertext only. IEEE Transactions on Computers C-34(1), 1985. [doi:10.1109/TC.1985.1676518](https://doi.org/10.1109/TC.1985.1676518). Shows that a correlation between a nonlinear combiner's output and its registers cuts the number of trials needed to break it, and concludes that they must be uncorrelated: the idea behind the Geffe state recovery in Exhibit 05 and the second Challenge exercise.
- **Fast correlation attacks.** W. Meier, O. Staffelbach. Fast correlation attacks on certain stream ciphers. Journal of Cryptology 1(3), 1989. [doi:10.1007/BF02252874](https://doi.org/10.1007/BF02252874). Introduces fast correlation attacks on register-based stream ciphers; Exhibit 07's scans try every state of tiny registers instead and make no claim about these faster attacks.
- **Algebraic attacks on register-based stream ciphers.** N. T. Courtois, W. Meier. Algebraic attacks on stream ciphers with linear feedback. Advances in Cryptology – EUROCRYPT 2003, Springer, 2003. [doi:10.1007/3-540-39200-9_21](https://doi.org/10.1007/3-540-39200-9_21). Attacks stream ciphers with linear feedback by solving algebraic equations in the secret register state, the threat that Exhibit 07's degree, annihilator and algebraic-immunity checks measure.
- **Original Trivium paper.** C. De Cannière. Trivium: A stream cipher construction inspired by block cipher design principles. Information Security (ISC 2006), Springer, 2006. [doi:10.1007/11836810_13](https://doi.org/10.1007/11836810_13). Builds a very simple synchronous stream cipher by replacing block cipher components with stream cipher ones: the Trivium whose 288-bit state Exhibit 06 steps, measures with Berlekamp–Massey and attacks without its initialization rounds.
- **Original cube attack.** I. Dinur, A. Shamir. Cube attacks on tweakable black box polynomials. Advances in Cryptology – EUROCRYPT 2009, Springer, 2009. [doi:10.1007/978-3-642-01001-9_16](https://doi.org/10.1007/978-3-642-01001-9_16). Introduces the cube attack, which tweaks public inputs to solve for secret key bits, and recovers the key of Trivium reduced to 672, 735 and 767 initialization rounds; Exhibit 08 follows its definitions on a tiny toy oracle, not on Trivium.
- **Real-time attack on A5/1.** A. Biryukov, A. Shamir, D. Wagner. Real time cryptanalysis of A5/1 on a PC. Fast Software Encryption (FSE 2000), Springer, 2001. [doi:10.1007/3-540-44706-7_1](https://doi.org/10.1007/3-540-44706-7_1). Describes a real-time attack on the GSM cipher A5/1 that runs on a single PC; Exhibit 09 takes its register and setup terminology from this paper, and its bounded 4,096-state completion is not this attack.
- **Textbook chapter on LFSR stream ciphers.** A. J. Menezes, P. C. van Oorschot, S. A. Vanstone. Handbook of Applied Cryptography, chapter 6: Stream Ciphers. CRC Press, 1997. [doi:10.1201/9781439821916](https://doi.org/10.1201/9781439821916). Chapter 6 covers LFSRs, linear complexity, the Berlekamp–Massey algorithm and nonlinear combination generators such as the Geffe generator; the lab's unit tests replay its Example 6.33 trace.

<!-- END GENERATED FURTHER READING -->

The page and this list share `src/reading.json`. Run `npm run reading:write` in the application directory after editing it; the build runs `npm run reading:check`. [The verification record](docs/doi-verification.json) records bibliographic metadata and editions. Existing cryptographic code and dated research claims are unchanged.

## Related demos

<!-- BEGIN GENERATED RELATED DEMOS -->

- [Drift Key](https://systemslibrarian.github.io/crypto-lab-drift-key/)
- [Air Stream](https://systemslibrarian.github.io/crypto-lab-air-stream/)
- [Noise to Numbers](https://systemslibrarian.github.io/crypto-lab-noise-to-numbers/)
- [Corrupted Oracle](https://systemslibrarian.github.io/crypto-lab-corrupted-oracle/)
- [ChaCha20 Stream](https://systemslibrarian.github.io/crypto-lab-chacha20-stream/)
- [OTP Vault](https://systemslibrarian.github.io/crypto-lab-otp-vault/)

<!-- END GENERATED RELATED DEMOS -->

---

*One of the browser demos in the [Crypto Lab](https://crypto-lab.systemslibrarian.dev/) suite.*

*"So whether you eat or drink or whatever you do, do it all for the glory of God." — 1 Corinthians 10:31*
