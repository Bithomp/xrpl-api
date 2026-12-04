import { mock } from "node:test";
import nconf from "nconf";
import { expect } from "chai";
import type { Connection } from "../../src/connection";
import { Client } from "../../src/index";

describe("Client", () => {
  describe("getAccountObjects", () => {
    before(async function () {
      this.timeout(15000);
      Client.setup(nconf.get("xrpl:connections:testnet"), { nativeCurrency: "XRP" });
      await Client.connect();
    });

    it("works", async function () {
      const result: any = await Client.getAccountObjects("rHSeZUD5XGjRWq5f1p3DCC3oAP9sg2pgg8");
      expect(Object.keys(result).sort()).to.include.members(["account", "account_objects", "ledger_hash", "ledger_index", "validated"]);
      expect(JSON.stringify(result.account_objects)).to.eql(
        '[{"Balance":{"currency":"FOO","issuer":"rrrrrrrrrrrrrrrrrrrrBZbvji","value":"-123.45"},"Flags":131072,"HighLimit":{"currency":"FOO","issuer":"rHSeZUD5XGjRWq5f1p3DCC3oAP9sg2pgg8","value":"1000000000"},"HighNode":"0","LedgerEntryType":"RippleState","LowLimit":{"currency":"FOO","issuer":"rESkTa8rXUGKs1njRrJGYSTwB5R1XYCEAt","value":"0"},"LowNode":"0","PreviousTxnID":"21F6B5FB328F020706C6F0F82A6536DF86771C542E7B9D1F2BA61F14A3609D6B","PreviousTxnLgrSeq":37510,"index":"B3640F185360BA74AE095111422699F02B7408C6B26A743216ABC65840D0E27F"}]'
      );
    });
  });

  describe("getAccountAllObjects", () => {
    before(async function () {
      this.timeout(15000);
      Client.setup(nconf.get("xrpl:connections:mainnet"), { nativeCurrency: "XRP" });
      await Client.connect();
    });

    it("works", async function () {
      this.timeout(400000);
      const result: any = await Client.getAccountAllObjects("rvYAfWj5gh67oV6fW32ZzP3Aw4Eubs59B", { delay: 2500 });

      expect(result.error).not.to.exist;

      delete result._nodepref; // can be omitted
      expect(Object.keys(result).sort()).to.eql([
        "account",
        "account_objects",
        "ledger_hash",
        "ledger_index",
        "validated",
      ]);
      expect(result.account_objects.length).to.gt(5000); // 47311
    });

    it("works with limit 50", async function () {
      const result: any = await Client.getAccountAllObjects("rvYAfWj5gh67oV6fW32ZzP3Aw4Eubs59B", { limit: 50 });
      delete result._nodepref; // can be omitted
      expect(Object.keys(result).sort()).to.eql([
        "account",
        "account_objects",
        "ledger_hash",
        "ledger_index",
        "limit",
        "marker",
        "validated",
      ]);
      expect(result.limit).to.eq(50);
      expect(result.marker).to.not.eq(undefined);
      expect(result.marker).to.be.a("string");
      expect(result.account_objects.length).to.eq(50);
    });

    it("works with limit and marker", async function () {
      const result1: any = await Client.getAccountAllObjects("rvYAfWj5gh67oV6fW32ZzP3Aw4Eubs59B", { limit: 200 });
      expect(result1.marker).to.be.a("string");

      const result2: any = await Client.getAccountAllObjects("rvYAfWj5gh67oV6fW32ZzP3Aw4Eubs59B", {
        limit: 200,
        marker: result1.marker,
      });

      expect(result2.marker).to.be.a("string");
      expect(result2.marker).to.not.eq(result1.marker);

      const result1Indexes = result1.account_objects.map((obj: any) => obj.index);
      const result2Indexes = result2.account_objects.map((obj: any) => obj.index);
      expect(result1Indexes).to.not.include.members(result2Indexes);
    });

    it("works with limit 500", async function () {
      const result: any = await Client.getAccountAllObjects("rvYAfWj5gh67oV6fW32ZzP3Aw4Eubs59B", { limit: 500 });
      expect(result.error).not.to.exist;
      delete result._nodepref; // can be omitted
      expect(Object.keys(result).sort()).to.eql([
        "account",
        "account_objects",
        "ledger_hash",
        "ledger_index",
        "limit",
        "marker",
        "validated",
      ]);
      expect(result.marker).to.not.eq(undefined);
      expect(result.marker).to.be.a("string");
      expect(result.account_objects.length).to.eq(500);
    });

    it("works with limit 401", async function () {
      const result: any = await Client.getAccountAllObjects("rvYAfWj5gh67oV6fW32ZzP3Aw4Eubs59B", { limit: 401 });
      delete result._nodepref; // can be omitted
      expect(Object.keys(result).sort()).to.eql([
        "account",
        "account_objects",
        "ledger_hash",
        "ledger_index",
        "limit",
        "marker",
        "validated",
      ]);
      expect(result.marker).to.not.eq(undefined);
      expect(result.marker).to.be.a("string");
      expect(result.account_objects.length).to.eq(401);
    });

    it("works with timeout", async function () {
      const result: any = await Client.getAccountAllObjects("rvYAfWj5gh67oV6fW32ZzP3Aw4Eubs59B", { timeout: 1 });
      delete result._nodepref; // can be omitted
      expect(Object.keys(result).sort()).to.eql([
        "account",
        "account_objects",
        "ledger_hash",
        "ledger_index",
        "marker",
        "validated",
      ]);
      expect(result.marker).to.not.eq(undefined);
      expect(result.marker).to.be.a("string");
      expect(result.account_objects.length).to.eq(400);
    });
  });

  describe("getAccountLinesObjects", () => {
    describe("testnet", () => {
      before(async function () {
        this.timeout(15000);
        Client.setup(nconf.get("xrpl:connections:testnet"), { nativeCurrency: "XRP" });
        await Client.connect();
      });

      it("returns trustline data", async function () {
        const result: any = await Client.getAccountLinesObjects("rHSeZUD5XGjRWq5f1p3DCC3oAP9sg2pgg8");
        expect(Object.keys(result)).to.eql(["account", "ledger_hash", "ledger_index", "validated", "lines"]);
        expect(result.lines).to.eql([
          {
            account: "rESkTa8rXUGKs1njRrJGYSTwB5R1XYCEAt",
            balance: "123.45",
            currency: "FOO",
            limit: "1000000000",
            limit_peer: "0",
            no_ripple: false,
            no_ripple_peer: false,
            authorized: false,
            peer_authorized: false,
          },
        ]);
      });
    });

    describe("mainnet", () => {
      before(async function () {
        this.timeout(15000);
        Client.setup(nconf.get("xrpl:connections:mainnet"), { nativeCurrency: "XRP" });
        await Client.connect();
      });

      it("returns authorized", async function () {
        const result: any = await Client.getAccountLinesObjects("rQGiUHkytmWPj7VFvy1NLGYm6nSvCHENCA");
        expect(Object.keys(result)).to.eql(["account", "ledger_hash", "ledger_index", "validated", "lines"]);
        expect(result.lines).to.eql([
          {
            account: "rw1nGFn6rnH242H83bBUo5NwHtbQ8juSNC",
            balance: "0",
            currency: "LCA",
            limit: "0.01",
            limit_peer: "100000000",
            no_ripple: true,
            no_ripple_peer: true,
            authorized: true,
            peer_authorized: false,
          },
          {
            account: "rw1nGFn6rnH242H83bBUo5NwHtbQ8juSNC",
            balance: "0",
            currency: "LCD",
            limit: "0.01",
            limit_peer: "100000000",
            no_ripple: true,
            no_ripple_peer: true,
            authorized: true,
            peer_authorized: false,
          },
          {
            account: "rJJNT6SVFVkaYzm81jujHbWTZ1Wb8HLhB1",
            balance: "0",
            currency: "LCA",
            limit: "0.01",
            limit_peer: "100000000",
            no_ripple: true,
            no_ripple_peer: true,
            authorized: true,
            peer_authorized: false,
          },
          {
            account: "rJJNT6SVFVkaYzm81jujHbWTZ1Wb8HLhB1",
            balance: "0",
            currency: "LCD",
            limit: "0.01",
            limit_peer: "100000000",
            no_ripple: true,
            no_ripple_peer: true,
            authorized: true,
            peer_authorized: false,
          },
          {
            account: "rJaCBQcmGgimWTMxopwbCTbrBTQDbwG6UL",
            balance: "0",
            currency: "LCA",
            limit: "0.01",
            limit_peer: "100000000",
            no_ripple: true,
            no_ripple_peer: true,
            authorized: true,
            peer_authorized: false,
          },
          {
            account: "rJaCBQcmGgimWTMxopwbCTbrBTQDbwG6UL",
            balance: "0",
            currency: "LCD",
            limit: "0.01",
            limit_peer: "100000000",
            no_ripple: true,
            no_ripple_peer: true,
            authorized: true,
            peer_authorized: false,
          },
          {
            account: "r9L5QruaoJhZYRYbJyxnSSRtBwtME3Ga6U",
            balance: "0",
            currency: "LCA",
            limit: "0.01",
            limit_peer: "100000000",
            no_ripple: true,
            no_ripple_peer: true,
            authorized: true,
            peer_authorized: false,
          },
          {
            account: "r9L5QruaoJhZYRYbJyxnSSRtBwtME3Ga6U",
            balance: "0",
            currency: "LCD",
            limit: "0.01",
            limit_peer: "100000000",
            no_ripple: true,
            no_ripple_peer: true,
            authorized: true,
            peer_authorized: false,
          },
        ]);
      });

      it("returns no_ripple", async function () {
        const result: any = await Client.getAccountLinesObjects("rpcEZUtUwJURmxrbhkjv4uMRVswtydS3Dg");
        expect(Object.keys(result)).to.eql(["account", "ledger_hash", "ledger_index", "validated", "lines"]);
        expect(result.lines).to.eql([
          {
            account: "rhHwR3yzmjvkToyASSMcbDMbKtSGMHtcbu",
            balance: "0",
            currency: "4D4F445300000000000000000000000000000000",
            limit: "0",
            limit_peer: "0",
            no_ripple: true,
            no_ripple_peer: true,
            authorized: false,
            peer_authorized: false,
          },
          {
            account: "r9oEWVeqiao7eYAfbgykhy7E9H1KHBuAXL",
            balance: "141421356.2373095",
            currency: "03987CA593B67B2FEE3AD107E76AA8AA1FE117B3",
            limit: "141421357",
            limit_peer: "0",
            no_ripple: true,
            no_ripple_peer: false,
            authorized: false,
            peer_authorized: false,
          },
        ]);
      });
    });
  });

  describe("getAccountNFTOffersObjects", () => {
    before(async function () {
      this.timeout(15000);
      Client.setup(nconf.get("xrpl:connections:testnet"), { nativeCurrency: "XRP" });
      await Client.connect();
    });

    it("works for buy", async function () {
      const result: any = await Client.getAccountNFTOffersObjects("rN6tv3mZtnvjfDWdyvR47uwP4uEi2HuVKM");

      expect(Object.keys(result)).to.eql(["account", "ledger_hash", "ledger_index", "validated", "nft_offers"]);
      expect(result.nft_offers).to.eql([
        {
          amount: "3000000",
          flags: 0,
          index: "3D16D559C3D17C85185262C621226FA2FD3E51D0CA21D574319806F1C9DA58F6",
          ledger_index: 196839,
          nft_id: "000B0000F1475F5D5FFB1E867825D2C11C78CBDCC4EF6765137853D300009238",
          owner: "rN6tv3mZtnvjfDWdyvR47uwP4uEi2HuVKM",
          transaction_hash: "3A7794DB8F3022E6E74FF561E3AE145E0DACD842F075F1EDA6C42F98D4BB150F",
        },
      ]);
    });

    it("works for sell", async function () {
      const result: any = await Client.getAccountNFTOffersObjects("r4zmMHH32XVDhGo8V2dFPZRJexKZc9YDUh");

      expect(Object.keys(result)).to.eql(["account", "ledger_hash", "ledger_index", "validated", "nft_offers"]);
      expect(result.nft_offers).to.eql([
        {
          nft_id: "000B0000F1475F5D5FFB1E867825D2C11C78CBDCC4EF6765137853D300009238",
          amount: "4000000",
          flags: 1,
          index: "4DD8FD3BE2AC3489BE5F03994260554F8DC77143A3B10EF8C2D090EE0BD9722D",
          owner: "r4zmMHH32XVDhGo8V2dFPZRJexKZc9YDUh",
          destination: "rN6tv3mZtnvjfDWdyvR47uwP4uEi2HuVKM",
          ledger_index: 196837,
          transaction_hash: "61FCF989D88F3E31647629AEA85ACD9BE57307C006B982AE0370A5918574593B",
        },
        {
          nft_id: "000B0000F1475F5D5FFB1E867825D2C11C78CBDCC4EF67654143F5D50000923A",
          amount: "1000000000000000",
          flags: 1,
          index: "5FE644564AB7052EA0349B0B2FF9FE5D512F0F3DF229940CECF1C90A7792440D",
          owner: "r4zmMHH32XVDhGo8V2dFPZRJexKZc9YDUh",
          ledger_index: 196853,
          transaction_hash: "E6285DF7B3A8F1B2C6537C0D9C593EC3BDA77C29509F30F00410B19847C8E1F8",
        },
        {
          nft_id: "000B0000F1475F5D5FFB1E867825D2C11C78CBDCC4EF67654143F5D50000923A",
          amount: "0",
          flags: 1,
          index: "E4D6D13E4B47AFBFBE06B3E3307972726BC825B768AC83BF4C361E0619AEA41F",
          owner: "r4zmMHH32XVDhGo8V2dFPZRJexKZc9YDUh",
          destination: "rN6tv3mZtnvjfDWdyvR47uwP4uEi2HuVKM",
          expiration: 2529122432,
          ledger_index: 196855,
          transaction_hash: "CF4FA289DFE913774D17A9B3CE4627A42C64B047AD9BED7F5F6659B64954293C",
        },

      ]);
    });
  });

  describe("getAccountDepositPreauthObjects", () => {
    it("requests and returns deposit preauthorization objects", async () => {
      const account = "rf1BiGeXwwQoi8Z2ueFYTEXSwuJYfV2Jpn";
      const expected = {
        account,
        account_objects: [
          {
            Account: account,
            Authorize: "ra5nK24KXen9AHvsdFTKHSANinZseWnPcX",
            Flags: 0,
            LedgerEntryType: "DepositPreauth",
            OwnerNode: "0",
            PreviousTxnID: "CB1BF910C93D050254C049E9003DA1A265C107E0C8DE4A7CFF55FADFD39D5656",
            PreviousTxnLgrSeq: 61965405,
            index: "A43898B685C450DE8E194B24D9D54E62530536A770CCB311BFEE15A27381ABB2",
          },
        ],
        ledger_hash: "A".repeat(64),
        ledger_index: 61965405,
        validated: true,
      };
      const request = mock.fn(async (_request: unknown) => ({ result: structuredClone(expected) }));
      const connection = { request } as unknown as Connection;
      const selectConnection = mock.method(Client, "findConnection", () => connection);

      try {
        expect(await Client.getAccountDepositPreauthObjects(account)).to.eql(expected);
        expect(request.mock.callCount()).to.eq(1);
        expect(request.mock.calls[0].arguments).to.eql([
          {
            command: "account_objects",
            account,
            type: "deposit_preauth",
            ledger_hash: undefined,
            ledger_index: "validated",
            limit: 400,
            marker: undefined,
          },
        ]);
      } finally {
        selectConnection.mock.restore();
      }
    });
  });

  describe("getAccountURITokensObjects", () => {
    before(async function () {
      this.timeout(15000);
      Client.setup(nconf.get("xrpl:connections:test-xahau"), { nativeCurrency: "XAH" });
      await Client.connect();
    });

    // xahau-test network was reset, so we skip this test
    it.skip("works", async function () {
      const result: any = await Client.getAccountURITokensObjects("rGjLQjWZ1vRPzdqPXQM4jksdKQE8oRNd8T");
      expect(Object.keys(result)).to.eql(["account", "ledger_hash", "ledger_index", "validated", "uritokens"]);
      expect(result.uritokens).to.eql([
        {
          flags: 0,
          index: "DB30404B34D1FEDCA500BD84F8A9AC77F18036A1E8966766BDE33595FC41CE57",
          issuer: "r3Q5KufJdkQyaLvHD22fJFVSZCqq4GczyU",
          ledger_index: 4722790,
          owner: "rGjLQjWZ1vRPzdqPXQM4jksdKQE8oRNd8T",
          transaction_hash: "9FFF77CEA7B0A61452E0E6560C6AD1DECFA7DE78DDAB6567E10C54B5547371F8",
          uri: "68747470733A2F2F692E6B796D2D63646E2E636F6D2F656E74726965732F69636F6E732F6F726967696E616C2F3030302F3032372F3437352F53637265656E5F53686F745F323031382D31302D32355F61745F31312E30322E31355F414D2E706E67",
        },
      ]);
    });
  });
});
