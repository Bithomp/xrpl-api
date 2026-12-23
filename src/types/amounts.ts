export interface IssuedCurrency {
  currency: string;
  issuer?: string;
}
// @deprecated, use IssuedCurrency
export interface FormattedIssuedCurrency {
  currency: string;
  counterparty?: string;
}

export interface IssuedCurrencyAmount extends IssuedCurrency {
  value: string;
}

// @deprecated, use IssuedCurrencyAmount
export interface FormattedIssuedCurrencyAmount extends FormattedIssuedCurrency {
  value: string;
}

export interface IssuedMPTAmount {
  mpt_issuance_id?: string;
  value: string;
}

// @deprecated, use IssuedMPTAmount

export type FormattedIssuedMPTAmount = IssuedMPTAmount; // @deprecated, use IssuedMPTAmount

export type Amount = IssuedCurrencyAmount | IssuedMPTAmount | string; // string as drops amount

export type FormattedAmount = IssuedCurrency | FormattedIssuedCurrencyAmount | IssuedMPTAmount | string; // string as native currency (XRP, XAH) amount
