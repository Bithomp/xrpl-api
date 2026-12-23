import { expect } from "chai";
import { Parse } from "../../src/index";

const { removeGenericCounterparty } = Parse.Utils;

describe("removeGenericCounterparty", () => {
  const amount = { currency: "USD", value: "0" };
  const address = "rSource";

  it("removes both matching fields from parsed amounts without mutating the input", () => {
    const parsed = Object.freeze(Parse.Ledger.parseAmount({ ...amount, issuer: address }));
    expect(removeGenericCounterparty(parsed, address)).to.eql(amount);
  });

  it("removes only the matching field when the addresses differ", () => {
    const mixed = { ...amount, issuer: address, counterparty: "rOther" };
    expect(removeGenericCounterparty(mixed, address)).to.eql({ ...amount, counterparty: "rOther" });
    expect(removeGenericCounterparty(mixed, "rOther")).to.eql({ ...amount, issuer: address });
  });

  it("accepts either field on its own", () => {
    expect(removeGenericCounterparty({ ...amount, issuer: address }, address)).to.eql(amount);
    expect(removeGenericCounterparty({ ...amount, counterparty: address }, address)).to.eql(amount);
  });

  it("returns unrelated, native and MPT amounts unchanged", () => {
    for (const input of [
      { ...amount, issuer: "rOther", counterparty: "rOther" },
      { currency: "XRP", value: "0" },
      { currency: "XAH", value: "0" },
      { mpt_issuance_id: "006419063CEBEB49FC20032206CE0F203138BFC59F1AC578", value: "1" },
    ]) {
      expect(removeGenericCounterparty(input, address)).to.equal(input);
    }
  });
});
