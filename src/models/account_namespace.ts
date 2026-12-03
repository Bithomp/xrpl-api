// NOTE: Hooks is not part of mainnet, this code can be changed in the future without notice

export interface HookNamespaceEntry {
  Flags: number;
  LedgerEntryType: string;
  HookStateData: string;
  HookStateKey: string;
  OwnerNode: string;
  index: string;
}

export interface HookNamespaceResponse {
  /**
   * Account that owns the Hook State entries.
   */
  account: string;
  /**
   * Hook State entries for this page.
   */
  namespace_entries: HookNamespaceEntry[];
  /**
   * The ledger index of the current open ledger, which was used when
   * retrieving this information.
   */
  ledger_current_index?: number;
  /**
   * The ledger index of the ledger version that was used when retrieving
   * this data.
   */
  ledger_index?: number;
  ledger_hash?: string;

  /** Cursor for the next page, when more entries are available. */
  marker?: string;

  namespace_id?: string;

  validated?: boolean;
}
