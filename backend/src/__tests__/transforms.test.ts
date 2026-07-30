import { applyTransform } from "../schema/mappers/transforms";

describe("applyTransform", () => {
  it("returns the value unchanged when no transform name is given", () => {
    expect(applyTransform(undefined, "Hello")).toBe("Hello");
    expect(applyTransform(null, "Hello")).toBe("Hello");
  });

  it("returns the value unchanged for an unknown transform name", () => {
    expect(applyTransform("doesNotExist", "Hello")).toBe("Hello");
  });

  it("trimLower trims and lowercases strings", () => {
    expect(applyTransform("trimLower", "  Foo@Bar.com ")).toBe("foo@bar.com");
  });

  it("e164Phone strips formatting characters but keeps digits and leading +", () => {
    expect(applyTransform("e164Phone", "+1 (415) 555-0100")).toBe("+14155550100");
  });

  it("upperStatus trims and uppercases", () => {
    expect(applyTransform("upperStatus", " qualified ")).toBe("QUALIFIED");
  });

  it("passes through non-string values untouched", () => {
    expect(applyTransform("trimLower", 42)).toBe(42);
  });
});
