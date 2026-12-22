"""The LFSR Forge game: a hidden generator, some of its output bits, and one question.

Every game draws a new secret. You receive the first output bits and must predict the next 64.
All 64 must be right. There are two generators:

    single-register   one shift register with a hidden length (24 to 32) and hidden taps
    geffe             three registers with public taps and hidden states, combined by the Geffe rule

This file is a separate Python version of the game on the page. It uses only the Python
standard library.
"""

import secrets
from collections import namedtuple

EXERCISES = ("single-register", "geffe")
OBSERVED_BITS = {"single-register": 64, "geffe": 300}
PREDICT_BITS = 64
SHORTEST_REGISTER = 24
LONGEST_REGISTER = 32
INFO_LIMIT = 8

# The public taps of panel 04. The largest tap is the length of the register.
GEFFE_TAPS = {"R1": [1, 7], "R2": [2, 11], "R3": [1, 3, 4, 13]}

Register = namedtuple("Register", "taps state")
Result = namedtuple("Result", "won title detail")


def run_register(taps, state, count):
    """The first `count` output bits. A tap t means: the new bit uses the bit t places back."""
    stream = list(state)  # the register gives out its own cells first
    while len(stream) < count:
        new_bit = 0
        for tap in taps:
            new_bit ^= stream[-tap]
        stream.append(new_bit)
    return stream[:count]


def geffe(x1, x2, x3):
    """The Geffe rule: x2 chooses between x1 (when x2 is 1) and x3 (when x2 is 0)."""
    return x1 if x2 else x3


def run_geffe(states, count):
    streams = [run_register(GEFFE_TAPS[name], states[name], count) for name in ("R1", "R2", "R3")]
    return [geffe(*bits) for bits in zip(*streams)]


def needs_full_length(stream, length):
    """True when no shorter register gives the same bits.

    Take `length` windows, each `length` bits wide, starting one bit apart. A shorter register would
    make one of them the XOR of others.
    """
    independent = []
    for start in range(length):
        window = int("".join(map(str, stream[start:start + length])), 2)
        for other in independent:
            window = min(window, window ^ other)
        if window == 0:
            return False
        independent.append(window)
    return True


def repeats(stream, below):
    """True when the bits only repeat a pattern that is shorter than `below`."""
    return any(stream[period:] == stream[:-period] for period in range(1, below))


def is_fair_register(register):
    """The game uses a register only when it is as long as it says and its bits do not repeat."""
    observed = OBSERVED_BITS["single-register"]
    stream = run_register(register.taps, register.state, observed + PREDICT_BITS)
    return needs_full_length(stream, len(register.state)) and not repeats(stream, observed)


def random_state(length):
    while True:
        state = [secrets.randbelow(2) for _ in range(length)]
        if any(state):  # a register full of zeros stays at zero for ever
            return state


def draw_register():
    """A new length, new taps and a new state."""
    while True:
        length = SHORTEST_REGISTER + secrets.randbelow(LONGEST_REGISTER - SHORTEST_REGISTER + 1)
        taps = [tap for tap in range(1, length) if secrets.randbelow(2)] + [length]
        register = Register(taps, random_state(length))
        if is_fair_register(register):
            return register


def draw_states():
    return {name: random_state(taps[-1]) for name, taps in GEFFE_TAPS.items()}


def read_bits(answer):
    """A wrong shape is an error that stops the run. It is never counted as a wrong prediction."""
    if not isinstance(answer, (list, tuple)):
        raise TypeError(f"predict(scenario) must return a list of {PREDICT_BITS} bits, for example [0, 1, 1, ...]. "
                        "Text, bytes and single numbers are not accepted.")
    if len(answer) != PREDICT_BITS:
        raise ValueError(f"predict(scenario) must return exactly {PREDICT_BITS} bits, but the list has {len(answer)}.")
    for index, item in enumerate(answer):
        number = isinstance(item, (int, float))
        if not number or isinstance(item, bool) or item not in (0, 1):
            shown = int(item) if isinstance(item, float) and item.is_integer() else item  # the page shows 2.0 as 2
            raise ValueError(f"Item {index} of your list is {shown if number else 'not a number'}. Every item must be the number 0 or 1. "
                             "Use int(...) to turn True or False into 1 or 0.")
    return [int(item) for item in answer]


def judge(answer, true_bits):
    """Every predicted bit must be the generator's own next bit."""
    wrong = [offset for offset, bit in enumerate(true_bits) if answer[offset] != bit]
    if not wrong:
        return Result(True, "Next 64 bits predicted", f"All {PREDICT_BITS} bits are the bits that the hidden generator produced next.")
    return Result(False, "Prediction failed", f"{len(true_bits) - len(wrong)} of {PREDICT_BITS} bits are right, and the first wrong bit is at offset "
                  f"{wrong[0]}, counted from 0. Pure guessing gets about half of the bits right. To win, all {PREDICT_BITS} must be right.")


class Game:
    """One fresh game. Your program receives this object as `scenario`."""

    def __init__(self, exercise, secret=None):
        if exercise not in EXERCISES:
            raise ValueError(f"choose one of: {', '.join(EXERCISES)}")
        observed = OBSERVED_BITS[exercise]
        if exercise == "single-register":
            register = secret or draw_register()
            stream = run_register(register.taps, register.state, observed + PREDICT_BITS)
            facts = {"longest_register": LONGEST_REGISTER}
        else:
            stream = run_geffe(secret or draw_states(), observed + PREDICT_BITS)
            facts = {"taps": {name: list(taps) for name, taps in GEFFE_TAPS.items()}}
        self._facts = {"bits": stream[:observed], "predict": PREDICT_BITS, **facts}
        self._next_bits = stream[observed:]
        self._calls = 0

    def info(self, *arguments):
        """The observed bits and the public facts. The same values every time."""
        self._calls += 1
        if self._calls > INFO_LIMIT:
            raise RuntimeError(f"This game allows at most {INFO_LIMIT} calls to info().")
        if arguments and arguments not in (([],), ((),)):  # the page cannot tell info([]) from info()
            raise TypeError("Call scenario.info() with nothing between the parentheses.")
        return dict(self._facts)

    def finish(self, answer):
        return judge(read_bits(answer), self._next_bits)


def create_game(exercise):
    return Game(exercise)
