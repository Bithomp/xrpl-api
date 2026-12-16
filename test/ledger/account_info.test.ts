import nconf from "nconf";
import { expect } from "chai";
import { Client, Models, Wallet } from "../../src/index";

describe("Client", () => {
  describe("isActivated", () => {
    before(async function () {
      this.timeout(15000);
      Client.setup(nconf.get("xrpl:connections:testnet"), { nativeCurrency: "XRP" });
      await Client.connect();
    });

    it("is true for activated", async function () {
      const result: any = await Client.isActivated("rJcEbVWJ7xFjL8J9LsbxBMVSRY2C7DU7rz");
      expect(result).to.eql(true);
    });

    it("is false for not activated", async function () {
      const result: any = await Client.isActivated(Wallet.generateAddress().address);
      expect(result).to.eql(false);
    });
  });

  describe("getAccountInfo", () => {
    describe("testnet", () => {
      before(async function () {
        this.timeout(15000);
        Client.setup(nconf.get("xrpl:connections:testnet"), { nativeCurrency: "XRP" });
        await Client.connect();
      });

      it("is for activated", async function () {
        const accountInfo: any = await Client.getAccountInfo("rHSeZUD5XGjRWq5f1p3DCC3oAP9sg2pgg8");
        expect(accountInfo.account_data).to.eql({
          Account: "rHSeZUD5XGjRWq5f1p3DCC3oAP9sg2pgg8",
          Balance: "99999952",
          Domain: "746573742E626974686F6D702E636F6D",
          Flags: 8388608,
          LedgerEntryType: "AccountRoot",
          OwnerCount: 1,
          PreviousTxnID: "37E88504CC2954367F8C9562A51842773F1D619B58341631A8902190A2718C43",
          PreviousTxnLgrSeq: 190580,
          Sequence: 37217,
          index: "A852DD21A058CBD616BFBE48467EBE560F05EE0A69E70047D52496AF76599B5B",
        });
      });

      it("is for activated with nft", async function () {
        const accountInfo: any = await Client.getAccountInfo("rN6tv3mZtnvjfDWdyvR47uwP4uEi2HuVKM");
        expect(accountInfo.account_data).to.eql({
          Account: "rN6tv3mZtnvjfDWdyvR47uwP4uEi2HuVKM",
          Balance: "95999964",
          FirstNFTokenSequence: 188718,
          Flags: 0,
          LedgerEntryType: "AccountRoot",
          MintedNFTokens: 1,
          NFTokenMinter: "r4zmMHH32XVDhGo8V2dFPZRJexKZc9YDUh",
          OwnerCount: 2,
          PreviousTxnID: "CF4FA289DFE913774D17A9B3CE4627A42C64B047AD9BED7F5F6659B64954293C",
          PreviousTxnLgrSeq: 196855,
          Sequence: 188719,
          index: "F7660AA3686F858FFD9142AD3C2730CDCB1CF8D11664DB34F27F1A421BD1512B",
        });
      });
    });

    describe("xahau", () => {
      before(async function () {
        this.timeout(15000);
        Client.setup(nconf.get("xrpl:connections:xahau"), { loadBalancing: true, nativeCurrency: "XAH" });
        await Client.connect();
      });

      it("parses getSettings", async function () {
        const accountInfoData: any = await Client.getAccountInfoData("rwietsevLFg8XSmG3bEZzFein1g8RBqWDZ", {
          signerLists: true,
        });
        const result: any = Models.getSettings(accountInfoData, false);
        expect(result).to.eql({
          passwordSpent: false,
          requireDestTag: false,
          requireAuth: false,
          depositAuth: false,
          disallowXRP: false,
          disableMaster: false,
          noFreeze: false,
          globalFreeze: false,
          defaultRipple: false,
          disallowIncomingNFTokenOffer: false,
          disallowIncomingCheck: false,
          disallowIncomingPayChan: false,
          disallowIncomingTrustline: false,
          tshCollect: false,
          uriTokenIssuer: true,
          disallowIncomingRemit: false,
          blackholed: false,
          emailHash: "AC143BF8B62329B70917F5BA2347BC99",
          domain: "wietse.com",
          regularKey: "r9PfV3sQpKLWxccdg3HL2FXKxGW2orAcLE",
        });
      });

      it("parses getSettings for blackholed account with signer lists", async function () {
        const accountInfoData: any = await Client.getAccountInfoData("rBiGVAULtVEc2yMnop587w5pgiZ7EWAyUj", {
          signerLists: true,
        });
        const result: any = Models.getSettings(accountInfoData, false);
        expect(result).to.eql({
          passwordSpent: false,
          requireDestTag: false,
          requireAuth: false,
          depositAuth: false,
          disallowXRP: false,
          disableMaster: true,
          noFreeze: false,
          globalFreeze: false,
          defaultRipple: false,
          disallowIncomingNFTokenOffer: false,
          disallowIncomingCheck: false,
          disallowIncomingPayChan: false,
          disallowIncomingTrustline: false,
          tshCollect: true,
          uriTokenIssuer: false,
          disallowIncomingRemit: false,
          blackholed: true,
          regularKey: "rrrrrrrrrrrrrrrrrrrrBZbvji",
        });
      });
    });
  });

  describe("getAccountInfoData", () => {
    describe("testnet", () => {
      before(async function () {
        this.timeout(15000);
        Client.setup(nconf.get("xrpl:connections:testnet"), { nativeCurrency: "XRP" });
        await Client.connect();
      });

      it("is for activated", async function () {
        const accountInfoData: any = await Client.getAccountInfoData("rHSeZUD5XGjRWq5f1p3DCC3oAP9sg2pgg8");
        expect(accountInfoData).to.eql({
          Account: "rHSeZUD5XGjRWq5f1p3DCC3oAP9sg2pgg8",
          Balance: "99999952",
          Domain: "746573742E626974686F6D702E636F6D",
          Flags: 8388608,
          LedgerEntryType: "AccountRoot",
          OwnerCount: 1,
          PreviousTxnID: "37E88504CC2954367F8C9562A51842773F1D619B58341631A8902190A2718C43",
          PreviousTxnLgrSeq: 190580,
          Sequence: 37217,
          index: "A852DD21A058CBD616BFBE48467EBE560F05EE0A69E70047D52496AF76599B5B",
        });
      });

      it("is for activated in old format", async function () {
        const accountInfoData: any = await Client.getAccountInfoData("rHSeZUD5XGjRWq5f1p3DCC3oAP9sg2pgg8", {
          formatted: true,
        });

        expect(accountInfoData).to.eql({
          sequence: 37217,
          xrpBalance: "99.999952",
          ownerCount: 1,
          previousAffectingTransactionID: "37E88504CC2954367F8C9562A51842773F1D619B58341631A8902190A2718C43",
          previousAffectingTransactionLedgerVersion: 190580,
        });
      });

      it("is for activated with signers", async function () {
        const accountInfoData: any = await Client.getAccountInfoData("rHSeZUD5XGjRWq5f1p3DCC3oAP9sg2pgg8", {
          signerLists: true,
        });
        expect(accountInfoData).to.eql({
          Account: "rHSeZUD5XGjRWq5f1p3DCC3oAP9sg2pgg8",
          Balance: "99999952",
          Domain: "746573742E626974686F6D702E636F6D",
          Flags: 8388608,
          LedgerEntryType: "AccountRoot",
          OwnerCount: 1,
          PreviousTxnID: "37E88504CC2954367F8C9562A51842773F1D619B58341631A8902190A2718C43",
          PreviousTxnLgrSeq: 190580,
          Sequence: 37217,
          index: "A852DD21A058CBD616BFBE48467EBE560F05EE0A69E70047D52496AF76599B5B",
          signer_lists: [],
        });
      });

      it("is for not activated", async function () {
        const account: string = Wallet.generateAddress().address;
        const result: any = await Client.getAccountInfoData(account);

        expect(result).to.eql({
          account: account,
          error: "actNotFound",
          error_code: 19,
          error_message: "Account not found.",
          status: "error",
          validated: true,
        });
      });

      it("parses getSettings", async function () {
        const accountInfoData: any = await Client.getAccountInfoData("rHSeZUD5XGjRWq5f1p3DCC3oAP9sg2pgg8");
        const result: any = Models.getSettings(accountInfoData);
        expect(result).to.eql({
          defaultRipple: true,
          domain: "test.bithomp.com",
        });
      });

      it("parses getSettings with signers", async function () {
        const accountInfoData: any = await Client.getAccountInfoData("rHSeZUD5XGjRWq5f1p3DCC3oAP9sg2pgg8", {
          signerLists: true,
        });
        const result: any = Models.getSettings(accountInfoData);
        expect(result).to.eql({
          defaultRipple: true,
          domain: "test.bithomp.com",
        });
      });

      it("parses getSettings show false", async function () {
        const accountInfoData: any = await Client.getAccountInfoData("rHSeZUD5XGjRWq5f1p3DCC3oAP9sg2pgg8", {
          signerLists: true,
        });
        const result: any = Models.getSettings(accountInfoData, false);
        expect(result).to.eql({
          blackholed: false,
          defaultRipple: true,
          depositAuth: false,
          disableMaster: false,
          disallowXRP: false,
          domain: "test.bithomp.com",
          globalFreeze: false,
          noFreeze: false,
          passwordSpent: false,
          requireAuth: false,
          requireDestTag: false,
          disallowIncomingCheck: false,
          disallowIncomingNFTokenOffer: false,
          disallowIncomingPayChan: false,
          disallowIncomingTrustline: false,
          allowTrustLineClawback: false,
          allowTrustLineLocking: false,
        });
      });
    });

    describe("mainnet", () => {
      before(async function () {
        this.timeout(15000);
        Client.setup(nconf.get("xrpl:connections:mainnet"), { loadBalancing: true, nativeCurrency: "XRP" });
        await Client.connect();
      });

      it("parses getSettings for blackholed", async function () {
        const accountInfoData: any = await Client.getAccountInfoData("rBithomp3UNknnjo8HKNfyS5MN4kdPTZpW", {
          signerLists: true,
        });
        const result: any = Models.getSettings(accountInfoData);
        expect(result).to.eql({
          blackholed: true,
          defaultRipple: true,
          disableMaster: true,
          disallowXRP: true,
          domain: "bithomp.com",
          emailHash: "576EDA7E0D04BC218DAA8A501FCA50B6",
          passwordSpent: true,
          regularKey: "rrrrrrrrrrrrrrrrrrrrBZbvji",
        });
      });

      it("parses getSettings for blackholed show false", async function () {
        const accountInfo: any = await Client.getAccountInfo("rBithomp3UNknnjo8HKNfyS5MN4kdPTZpW", {
          signerLists: true,
        });
        const result: any = Models.getSettings(accountInfo.account_data, false);
        expect(result).to.eql({
          blackholed: true,
          defaultRipple: true,
          depositAuth: false,
          disableMaster: true,
          disallowXRP: true,
          domain: "bithomp.com",
          emailHash: "576EDA7E0D04BC218DAA8A501FCA50B6",
          regularKey: "rrrrrrrrrrrrrrrrrrrrBZbvji",
          globalFreeze: false,
          noFreeze: false,
          passwordSpent: true,
          requireAuth: false,
          requireDestTag: false,
          disallowIncomingCheck: false,
          disallowIncomingNFTokenOffer: false,
          disallowIncomingPayChan: false,
          disallowIncomingTrustline: false,
          allowTrustLineClawback: false,
          allowTrustLineLocking: false,
        });
      });

      it("parses getSettings for signers show false", async function () {
        const accountInfoData: any = await Client.getAccountInfoData("rBg2FuZT91C52Nny68houguJ4vt5x1o91m", {
          signerLists: true,
        });

        expect(accountInfoData.signer_lists).to.eql([
          {
            Flags: 65536,
            LedgerEntryType: "SignerList",
            OwnerNode: "0",
            PreviousTxnID: "61BFDE1442D491B58B5976D48F2354DF5E563B2E21A23D649FE1552CE54BF560",
            PreviousTxnLgrSeq: 54051274,
            SignerEntries: [
              {
                SignerEntry: {
                  Account: "re3LGjhrCvthtWWwrfKbVJjXN9PYDeQDJ",
                  SignerWeight: 1,
                },
              },
              {
                SignerEntry: {
                  Account: "rngZ9RUfH6qfpY7M4sb4hgtsPddTtXtLeQ",
                  SignerWeight: 1,
                },
              },
              {
                SignerEntry: {
                  Account: "rfL4znSWfaFkYj8Jrh9184K8EYAN4574Yd",
                  SignerWeight: 1,
                },
              },
              {
                SignerEntry: {
                  Account: "rfkTDtYGVg4N3ru1JoJAZoCpoYYUSHLCiP",
                  SignerWeight: 1,
                },
              },
              {
                SignerEntry: {
                  Account: "rUjBSLwaGxJzBLvt5eVj8VEBzLLgALsx1T",
                  SignerWeight: 1,
                },
              },
              {
                SignerEntry: {
                  Account: "rHH2gS6XikKoEt9i1xAxEBvXLHKFr7oLn8",
                  SignerWeight: 1,
                },
              },
              {
                SignerEntry: {
                  Account: "rLW75SfEdnGVsa3fTFkSaDTzXuFapwNYtf",
                  SignerWeight: 1,
                },
              },
              {
                SignerEntry: {
                  Account: "rMY6Wm2RWQLN4d3Jjz15MKP74GJWVQE2pb",
                  SignerWeight: 1,
                },
              },
            ],
            SignerListID: 0,
            SignerQuorum: 3,
            index: "407C155CFD9D93415764E5F5456D530B727CB674BF91F253C9C617561EFD4C94",
          },
        ]);

        const result: any = Models.getSettings(accountInfoData, false);

        expect(result).to.eql({
          passwordSpent: false,
          requireDestTag: false,
          requireAuth: false,
          depositAuth: false,
          disallowXRP: false,
          disableMaster: true,
          noFreeze: false,
          globalFreeze: false,
          defaultRipple: false,
          blackholed: false,
          disallowIncomingCheck: false,
          disallowIncomingNFTokenOffer: false,
          disallowIncomingPayChan: false,
          disallowIncomingTrustline: false,
          allowTrustLineClawback: false,
          allowTrustLineLocking: false,
        });
      });
    });
  });
});
