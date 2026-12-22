def predict(scenario) -> list[int]:
    info = scenario.info()
    bits = info["bits"]        # the first 64 output bits, oldest first, for example [0, 1, 1, ...]
    count = info["predict"]    # how many bits you must predict: 64
    print("observed:", "".join(map(str, bits)))
    print("The hidden register has a length of at most", info["longest_register"])

    # Each new bit of the register is the XOR of some earlier bits.
    # You do not know the length, so you do not know how far back it looks.
    # You also do not know its taps, so you do not know which bits it uses.
    #
    # TODO: predict the next bits. Return them as a list of 0s and 1s, next bit first.
    # For now this answers with zeros, so it wins no games.
    return [0] * count
