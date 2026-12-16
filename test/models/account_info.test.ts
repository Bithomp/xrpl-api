import { expect } from "chai";
import { Common, Models } from "../../src/index";

describe("Models", () => {
  describe("getSettings blackhole detection", () => {
    const account = {
      Flags: Models.AccountRootFlagsKeys.disableMaster,
      RegularKey: Common.BLACKHOLE_ACCOUNTS[1],
    };

    function withQuorum(SignerQuorum: number): Models.AccountInfoDataResponse {
      return {
        ...account,
        signer_lists: [
          {
            SignerQuorum,
            SignerEntries: [
              { SignerEntry: { Account: Common.ACCOUNT_ZERO, SignerWeight: 5 } },
              { SignerEntry: { Account: "rwietsevLFg8XSmG3bEZzFein1g8RBqWDZ", SignerWeight: 2 } },
              { SignerEntry: { Account: "rKLDcskSc7EaHDkBohxioXcASzDmWcQZNc", SignerWeight: 1 } },
            ],
          },
        ],
      } as Models.AccountInfoDataResponse;
    }

    it("ignores blackhole addresses when the remaining weight falls short of quorum", () => {
      expect(Models.getSettings(withQuorum(4)).blackholed).to.equal(true);
    });

    it("allows the remaining signers to reach quorum together", () => {
      expect(Models.getSettings(withQuorum(3), false).blackholed).to.equal(false);
    });

    it("allows the remaining signers to exceed quorum", () => {
      expect(Models.getSettings(withQuorum(2), false).blackholed).to.equal(false);
    });

    it("distinguishes an empty signer list from unrequested signer data", () => {
      const data = account as Models.AccountInfoDataResponse;
      expect(Models.getSettings({ ...data, signer_lists: [] }).blackholed).to.equal(true);
      expect(Models.getSettings(data, false)).not.to.have.property("blackholed");
    });
  });

  describe("parseSignerListFlags", () => {
    it("returns decoded flags", async function () {
      const result: any = Models.parseSignerListFlags(65536);
      expect(result).to.eql({ oneOwnerCount: true });
    });

    it("returns decoded flags", async function () {
      const result: any = Models.parseSignerListFlags(0);
      expect(result).to.eql({ oneOwnerCount: false });
    });
  });
});
