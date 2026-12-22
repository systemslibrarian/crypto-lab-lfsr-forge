# LFSR Forge Python kit

This kit plays the same games as the
[Challenge on the page](https://systemslibrarian.github.io/crypto-lab-lfsr-forge/#challenge),
on your own computer. You need Python 3.10 or newer. There is nothing to install.

## Start here

1. Open `starters/single_register.py` and read it. It already reads the observed bits for you.
2. Run it. It predicts only zeros, so it wins no games yet.

   ```sh
   python3 run_game.py starters/single_register.py
   ```

3. Change the program until it wins. Then do the same with `starters/geffe.py`.

On Windows, type `py` instead of `python3`.

## The two exercises

| File | Your program receives | What is hidden |
| --- | --- | --- |
| `single_register.py` | the first 64 output bits of one register | its length (24 to 32) and its taps |
| `geffe.py` | the first 300 output bits of the Geffe generator, and the taps of its three registers | the first state of each register |

Both programs define `predict(scenario)` and return a list of 64 numbers, each 0 or 1: the next
64 output bits, next bit first. You win a game when all 64 are right. Every game draws new
hidden values. You may call `scenario.info()` up to 8 times in a game.

A tap t means that each new bit uses the bit t places back. The new bit is the XOR of all bits
that the taps choose.

`run_game.py` prints what happened in each game, then your success rate with a 95% interval.
Add `--trials 20` to play more games.

## Try your first program on the Geffe generator

In both games you write `predict(scenario)`, and `info()` gives the bits under the same name. So a
program for the first game also runs in the second one:

```sh
python3 run_game.py solutions/single_register.py --exercise geffe
```

It loses. The shortest single register for the Geffe output has length 233, so Berlekamp-Massey
needs 2 × 233 = 466 bits, and the game gives 300.

## What is in the kit

- `starters/`: programs for you to finish.
- `solutions/`: one worked answer for each exercise. Try it yourself first.
- `oracle.py`: the two generators and the rules of the game.
- `run_game.py`: plays the games and counts the wins.
- `labkit/`: small helper functions. You do not need to read them.
- `tests/` and `fixtures/`: checks for the kit itself. Run them with
  `python3 -m unittest discover -s tests`.

These generators are small teaching examples. Do not use them to encrypt anything.
