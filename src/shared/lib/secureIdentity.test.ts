import { newIdentity, newUuid } from "./secureIdentity";

const originalCrypto = Object.getOwnPropertyDescriptor(globalThis, "crypto");

afterEach(() => {
  if (originalCrypto) {
    Object.defineProperty(globalThis, "crypto", originalCrypto);
  } else {
    Reflect.deleteProperty(globalThis, "crypto");
  }
});

test("uses the native cryptographic UUID generator when available", () => {
  const randomUUID = jest.fn(() => "00000000-0000-4000-8000-000000000001");
  Object.defineProperty(globalThis, "crypto", {
    configurable: true,
    value: { randomUUID },
  });

  expect(newIdentity()).toBe("00000000-0000-4000-8000-000000000001");
  expect(randomUUID).toHaveBeenCalledTimes(1);
});

test("constructs a version 4 UUID from cryptographically random bytes", () => {
  const getRandomValues = jest.fn((bytes: Uint8Array) => {
    bytes.fill(0xab);
    return bytes;
  });
  Object.defineProperty(globalThis, "crypto", {
    configurable: true,
    value: { getRandomValues },
  });

  expect(newUuid()).toBe("abababab-abab-4bab-abab-abababababab");
  expect(getRandomValues).toHaveBeenCalledTimes(1);
});

test("fails closed when secure randomness is unavailable", () => {
  Object.defineProperty(globalThis, "crypto", {
    configurable: true,
    value: undefined,
  });

  expect(() => newIdentity()).toThrow("secure random identity generation is unavailable");
});
