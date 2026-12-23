import { IssuedCurrencyAmount } from "./amounts";

export type Adjustment = {
  address: string;
  amount: IssuedCurrencyAmount;
  tag?: number;
};

export type MaxAdjustment = {
  address: string;
  maxAmount: IssuedCurrencyAmount;
  tag?: number;
};

export type MinAdjustment = {
  address: string;
  minAmount: IssuedCurrencyAmount;
  tag?: number;
};
