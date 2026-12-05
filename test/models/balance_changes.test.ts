import { expect } from "chai";
import { Models } from "../../src/index";
import { MAINNET_NATIVE_CURRENCY, XAHAU_NATIVE_CURRENCY } from "../../src/common";

describe("Models", () => {
  describe("parseBalanceChanges", () => {
    describe("VaultWithdraw", () => {
      const loadTransaction = () => structuredClone(require("../examples/responses/VaultWithdraw2.json"));
      const asset = "004B6709310D0E87E4F8543561E065CEC14F4DC8EC377CA7";
      const shares = "00000001DF6D5D844AA474BFBDFE8BEFB4BFF39F27002E01";
      const vault = "rM446cXNHQGdJfhW7RY8yFSDBQYQj9gnTY";
      const recipientToken = (tx: any) =>
        tx.meta.AffectedNodes.find(
          (entry: any) =>
            entry.ModifiedNode?.LedgerEntryType === "MPToken" && entry.ModifiedNode.FinalFields.Account === tx.Account
        );
      const parse = (tx: any) =>
        Models.parseBalanceChanges(tx.meta, MAINNET_NATIVE_CURRENCY, tx, { adjustBalancesForSponsorship: true });
      const expectChanges = (tx: any, result: any) => {
        const expected: any = {
          [tx.Account]: [{ mpt_issuance_id: shares, value: "-830000" }],
          [vault]: [
            { mpt_issuance_id: asset, value: "-830000" },
            { mpt_issuance_id: shares, value: "830000" },
          ],
          [tx.Sponsor]: [{ currency: "XRP", value: "-0.000001" }],
        };
        const recipient = tx.Destination || tx.Account;
        expected[recipient] ??= [];
        expected[recipient].push({ mpt_issuance_id: asset, value: "830000" });
        expect(result).to.have.all.keys(Object.keys(expected));
        for (const address of Object.keys(expected)) {
          expect(result[address]).to.have.deep.members(expected[address]);
        }
      };

      it("parses the initial asset credit, redeemed shares, vault debit and sponsored fee for VaultWithdraw2", () => {
        const tx = loadTransaction();
        expectChanges(tx, parse(tx));
      });

      it("credits an explicit destination with an initial zero MPT balance", () => {
        const tx = loadTransaction();
        const token = recipientToken(tx).ModifiedNode;
        tx.Destination = "rs3Nvwmo7YRqLrLW9X9keELoXkDFd2Levt";
        token.FinalFields.Account = tx.Destination;

        expectChanges(tx, parse(tx));
      });

      it("preserves a nonzero recipient balance when calculating the credit", () => {
        const tx = loadTransaction();
        const token = recipientToken(tx).ModifiedNode;
        token.PreviousFields.MPTAmount = "170000";
        token.FinalFields.MPTAmount = "1000000";

        expectChanges(tx, parse(tx));
        expect(token.PreviousFields.MPTAmount).to.equal("170000");
      });

      it("parses a newly created recipient MPToken without normalizing it", () => {
        const tx = loadTransaction();
        const entry = recipientToken(tx);
        const { FinalFields, LedgerIndex, LedgerEntryType } = entry.ModifiedNode;
        entry.CreatedNode = { LedgerIndex, LedgerEntryType, NewFields: FinalFields };
        delete entry.ModifiedNode;

        expectChanges(tx, parse(tx));
        expect(entry.CreatedNode).not.to.have.property("PreviousFields");
      });

      it("returns the same changes on repeated parsing", () => {
        const tx = loadTransaction();
        expectChanges(tx, parse(tx));
        const normalized = structuredClone(tx.meta);

        expectChanges(tx, parse(tx));
        expect(tx.meta).to.eql(normalized);
      });
    });

    describe("LoanPay", () => {
      const cases = [
        {
          fixture: "LoanPay",
          borrower: "rHgMW5NxxzxmMQosVgvATUuiDetk7eKCuf",
          vault: "rD829K6aBc7gCjGS52b7gBq8hat9g55rj",
          owner: "rGyxFJfzi4ZK59ZdiFBy2wkFqYu46AsEzN",
          feePayer: "rHgMW5NxxzxmMQosVgvATUuiDetk7eKCuf",
          issuance: "002ED4668AB208E7BC9963BC83F8FF4D4006B884D910E521",
          debit: "-5100",
          vaultCredit: "5000",
          ownerCredit: "100",
        },
        {
          fixture: "LoanPay2",
          borrower: "ra9cX7ABeK2tWKo8FgBFWS9iLpAepCaRYY",
          vault: "rG4XxfTAUAUN2dt3yrD12ahx2AichbKQD",
          owner: "rn8vzHqE8fYjVu2MmAfMU3kdtt25QWRhUK",
          feePayer: "rn8vzHqE8fYjVu2MmAfMU3kdtt25QWRhUK",
          issuance: "00684122B3B2AD2D2EC6DAFB2EE8DA4EEC448A5E3CC6C099",
          debit: "-5012529",
          vaultCredit: "5000029",
          ownerCredit: "12500",
        },
      ];

      for (const entry of cases) {
        const loadTransaction = () => structuredClone(require(`../examples/responses/${entry.fixture}.json`));
        const expected: any = {
          [entry.borrower]: [{ mpt_issuance_id: entry.issuance, value: entry.debit }],
          [entry.vault]: [{ mpt_issuance_id: entry.issuance, value: entry.vaultCredit }],
          [entry.owner]: [{ mpt_issuance_id: entry.issuance, value: entry.ownerCredit }],
        };
        expected[entry.feePayer].push({ currency: "XRP", value: "-0.000001" });

        const parse = (tx: any) => Models.parseBalanceChanges(tx.meta, MAINNET_NATIVE_CURRENCY, tx);
        const expectChanges = (result: any) => {
          expect(result).to.have.all.keys(Object.keys(expected));
          for (const address of Object.keys(expected)) {
            expect(result[address]).to.have.deep.members(expected[address]);
          }
          const tokenChanges = Object.values(result).flat().filter((balance: any) => balance.mpt_issuance_id);
          expect(tokenChanges.reduce((total: bigint, balance: any) => total + BigInt(balance.value), 0n)).to.equal(0n);
        };

        it(`parses every address change for ${entry.fixture}`, () => {
          expectChanges(parse(loadTransaction()));
        });

        it(`parses first receipts into zero-balance vault and broker owner for ${entry.fixture}`, () => {
          const tx = loadTransaction();
          const owner = tx.meta.AffectedNodes.find(
            (node: any) =>
              node.ModifiedNode?.LedgerEntryType === "MPToken" && node.ModifiedNode.FinalFields.Account === entry.owner
          ).ModifiedNode;
          owner.FinalFields.MPTAmount = entry.ownerCredit;
          delete owner.PreviousFields.MPTAmount;

          expectChanges(parse(tx));
        });

        it(`preserves existing nonzero recipient balances for ${entry.fixture}`, () => {
          const tx = loadTransaction();
          const vault = tx.meta.AffectedNodes.find(
            (node: any) =>
              node.ModifiedNode?.LedgerEntryType === "MPToken" && node.ModifiedNode.FinalFields.Account === entry.vault
          ).ModifiedNode;
          vault.PreviousFields.MPTAmount = "7000000";
          vault.FinalFields.MPTAmount = (7000000n + BigInt(entry.vaultCredit)).toString();

          expectChanges(parse(tx));
          expect(vault.PreviousFields.MPTAmount).to.equal("7000000");
        });

        it(`returns the same changes on repeated parsing for ${entry.fixture}`, () => {
          const tx = loadTransaction();
          expectChanges(parse(tx));
          const normalized = structuredClone(tx.meta);

          expectChanges(parse(tx));
          expect(tx.meta).to.eql(normalized);
        });
      }
    });

    describe("LoanBrokerDelete", () => {
      const loadTransaction = () => structuredClone(require("../examples/responses/LoanBrokerDelete.json"));
      const broker = "rasj4yXL45PkUqPp7v883aiPWapCehFoSa";
      const issuance = "000414D44A93A124B4C1DD9765CE22BABEEFDE715AC10747";
      const recipientToken = (tx: any) =>
        tx.meta.AffectedNodes.find(
          (entry: any) =>
            entry.ModifiedNode?.LedgerEntryType === "MPToken" && entry.ModifiedNode.FinalFields.Account === tx.Account
        );
      const expectChanges = (tx: any) => {
        expect(Models.parseBalanceChanges(tx.meta, MAINNET_NATIVE_CURRENCY, tx)).to.eql({
          [broker]: [{ mpt_issuance_id: issuance, value: "-5000" }],
          [tx.Account]: [
            { currency: "XRP", value: "-0.000001" },
            { mpt_issuance_id: issuance, value: "5000" },
          ],
        });
      };

      it("credits returned cover when the previous zero balance is omitted", () => {
        const tx = loadTransaction();
        expectChanges(tx);
      });

      it("preserves a nonzero previous recipient balance", () => {
        const tx = loadTransaction();
        const token = recipientToken(tx).ModifiedNode;
        token.PreviousFields.MPTAmount = "2000";
        token.FinalFields.MPTAmount = "7000";

        expectChanges(tx);
        expect(token.PreviousFields.MPTAmount).to.equal("2000");
      });

      it("credits cover when the owner holding is created in the transaction", () => {
        const tx = loadTransaction();
        const entry = recipientToken(tx);
        const { FinalFields, LedgerIndex, LedgerEntryType } = entry.ModifiedNode;
        entry.CreatedNode = { LedgerIndex, LedgerEntryType, NewFields: FinalFields };
        delete entry.ModifiedNode;

        expectChanges(tx);
      });
    });

    it("parses for EscrowCreate", function () {
      const tx = require("../examples/responses/transaction/C44F2EB84196B9AD820313DBEBA6316A15C9A2D35787579ED172B87A30131DA7.json");
      const result: any = Models.parseBalanceChanges(tx.meta);

      expect(result).to.eql({ rf1BiGeXwwQoi8Z2ueFYTEXSwuJYfV2Jpn: [{ currency: "XRP", value: "-0.01001" }] });
    });

    it("parses for EscrowCreate with adjustBalancesForNativeEscrow", function () {
      const tx = require("../examples/responses/transaction/C44F2EB84196B9AD820313DBEBA6316A15C9A2D35787579ED172B87A30131DA7.json");
      const result: any = Models.parseBalanceChanges(tx.meta, MAINNET_NATIVE_CURRENCY, tx, {
        adjustBalancesForNativeEscrow: true,
      });

      expect(result).to.eql({ rf1BiGeXwwQoi8Z2ueFYTEXSwuJYfV2Jpn: [{ currency: "XRP", value: "-0.00001" }] });
    });

    it("parses for EscrowFinish IOU unlock", function () {
      const tx = require("../examples/responses/transaction/CB192FC862D00F6A49E819EF99053BE534A6EC703418306E415C6230F5786FDB.json");
      const result: any = Models.parseBalanceChanges(tx.meta);

      expect(result).to.eql({ rELeasERs3m4inA1UinRLTpXemqyStqzwh: [{ currency: "XRP", value: "-0.000012" }] });
    });

    it("parses for EscrowFinish transfer", function () {
      const tx = require("../examples/responses/EscrowFinish2.json");
      const result: any = Models.parseBalanceChanges(tx.meta, MAINNET_NATIVE_CURRENCY, tx, {
        adjustBalancesForNativeEscrow: false,
      });

      expect(result).to.eql({
        rWsWrfgbhim1Quy7JjvoCJBo1QdcJftKF: [{ currency: "XRP", value: "205" }],
        rprvkvUyxkZVtEtqa3gQ7g7qNEfDzD4tB9: [{ currency: "XRP", value: "-0.000012" }],
      });
    });

    it("parses for EscrowFinish transfer with adjustBalancesForNativeEscrow", function () {
      const tx = require("../examples/responses/EscrowFinish2.json");
      const result: any = Models.parseBalanceChanges(tx.meta, MAINNET_NATIVE_CURRENCY, tx, {
        adjustBalancesForNativeEscrow: true,
      });

      expect(result).to.eql({
        rWsWrfgbhim1Quy7JjvoCJBo1QdcJftKF: [{ currency: "XRP", value: "205" }],
        rprvkvUyxkZVtEtqa3gQ7g7qNEfDzD4tB9: [{ currency: "XRP", value: "-205.000012" }],
      });
    });

    it("parses for EscrowFinish unlock", function () {
      const tx = require("../examples/responses/EscrowFinish.json");
      const result: any = Models.parseBalanceChanges(tx.meta, MAINNET_NATIVE_CURRENCY, tx, {
        adjustBalancesForNativeEscrow: false,
      });

      expect(result).to.eql({
        rf1BiGeXwwQoi8Z2ueFYTEXSwuJYfV2Jpn: [{ currency: "XRP", value: "-0.005" }],
        rKDvgGUsNPZxsgmoemfrgXPS2Not4co2op: [{ currency: "XRP", value: "1000000000" }],
      });
    });

    it("parses for EscrowFinish unlock with adjustBalancesForNativeEscrow", function () {
      const tx = require("../examples/responses/EscrowFinish.json");
      const result: any = Models.parseBalanceChanges(tx.meta, MAINNET_NATIVE_CURRENCY, tx, {
        adjustBalancesForNativeEscrow: true,
      });

      expect(result).to.eql({ rf1BiGeXwwQoi8Z2ueFYTEXSwuJYfV2Jpn: [{ currency: "XRP", value: "-0.005" }] });
    });

    it("parses for EscrowCancel unlock", function () {
      const tx = require("../examples/responses/transaction/B24B9D7843F99AED7FB8A3929151D0CCF656459AE40178B77C9D44CED64E839B.json");
      const result: any = Models.parseBalanceChanges(tx.meta, MAINNET_NATIVE_CURRENCY, tx, {
        adjustBalancesForNativeEscrow: false,
      });

      expect(result).to.eql({ rf1BiGeXwwQoi8Z2ueFYTEXSwuJYfV2Jpn: [{ currency: "XRP", value: "0.009988" }] });
    });

    it("parses for EscrowCancel unlock with adjustBalancesForNativeEscrow", function () {
      const tx = require("../examples/responses/transaction/B24B9D7843F99AED7FB8A3929151D0CCF656459AE40178B77C9D44CED64E839B.json");
      const result: any = Models.parseBalanceChanges(tx.meta, MAINNET_NATIVE_CURRENCY, tx, {
        adjustBalancesForNativeEscrow: true,
      });

      expect(result).to.eql({ rf1BiGeXwwQoi8Z2ueFYTEXSwuJYfV2Jpn: [{ currency: "XRP", value: "-0.000012" }] });
    });

    it("parses for EscrowCancel unlock for MPT", function () {
      const tx = require("../examples/responses/EscrowCancelMPT.json");
      const result: any = Models.parseBalanceChanges(tx.meta, MAINNET_NATIVE_CURRENCY, tx, {});

      expect(result).to.eql({
        rsvocQWZ4bnshYrfY3b35E25g1p9rvSpx5: [{ currency: "XRP", value: "-0.0001" }],
      });
    });

    it("parses for PaymentChannelCreate", function () {
      const tx = require("../examples/responses/PaymentChannelCreate.json");
      const result: any = Models.parseBalanceChanges(tx.meta, MAINNET_NATIVE_CURRENCY, tx, {
        adjustBalancesForNativeEscrow: false,
      });

      expect(result).to.eql({ rf1BiGeXwwQoi8Z2ueFYTEXSwuJYfV2Jpn: [{ currency: "XRP", value: "-0.00101" }] });
    });

    it("parses for PaymentChannelCreate with adjustBalancesForPaymentChannel", function () {
      const tx = require("../examples/responses/PaymentChannelCreate.json");
      const result: any = Models.parseBalanceChanges(tx.meta, MAINNET_NATIVE_CURRENCY, tx, {
        adjustBalancesForPaymentChannel: true,
      });

      expect(result).to.eql({ rf1BiGeXwwQoi8Z2ueFYTEXSwuJYfV2Jpn: [{ currency: "XRP", value: "-0.00001" }] });
    });

    it("parses for IOU PaymentChannelCreate2", function () {
      const tx = require("../examples/responses/PaymentChannelCreate2.json");
      const result: any = Models.parseBalanceChanges(tx.meta, XAHAU_NATIVE_CURRENCY, tx, {
        adjustBalancesForNativeEscrow: false,
      });

      expect(result).to.eql({ rHNnZe1CttQ2bT2jGVBvamEXNzkU7nVbNz: [{ currency: "XAH", value: "-2" }] });
    });

    it("parses for IOU PaymentChannelCreate2 with adjustBalancesForPaymentChannel", function () {
      const tx = require("../examples/responses/PaymentChannelCreate2.json");
      const result: any = Models.parseBalanceChanges(tx.meta, XAHAU_NATIVE_CURRENCY, tx, {
        adjustBalancesForPaymentChannel: true,
      });

      expect(result).to.eql({ rHNnZe1CttQ2bT2jGVBvamEXNzkU7nVbNz: [{ currency: "XAH", value: "-2" }] });
    });

    it("parses for PaymentChannelFund", function () {
      const tx = require("../examples/responses/PaymentChannelFund.json");
      const result: any = Models.parseBalanceChanges(tx.meta, MAINNET_NATIVE_CURRENCY, tx, {
        adjustBalancesForNativeEscrow: false,
      });

      expect(result).to.eql({ rNixEReo8KruCW6pekB5dJS4JGwoU2WbxJ: [{ currency: "XRP", value: "-10.000012" }] });
    });

    it("parses for PaymentChannelFund with adjustBalancesForPaymentChannel", function () {
      const tx = require("../examples/responses/PaymentChannelFund.json");
      const result: any = Models.parseBalanceChanges(tx.meta, MAINNET_NATIVE_CURRENCY, tx, {
        adjustBalancesForPaymentChannel: true,
      });

      expect(result).to.eql({ rNixEReo8KruCW6pekB5dJS4JGwoU2WbxJ: [{ currency: "XRP", value: "-0.000012" }] });
    });

    it("parses for PaymentChannelFund2", function () {
      const tx = require("../examples/responses/PaymentChannelFund2.json");
      const result: any = Models.parseBalanceChanges(tx.meta, MAINNET_NATIVE_CURRENCY, tx, {
        adjustBalancesForNativeEscrow: false,
      });

      expect(result).to.eql({ rwUHGdSMbo6xuVSoq728HzULAkjMjbXGQJ: [{ currency: "XRP", value: "2.001224" }] });
    });

    it("parses for PaymentChannelFund2 with adjustBalancesForPaymentChannel", function () {
      const tx = require("../examples/responses/PaymentChannelFund2.json");
      const result: any = Models.parseBalanceChanges(tx.meta, MAINNET_NATIVE_CURRENCY, tx, {
        adjustBalancesForPaymentChannel: true,
      });

      expect(result).to.eql({ rwUHGdSMbo6xuVSoq728HzULAkjMjbXGQJ: [{ currency: "XRP", value: "-0.00001" }] });
    });

    it("parses for PaymentChannelClaim", function () {
      const tx = require("../examples/responses/PaymentChannelClaim.json");
      const result: any = Models.parseBalanceChanges(tx.meta, MAINNET_NATIVE_CURRENCY, tx, {
        adjustBalancesForNativeEscrow: false,
      });

      expect(result).to.eql({ rK6g2UYc4GpQH8DYdPG7wywyQbxkJpQTTN: [{ currency: "XRP", value: "0.009988" }] });
    });

    it("parses for PaymentChannelClaim with adjustBalancesForPaymentChannel", function () {
      const tx = require("../examples/responses/PaymentChannelClaim.json");
      const result: any = Models.parseBalanceChanges(tx.meta, MAINNET_NATIVE_CURRENCY, tx, {
        adjustBalancesForPaymentChannel: true,
      });

      expect(result).to.eql({
        rD1ioePTv7P1jgELM3tDkDU1LJqTEwuwo: [{ currency: "XRP", value: "-0.01" }],
        rK6g2UYc4GpQH8DYdPG7wywyQbxkJpQTTN: [{ currency: "XRP", value: "0.009988" }],
      });
    });

    it("parses for PaymentChannelClaim2", function () {
      const tx = require("../examples/responses/PaymentChannelClaim2.json");
      const result: any = Models.parseBalanceChanges(tx.meta, MAINNET_NATIVE_CURRENCY, tx, {
        adjustBalancesForNativeEscrow: false,
      });

      expect(result).to.eql({ rGuVmkbuFWGwcvCpNhKCzXBP7pwAWjvHZG: [{ currency: "XRP", value: "9.919988" }] });
    });

    it("parses for PaymentChannelClaim2 with adjustBalancesForPaymentChannel", function () {
      const tx = require("../examples/responses/PaymentChannelClaim2.json");
      const result: any = Models.parseBalanceChanges(tx.meta, MAINNET_NATIVE_CURRENCY, tx, {
        adjustBalancesForPaymentChannel: true,
      });

      expect(result).to.eql({ rGuVmkbuFWGwcvCpNhKCzXBP7pwAWjvHZG: [{ currency: "XRP", value: "-0.000012" }] });
    });

    it("parses for PaymentChannelClaim3", function () {
      const tx = require("../examples/responses/PaymentChannelClaim3.json");
      const result: any = Models.parseBalanceChanges(tx.meta, MAINNET_NATIVE_CURRENCY, tx, {
        adjustBalancesForNativeEscrow: false,
      });

      expect(result).to.eql({
        rs9PSG1NebVaqkZicNLAi9bbd1AieYoSJ8: [{ currency: "XRP", value: "-0.0001" }],
        rs6WARimLiHZy8qB8XBD5HANgc9SshFYnK: [{ currency: "XRP", value: "0.01" }],
      });
    });

    it("parses for PaymentChannelClaim3 with adjustBalancesForPaymentChannel", function () {
      const tx = require("../examples/responses/PaymentChannelClaim3.json");
      const result: any = Models.parseBalanceChanges(tx.meta, MAINNET_NATIVE_CURRENCY, tx, {
        adjustBalancesForPaymentChannel: true,
      });

      expect(result).to.eql({
        rs9PSG1NebVaqkZicNLAi9bbd1AieYoSJ8: [{ currency: "XRP", value: "-0.0101" }],
        rs6WARimLiHZy8qB8XBD5HANgc9SshFYnK: [{ currency: "XRP", value: "0.01" }],
      });
    });

    it("parses for PaymentChannelClaim5", function () {
      const tx = require("../examples/responses/PaymentChannelClaim5.json");
      const result: any = Models.parseBalanceChanges(tx.meta, MAINNET_NATIVE_CURRENCY, tx, {
        adjustBalancesForNativeEscrow: false,
      });

      expect(result).to.eql({
        rDyz9rX7eGJRdVDC8NGxMxqh9U14qduqzS: [{ currency: "XRP", value: "0.999292" }],
        rJiAX3Xk2Fq3KJrjsGajrB5LENZq7VCwAd: [{ currency: "XRP", value: "0.000698" }],
      });
    });

    it("parses for PaymentChannelClaim5 with adjustBalancesForPaymentChannel", function () {
      const tx = require("../examples/responses/PaymentChannelClaim5.json");
      const result: any = Models.parseBalanceChanges(tx.meta, MAINNET_NATIVE_CURRENCY, tx, {
        adjustBalancesForPaymentChannel: true,
      });

      expect(result).to.eql({
        rDyz9rX7eGJRdVDC8NGxMxqh9U14qduqzS: [{ currency: "XRP", value: "-0.000708" }],
        rJiAX3Xk2Fq3KJrjsGajrB5LENZq7VCwAd: [{ currency: "XRP", value: "0.000698" }],
      });
    });

    it("parses for PaymentChannelClaim6", function () {
      const tx = require("../examples/responses/PaymentChannelClaim6.json");
      const result: any = Models.parseBalanceChanges(tx.meta, MAINNET_NATIVE_CURRENCY, tx, {
        adjustBalancesForNativeEscrow: false,
      });

      expect(result).to.eql({
        rfXsKb5z4tRjw7J6fdAQopDcszf7pKu621: [{ currency: "XRP", value: "-0.000001" }],
        rDrySARgN1beWu52MjP9PRaHaHMVsik1Ak: [{ currency: "XRP", value: "0.01" }],
      });
    });

    it("parses for PaymentChannelClaim6 with adjustBalancesForPaymentChannel", function () {
      const tx = require("../examples/responses/PaymentChannelClaim6.json");
      const result: any = Models.parseBalanceChanges(tx.meta, MAINNET_NATIVE_CURRENCY, tx, {
        adjustBalancesForPaymentChannel: true,
      });

      expect(result).to.eql({
        rfXsKb5z4tRjw7J6fdAQopDcszf7pKu621: [{ currency: "XRP", value: "-0.000001" }],
      });
    });

    it("parses for IOU PaymentChannelClaim7 with adjustBalancesForPaymentChannel", function () {
      const tx = require("../examples/responses/PaymentChannelClaim7.json");
      const result: any = Models.parseBalanceChanges(tx.meta, XAHAU_NATIVE_CURRENCY, tx, {
        adjustBalancesForPaymentChannel: true,
      });

      expect(result).to.eql({
        rHNnZe1CttQ2bT2jGVBvamEXNzkU7nVbNz: [{ currency: "XAH", value: "-2" }],
      });
    });

    it("parses for IOU PaymentChannelClaim7", function () {
      const tx = require("../examples/responses/PaymentChannelClaim7.json");
      const result: any = Models.parseBalanceChanges(tx.meta, XAHAU_NATIVE_CURRENCY, tx, {
        adjustBalancesForNativeEscrow: false,
      });

      expect(result).to.eql({
        rHNnZe1CttQ2bT2jGVBvamEXNzkU7nVbNz: [{ currency: "XAH", value: "-2" }],
      });
    });

    it("parses for ConfidentialMPTConvert", function () {
      const tx = require("../examples/responses/ConfidentialMPTConvert.json");
      const result: any = Models.parseBalanceChanges(tx.meta, MAINNET_NATIVE_CURRENCY, tx, {
        adjustBalancesForConfidentialMPTConvert: false,
      });

      expect(result).to.eql({
        rsYvRFgr5PXTqk1knbLw7YVzn8nLF69xFw: [
          { currency: "XRP", value: "-0.00001" },
          {
            mpt_issuance_id: "003CEDEDAA9E0D8011FFAB47CEEE3C07C51A3B4DDC5DEC4A",
            value: "-10000",
          },
        ],
      });
    });

    it("parses for ConfidentialMPTConvert with adjustBalancesForConfidentialMPTConvert", function () {
      const tx = require("../examples/responses/ConfidentialMPTConvert.json");
      const result: any = Models.parseBalanceChanges(tx.meta, MAINNET_NATIVE_CURRENCY, tx, {
        adjustBalancesForConfidentialMPTConvert: true,
      });

      expect(result).to.eql({
        rsYvRFgr5PXTqk1knbLw7YVzn8nLF69xFw: [{ currency: "XRP", value: "-0.00001" }],
      });
    });

    it("parses for ConfidentialMPTConvertBack", function () {
      const tx = require("../examples/responses/ConfidentialMPTConvertBack.json");
      const result: any = Models.parseBalanceChanges(tx.meta, MAINNET_NATIVE_CURRENCY, tx, {
        adjustBalancesForConfidentialMPTConvert: false,
      });

      expect(result).to.eql({
        rfh3y9NMVxwhG7kftX8HjbJbxyQ4FnPJ5r: [
          {
            value: "3000",
            mpt_issuance_id: "003CF091F2FC8FABFCA34316D01599A94B082DA4EDEF0C2C",
          },
          { currency: "XRP", value: "-0.00001" },
        ],
      });
    });

    it("parses for ConfidentialMPTConvertBack with adjustBalancesForConfidentialMPTConvert", function () {
      const tx = require("../examples/responses/ConfidentialMPTConvertBack.json");
      const result: any = Models.parseBalanceChanges(tx.meta, MAINNET_NATIVE_CURRENCY, tx, {
        adjustBalancesForConfidentialMPTConvert: true,
      });

      expect(result).to.eql({
        rfh3y9NMVxwhG7kftX8HjbJbxyQ4FnPJ5r: [{ currency: "XRP", value: "-0.00001" }],
      });
    });

    it("parses for ConfidentialMPTClawback", function () {
      const tx = require("../examples/responses/ConfidentialMPTClawback.json");
      const result: any = Models.parseBalanceChanges(tx.meta, MAINNET_NATIVE_CURRENCY, tx, {});

      expect(result).to.eql({
        rGnSQythhg8vxLgy2vNBdMh5ho5fHtoBAJ: [
          {
            mpt_issuance_id: "003CEE06A560C3C2DC5A94244E540B5EC963AFD83980FD76",
            value: "10025",
          },
          { currency: "XRP", value: "-0.00001" },
        ],
        r9bFDKTqSJT4xLtLGUmyq4QjxGRWRMRJkk: [
          {
            mpt_issuance_id: "003CEE06A560C3C2DC5A94244E540B5EC963AFD83980FD76",
            value: "-10025",
          },
        ],
      });
    });

    it("parses for SponsorshipSet for deletion", function () {
      const tx = require("../examples/responses/SponsorshipSet.json");
      const result: any = Models.parseBalanceChanges(tx.meta, MAINNET_NATIVE_CURRENCY, tx, {
        adjustBalancesForSponsorship: false,
      });

      expect(result).to.eql({
        rKXz8xbMinFtEtQH6ryj2pc2BwoK9w3q8z: [{ currency: "XRP", value: "99.999999" }],
      });
    });

    it("parses for SponsorshipSet for deletion with adjustBalancesForSponsorship", function () {
      const tx = require("../examples/responses/SponsorshipSet.json");
      const result: any = Models.parseBalanceChanges(tx.meta, MAINNET_NATIVE_CURRENCY, tx, {
        adjustBalancesForSponsorship: true,
      });

      expect(result).to.eql({
        rKXz8xbMinFtEtQH6ryj2pc2BwoK9w3q8z: [{ currency: "XRP", value: "-0.000001" }],
      });
    });

    it("parses for SponsorshipSet for modify", function () {
      const tx = require("../examples/responses/SponsorshipSet2.json");
      const result: any = Models.parseBalanceChanges(tx.meta, MAINNET_NATIVE_CURRENCY, tx, {
        adjustBalancesForSponsorship: false,
      });

      expect(result).to.eql({
        rw9XEydogRsWzt2wr7nJcvoNrYi3ygDg7G: [{ currency: "XRP", value: "-100" }],
      });
    });

    it("parses for SponsorshipSet for modify with adjustBalancesForSponsorship", function () {
      const tx = require("../examples/responses/SponsorshipSet2.json");
      const result: any = Models.parseBalanceChanges(tx.meta, MAINNET_NATIVE_CURRENCY, tx, {
        adjustBalancesForSponsorship: true,
      });

      expect(result).to.eql({
        r3m1RnMuFhb1EbnD69TDWzmyG21PafvCwz: [{ currency: "XRP", value: "-0.000001" }],
      });
    });

    it("parses for PaymentSponsorship with sponsorship", function () {
      const tx = require("../examples/responses/PaymentSponsorship.json");
      const result: any = Models.parseBalanceChanges(tx.meta, MAINNET_NATIVE_CURRENCY, tx, {
        adjustBalancesForSponsorship: false,
      });

      expect(result).to.eql({
        rBasWxS3cB1CvvzayhZrszQsT3uwmJbAcm: [{ currency: "XRP", value: "-0.01" }],
        rnUj36g6k5Xgz4d3moG9jzuHjXkUff5viv: [{ currency: "XRP", value: "0.01" }],
      });
    });

    it("parses for PaymentSponsorship with sponsorship and adjustBalancesForSponsorship", function () {
      const tx = require("../examples/responses/PaymentSponsorship.json");
      const result: any = Models.parseBalanceChanges(tx.meta, MAINNET_NATIVE_CURRENCY, tx, {
        adjustBalancesForSponsorship: true,
      });

      expect(result).to.eql({
        rBasWxS3cB1CvvzayhZrszQsT3uwmJbAcm: [{ currency: "XRP", value: "-0.01" }],
        rnUj36g6k5Xgz4d3moG9jzuHjXkUff5viv: [{ currency: "XRP", value: "0.01" }],
        rBzn2HHjZtFpV27HAmhenX7dNbqm8Yw6or: [{ currency: "XRP", value: "-0.000001" }],
      });
    });
  });

  describe("parseFinalBalances", () => {
    it("parses for NFTokenAcceptOfferSell", function () {
      const tx = require("../examples/responses/NFTokenAcceptOfferSell.json");
      const result: any = Models.parseFinalBalances(tx.meta);

      expect(result).to.eql({
        rM3UEiJzg7nMorRhdED5savWDt1Gqb6TLw: [{ currency: "XRP", value: "999.999904" }],
        r4feBcQoNLdTkpuWSLd3HWSzNRnvgqgPr3: [{ currency: "XRP", value: "999.999832" }],
      });
    });

    it("parses for Escrow IOU unlock", function () {
      const tx = require("../examples/responses/transaction/CB192FC862D00F6A49E819EF99053BE534A6EC703418306E415C6230F5786FDB.json");
      const result: any = Models.parseFinalBalances(tx.meta);

      expect(result).to.eql({
        r9N4v3cWxfh4x6yUNjxNy3DbWUgbzMBLdk: [
          {
            issuer: "rM3YFJAHYBufChMHsBLZzwzg7a2oBCP7vV",
            currency: "546F6B656E466F72457363726F77000000000000",
            value: "100",
            counterparty: "rM3YFJAHYBufChMHsBLZzwzg7a2oBCP7vV",
          },
          { currency: "XRP", value: "4736.99982" },
        ],
        rM3YFJAHYBufChMHsBLZzwzg7a2oBCP7vV: [
          {
            issuer: "rM3YFJAHYBufChMHsBLZzwzg7a2oBCP7vV",
            currency: "546F6B656E466F72457363726F77000000000000",
            value: "-100",
            counterparty: "r9N4v3cWxfh4x6yUNjxNy3DbWUgbzMBLdk",
          },
        ],
        rELeasERs3m4inA1UinRLTpXemqyStqzwh: [{ currency: "XRP", value: "49.999976" }],
      });
    });

    it("parses for Clawback", function () {
      const tx = require("../examples/responses/Clawback.json");
      const result: any = Models.parseFinalBalances(tx.meta);

      expect(result).to.eql({
        rYNKrtQaf3vUVWVK5sw9rJdPGDLbxZu89: [
          { currency: "XRP", value: "19.754728" },
          {
            issuer: "rYNKrtQaf3vUVWVK5sw9rJdPGDLbxZu89",
            currency: "594F494E4B000000000000000000000000000000",
            value: "-413.3967",
            counterparty: "rGnBUCwMJSX57QDecdyT5drdG3gvsmVqxD",
          },
        ],
        rGnBUCwMJSX57QDecdyT5drdG3gvsmVqxD: [
          {
            issuer: "rYNKrtQaf3vUVWVK5sw9rJdPGDLbxZu89",
            currency: "594F494E4B000000000000000000000000000000",
            value: "413.3967",
            counterparty: "rYNKrtQaf3vUVWVK5sw9rJdPGDLbxZu89",
          },
        ],
      });
    });

    it("parses for MPToken transfer", function () {
      const tx = require("../examples/responses/Payment_MPToken2.json");
      const result: any = Models.parseFinalBalances(tx.meta);
      expect(result).to.eql({
        rLWSJKbwYSzG32JuGissYd66MFTvfMk4Bt: [
          { currency: "XRP", value: "99.99976" },
          {
            value: "900",
            mpt_issuance_id: "006419063CEBEB49FC20032206CE0F203138BFC59F1AC578",
          },
        ],
        raZ3wTTKiMHn3BiStvz4ET9rbCHfU1DMak: [
          {
            value: "49999100",
            mpt_issuance_id: "006419063CEBEB49FC20032206CE0F203138BFC59F1AC578",
          },
        ],
      });
    });

    it("parses for MPToken create", function () {
      const tx = require("../examples/responses/MPTokenIssuanceCreate.json");
      const result: any = Models.parseFinalBalances(tx.meta);
      expect(result).to.eql({
        raZ3wTTKiMHn3BiStvz4ET9rbCHfU1DMak: [
          { currency: "XRP", value: "99.99988" },
          {
            mpt_issuance_id: "006419063CEBEB49FC20032206CE0F203138BFC59F1AC578",
            value: "50000000",
          },
        ],
      });
    });

    it("parses for MPToken destroy", function () {
      const tx = require("../examples/responses/MPTokenIssuanceDestroy.json");
      const result: any = Models.parseFinalBalances(tx.meta);
      expect(result).to.eql({
        raZ3wTTKiMHn3BiStvz4ET9rbCHfU1DMak: [
          { currency: "XRP", value: "99.99928" },
          {
            mpt_issuance_id: "006419063CEBEB49FC20032206CE0F203138BFC59F1AC578",
            value: "0",
          },
        ],
      });
    });

    it("parses for MPTokenAuthorize", function () {
      const tx = require("../examples/responses/MPTokenAuthorize.json");
      const result: any = Models.parseFinalBalances(tx.meta);
      expect(result).to.eql({
        raZ3wTTKiMHn3BiStvz4ET9rbCHfU1DMak: [{ currency: "XRP", value: "99.99976" }],
      });
    });
  });
});
