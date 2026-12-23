import { FormattedBaseSpecification } from "./specification";
import { IssuedCurrencyAmount, FormattedIssuedCurrencyAmount, IssuedMPTAmount } from "./amounts";

export type FormattedAccountDeleteSpecification = {
  source?: FormattedSourceAddress;
  destination?: FormattedDestinationAddress;
} & FormattedBaseSpecification;

export type FormattedSourceAddress = {
  address: string;
  maxAmount?: IssuedCurrencyAmount | FormattedIssuedCurrencyAmount | IssuedMPTAmount;
  tag?: number;
};

export type FormattedDestinationAddress = {
  address: string;
  tag?: number;
};

export type FormattedSignerRegularKey = {
  address: string;
};

export type FormattedAccountInfoData = {
  sequence: number;
  xrpBalance: string;
  ownerCount: number;
  previousInitiatedTransactionID?: string;
  previousAffectingTransactionID: string;
  previousAffectingTransactionLedgerVersion: number;
};
