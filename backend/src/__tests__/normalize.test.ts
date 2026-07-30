import { normalizeWithMapping, normalizeWithFieldMap } from "../schema/mappers/normalize";

describe("normalizeWithMapping", () => {
  it("maps provider fields to the canonical schema and applies transforms", () => {
    const raw = {
      Email: "  Jane.Doe@Example.com ",
      FirstName: " Jane ",
      LastName: "Doe",
      Phone: "(415) 555-0100",
      Status: "new",
    };

    const result = normalizeWithMapping(raw, [
      { sourceField: "Email", canonicalField: "email", transform: "trimLower" },
      { sourceField: "FirstName", canonicalField: "firstName", transform: "trim" },
      { sourceField: "LastName", canonicalField: "lastName", transform: "trim" },
      { sourceField: "Phone", canonicalField: "phone", transform: "e164Phone" },
      { sourceField: "Status", canonicalField: "status", transform: "upperStatus" },
    ]);

    expect(result).toEqual({
      email: "jane.doe@example.com",
      firstName: "Jane",
      lastName: "Doe",
      phone: "4155550100",
      status: "NEW",
    });
  });

  it("defaults status to NEW when no status mapping is provided", () => {
    const result = normalizeWithMapping(
      { email: "a@b.com" },
      [{ sourceField: "email", canonicalField: "email" }]
    );
    expect(result.status).toBe("NEW");
  });

  it("throws when a required field is missing after mapping", () => {
    expect(() => normalizeWithMapping({ FirstName: "Jane" }, [
      { sourceField: "FirstName", canonicalField: "firstName" },
    ])).toThrow();
  });

  it("ignores raw fields that have no mapping entry", () => {
    const result = normalizeWithMapping(
      { email: "a@b.com", internalScore: 87 },
      [{ sourceField: "email", canonicalField: "email" }]
    );
    expect(result).not.toHaveProperty("internalScore");
  });
});

describe("normalizeWithFieldMap", () => {
  it("supports a plain Map of source->canonical field names", () => {
    const fieldMap = new Map([
      ["email", "email"],
      ["company", "company"],
    ]);
    const result = normalizeWithFieldMap({ email: "a@b.com", company: "Acme" }, fieldMap);
    expect(result.email).toBe("a@b.com");
    expect(result.company).toBe("Acme");
  });
});
