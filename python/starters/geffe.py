def run_register(taps: list[int], state: list[int], count: int) -> list[int]:
    """The first `count` output bits of a register that starts in `state`.

    A tap t means: the new bit uses the bit t places back. The largest tap is the length.
    """
    stream = list(state)
    while len(stream) < count:
        new_bit = 0
        for tap in taps:
            new_bit ^= stream[-tap]
        stream.append(new_bit)
    return stream[:count]


def geffe(x1: int, x2: int, x3: int) -> int:
    """The Geffe rule: x2 chooses between x1 and x3."""
    return x1 if x2 else x3


def predict(scenario) -> list[int]:
    info = scenario.info()
    bits = info["bits"]        # the first 300 output bits, oldest first
    taps = info["taps"]        # the public taps of the registers "R1", "R2" and "R3"
    count = info["predict"]    # how many bits you must predict: 64
    print("observed:", "".join(map(str, bits)))
    print("public taps:", taps)

    # The secret is the first state of each register: 7, 11 and 13 bits.
    # Trying every combination takes about two billion attempts. That is too slow.
    #
    # TODO: find the states with less work, then run the generator past the 300 bits.
    # For now this answers with zeros, so it wins no games.
    return [0] * count
