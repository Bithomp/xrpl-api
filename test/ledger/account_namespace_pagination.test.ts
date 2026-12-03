import assert from "node:assert/strict";
import { mock } from "node:test";
import * as Client from "../../src/client";
import type { Connection } from "../../src/connection";

describe("Client.getAccountNamespace pagination", () => {
  it("passes the cursor through to the same ledger and preserves the response cursor", async () => {
    const account = "rHb9CJAWyB4rj91VRWn96DkukG4bwdtyTh";
    const namespace = "0".repeat(64);
    const ledgerIndex = 27496577;
    const marker = `${"1".repeat(64)},${"2".repeat(64)}`;
    const result = {
      account,
      ledger_index: ledgerIndex,
      ledger_hash: "A".repeat(64),
      namespace_id: namespace,
      namespace_entries: [],
      validated: true,
    };
    const requests: unknown[] = [];
    const connection = {
      async request(request: unknown) {
        requests.push(request);
        return { result: requests.length === 1 ? { ...result, marker } : result };
      },
    } as unknown as Connection;
    const selectConnection = mock.method(Client, "findConnectionByLedger", () => connection);

    try {
      assert.deepEqual(await Client.getAccountNamespace(account, namespace), { ...result, marker });
      assert.deepEqual(await Client.getAccountNamespace(account, namespace, { ledgerIndex, marker }), result);
      assert.deepEqual(selectConnection.mock.calls.map(({ arguments: args }) => args), [[undefined], [ledgerIndex]]);
      const requestBase = { command: "account_namespace", account, namespace_id: namespace };
      assert.deepEqual(requests, [
        { ...requestBase, ledger_index: "validated", marker: undefined },
        { ...requestBase, ledger_index: ledgerIndex, marker },
      ]);
    } finally {
      selectConnection.mock.restore();
    }
  });
});
