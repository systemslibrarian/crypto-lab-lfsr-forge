def run_register(taps: list[int], state: list[int], count: int) -> list[int]:
    stream = list(state)
    while len(stream) < count:
        new_bit = 0
        for tap in taps:
            new_bit ^= stream[-tap]
        stream.append(new_bit)
    return stream[:count]


def as_number(bits: list[int]) -> int:
    """Pack a list of bits into one integer, so that many bits are compared at once."""
    return int("".join(map(str, reversed(bits))), 2)


def best_stream(taps: list[int], target: list[int], use: list[int], total: int) -> list[int]:
    """Try every state of ONE register. Return the output that agrees best with `target`.

    Only the positions where `use` is 1 are compared.
    """
    # Each register runs through all its nonzero states before it repeats. So we run
    # it once, and every state is one starting point in that long stream.
    length = taps[-1]
    period = 2 ** length - 1
    long_stream = run_register(taps, [1] + [0] * (length - 1), period + total)
    packed, wanted, mask = as_number(long_stream), as_number(target), as_number(use)

    def mistakes(start: int) -> int:
        return (((packed >> start) ^ wanted) & mask).bit_count()

    start = min(range(period), key=mistakes)
    return long_stream[start:start + total]


def predict(scenario) -> list[int]:
    info = scenario.info()
    z, taps = info["bits"], info["taps"]
    total = len(z) + info["predict"]

    # The output z equals x1 in about 3 of 4 cases: always when x2 is 1, and about half of
    # the time when x2 is 0. In the same way, z equals x3 in about 3 of 4 cases. The stream of
    # a wrong state agrees with z in only about half of the cases. So we can find R1 and R3
    # one at a time.
    everywhere = [1] * len(z)
    x1 = best_stream(taps["R1"], z, everywhere, total)
    x3 = best_stream(taps["R3"], z, everywhere, total)

    # Where x1 and x3 differ, z shows which one x2 has chosen.
    differ = [a ^ c for a, c in zip(x1, x3)][:len(z)]
    chosen = [1 if a == bit else 0 for a, bit in zip(x1, z)]
    x2 = best_stream(taps["R2"], chosen, differ, total)

    # All three streams already go on past the observed bits. Combine them there.
    combined = [a if b else c for a, b, c in zip(x1, x2, x3)]
    return combined[len(z):]
