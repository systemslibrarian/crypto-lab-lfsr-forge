"""Checks for the take-home kit. Run from this folder's parent: python3 -m unittest discover -s tests"""

import contextlib
import io
import json
import subprocess
import sys
import unittest
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT))
sys.dont_write_bytecode = True

import oracle  # noqa: E402
import run_game  # noqa: E402

FIXTURE = json.loads((ROOT / "fixtures" / "next-bits.json").read_text(encoding="utf-8"))
FILES = {"single-register": "single_register.py", "geffe": "geffe.py"}


def bits(text):
    return [int(character) for character in text]


def text(values):
    return "".join(map(str, values))


def register(row):
    return oracle.Register(row["taps"], bits(row["state"]))


ROW = FIXTURE["registers"][1]
STATES = {name: bits(state) for name, state in FIXTURE["geffe"]["states"].items()}
SECRETS = {"single-register": register(ROW), "geffe": STATES}
NEXT = {"single-register": bits(ROW["next"]), "geffe": bits(FIXTURE["geffe"]["next"])}


def program(name, change=None):
    """One of the kit's own programs, ready for run_game.play. `change` replaces one piece of its text."""
    source = (ROOT / name).read_text(encoding="utf-8")
    if change:
        assert source.count(change[0]) == 1, change[0]
        source = source.replace(*change)
    namespace = {"__name__": "__student__"}
    exec(compile(source, name, "exec"), namespace)
    return namespace


class GeneratorTests(unittest.TestCase):
    def test_the_values_of_a_separate_tool_are_reproduced(self):
        for row in FIXTURE["registers"]:
            self.assertEqual(text(oracle.run_register(row["taps"], bits(row["state"]), 128)), row["observed"] + row["next"], row["name"])
            self.assertTrue(oracle.is_fair_register(register(row)), row["name"])
        self.assertEqual(oracle.GEFFE_TAPS, FIXTURE["geffe"]["taps"])
        self.assertEqual(text(oracle.run_geffe(STATES, 364)), FIXTURE["geffe"]["observed"] + FIXTURE["geffe"]["next"])

    def test_the_solution_reproduces_the_published_example(self):
        find = program("solutions/single_register.py")["berlekamp_massey"]
        published = FIXTURE["published"]
        C, length = find(bits(published["bits"]))
        self.assertEqual((length, [t for t, used in enumerate(C) if used and t]), (published["length"], published["taps"]))
        self.assertEqual(find(oracle.run_geffe(STATES, 466))[1], FIXTURE["geffe"]["linear_complexity"])

    def test_registers_that_would_be_too_easy_are_refused(self):
        for name in ("shorter", "repeating"):
            row = FIXTURE[name]
            self.assertEqual(text(oracle.run_register(row["taps"], bits(row["state"]), 128)), row["stream"], name)
            self.assertFalse(oracle.is_fair_register(register(row)), name)
        stream = bits(FIXTURE["repeating"]["stream"])
        self.assertTrue(oracle.needs_full_length(stream, 24))
        self.assertTrue(oracle.repeats(stream, 64))
        self.assertFalse(oracle.repeats(stream, 63))
        self.assertFalse(oracle.needs_full_length(bits(FIXTURE["shorter"]["stream"]), 26))
        # Made by hand: with tap 24 alone, the 24 first bits come out again and again. No shorter register does this.
        cycling = oracle.Register([24], [1] + [0] * 23)
        self.assertTrue(oracle.needs_full_length(oracle.run_register(*cycling, 128), 24))
        self.assertFalse(oracle.is_fair_register(cycling))

    def test_every_game_draws_new_secrets(self):
        drawn = [oracle.draw_register() for _ in range(200)]
        self.assertEqual({len(item.state) for item in drawn}, set(range(24, 33)))
        # Two equal draws among 200 happen about once in 10,000 runs, so one repeat is allowed.
        self.assertGreater(len({tuple(item.taps) for item in drawn}), 198)
        self.assertGreater(len({tuple(item.state) for item in drawn}), 198)
        self.assertTrue(all(item.taps[-1] == len(item.state) and oracle.is_fair_register(item) for item in drawn))
        states = [oracle.draw_states() for _ in range(100)]
        for name, length, at_least in (("R1", 7, 40), ("R2", 11, 80), ("R3", 13, 90)):
            self.assertTrue(all(len(item[name]) == length and any(item[name]) for item in states))
            self.assertGreater(len({tuple(item[name]) for item in states}), at_least)
        for exercise in oracle.EXERCISES:
            self.assertNotEqual(oracle.create_game(exercise).info()["bits"], oracle.create_game(exercise).info()["bits"])


