import type { Dispatch, SetStateAction } from 'react';

export type TransactionType = 'income' | 'expense';
export type TransactionSortOrder =
  | 'OLDEST_TO_NEWEST'
  | 'NEWEST_TO_OLDEST';

export interface Transaction {
  __typename?: 'Transaction';
  description: string;
  amount: number;
  type: TransactionType;
  startDate: string;
}

export interface Account {
  __typename?: 'Account';
  _id: string;
  name: string;
  balance: number;
  transactions: Transaction[];
  userId?: string;
}

export interface AccountFormData {
  _id?: string;
  name: string;
  balance: number | '';
}

export interface TransactionFormData {
  index: number | null;
  description: string;
  amount: number | '';
  type: TransactionType;
  startDate: string;
}

export type AccountFormSetter = Dispatch<
  SetStateAction<AccountFormData>
>;

export type TransactionFormSetter = Dispatch<
  SetStateAction<TransactionFormData>
>;
