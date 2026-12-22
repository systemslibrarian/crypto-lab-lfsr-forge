def berlekamp_massey(bits: list[int]) -> tuple[list[int], int]:
    """Find the shortest register that produces these bits.

    Returns (C, length). C[t] == 1 means: the new bit uses the bit t places back.
    """
    C, length = [1], 0         # the current guess: every bit is 0
    B, distance = [1], 1       # an older guess that failed, and how long ago it failed

    for index, bit in enumerate(bits):
        # Does the current guess explain this bit? 0 means yes, 1 means no.
        discrepancy = bit
        for t in range(1, len(C)):
            discrepancy ^= C[t] & bits[index - t]
        if discrepancy == 0:
            distance += 1
            continue

        # No. Both guesses failed once, so add the older one, moved into place.
        # The two mistakes cancel, and all earlier bits still fit.
        old_C = C
        C = C + [0] * (len(B) + distance - len(C))
        for t, coefficient in enumerate(B):
            C[t + distance] ^= coefficient

        if 2 * length <= index:    # sometimes the register must also become longer
            length = index + 1 - length
            B, distance = old_C, 1
        else:
            distance += 1
    return C, length


def predict(scenario) -> list[int]:
    info = scenario.info()
    bits = info["bits"]

    # 2L output bits in a row are enough to find a register of length L.
    # Here L is at most 32, so 64 bits are always enough.
    C, length = berlekamp_massey(bits)
    print("shortest register: length", length)

    # Use the same rule again and again to go on past the last observed bit.
    stream = list(bits)
    for _ in range(info["predict"]):
        new_bit = 0
        for t in range(1, len(C)):
            new_bit ^= C[t] & stream[-t]
        stream.append(new_bit)
    return stream[len(bits):]