class GameTests(unittest.TestCase):
    def test_the_facts_are_the_ones_on_the_page(self):
        self.assertEqual((oracle.SHORTEST_REGISTER, oracle.LONGEST_REGISTER, oracle.PREDICT_BITS, oracle.INFO_LIMIT), (24, 32, 64, 8))
        self.assertEqual(oracle.Game("single-register", SECRETS["single-register"]).info(),
                         {"bits": bits(ROW["observed"]), "predict": 64, "longest_register": 32})
        self.assertEqual(oracle.Game("geffe", STATES).info(),
                         {"bits": bits(FIXTURE["geffe"]["observed"]), "predict": 64, "taps": {"R1": [1, 7], "R2": [2, 11], "R3": [1, 3, 4, 13]}})

    def test_all_64_bits_must_be_right(self):
        for exercise, right in NEXT.items():
            for shape in (list, tuple):
                result = oracle.Game(exercise, SECRETS[exercise]).finish(shape(right))
                self.assertEqual(result[:2], (True, "Next 64 bits predicted"))
            for offset in range(64):
                answer = [bit ^ (index == offset) for index, bit in enumerate(right)]
                result = oracle.Game(exercise, SECRETS[exercise]).finish(answer)
                self.assertEqual(result[:2], (False, "Prediction failed"))
                self.assertIn(f"63 of 64 bits are right, and the first wrong bit is at offset {offset},", result.detail)

    def test_constant_answers_and_copies_of_the_observed_bits_never_win(self):
        for exercise in oracle.EXERCISES:
            seen = oracle.create_game(exercise).info()["bits"]
            answers = [[0] * 64, [1] * 64, seen[:64], [1 - bit for bit in seen[-64:]]]
            answers += [(seen[-size:] * 64)[:64] for size in range(1, 65)]
            for answer in answers:
                self.assertFalse(oracle.create_game(exercise).finish(answer).won)

    def test_wrong_answers_arguments_and_extra_calls_stop_the_game(self):
        right = NEXT["geffe"]
        for wrong in (None, 7, text(right), bytes(right), {"bits": right}, set(right), iter(right)):
            with self.assertRaisesRegex(TypeError, "must return a list of 64 bits"):
                oracle.Game("geffe", STATES).finish(wrong)
        for wrong in ([], right[1:], right + [0]):
            with self.assertRaisesRegex(ValueError, "exactly 64 bits"):
                oracle.Game("geffe", STATES).finish(wrong)
        for item, says in ((2, "2"), (2.0, "2"), (-1, "-1"), (0.5, "0.5"), (True, "True"), (False, "False"), ("1", "not a number"), (None, "not a number")):
            with self.assertRaisesRegex(ValueError, f"Item 1 of your list is {says}. Every item must be the number 0 or 1"):
                oracle.Game("geffe", STATES).finish([right[0], item, *right[2:]])
        for argument in ("bits", None, [1]):
            with self.assertRaisesRegex(TypeError, "nothing between the parentheses"):
                oracle.Game("geffe", STATES).info(argument)
        game = oracle.Game("geffe", STATES)
        for _ in range(oracle.INFO_LIMIT):
            game.info()
        with self.assertRaisesRegex(RuntimeError, "at most 8 calls"):
            game.info()

    def test_a_program_sees_only_the_public_facts(self):
        for exercise in oracle.EXERCISES:
            self.assertEqual([name for name in dir(oracle.create_game(exercise)) if not name.startswith("_")], ["finish", "info"])

        def caught(scenario):
            try:
                scenario.info("please")
            except TypeError:
                pass
            return NEXT["geffe"]

        with self.assertRaisesRegex(TypeError, "nothing between the parentheses"):
            run_game.play(caught, "geffe")


class ProgramTests(unittest.TestCase):
    def play(self, source, exercise, trials, change=None):
        start = program(source, change)["predict"]
        with contextlib.redirect_stdout(io.StringIO()):
            return sum(run_game.play(start, exercise).won for _ in range(trials))

    def test_solutions_win_every_game_and_starters_none(self):
        for exercise, name in FILES.items():
            self.assertEqual(self.play(f"solutions/{name}", exercise, 20), 20, exercise)
            self.assertEqual(self.play(f"starters/{name}", exercise, 20), 0, exercise)

    def test_the_controls_never_win(self):
        too_few = ("C, length = berlekamp_massey(bits)", "C, length = berlekamp_massey(bits[:24])")
        self.assertEqual(self.play("solutions/single_register.py", "single-register", 20, too_few), 0)
        # The program that wins the first exercise, without any change, on the Geffe generator.
        self.assertEqual(self.play("solutions/single_register.py", "geffe", 20), 0)

    def test_the_command_line_picks_the_exercise_and_counts(self):
        for path, options, line in (
            ("solutions/single_register.py", [], "single-register: 1/1 wins"),
            ("solutions/geffe.py", [], "geffe: 1/1 wins"),
            ("solutions/single_register.py", ["--exercise", "geffe"], "geffe: 0/1 wins"),
            ("starters/single_register.py", [], "single-register: 0/1 wins"),
            ("starters/geffe.py", [], "geffe: 0/1 wins"),
        ):
            command = [sys.executable, "-B", str(ROOT / "run_game.py"), str(ROOT / path), "--trials", "1", *options]
            done = subprocess.run(command, capture_output=True, text=True, check=True)
            self.assertIn(line, done.stdout)


if __name__ == "__main__":
    unittest.main()
