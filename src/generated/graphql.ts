/** Internal type. DO NOT USE DIRECTLY. */
type Exact<T extends { [key: string]: unknown }> = { [K in keyof T]: T[K] };
/** Internal type. DO NOT USE DIRECTLY. */
export type Incremental<T> = T | { [P in keyof T]?: P extends ' $fragmentName' | '__typename' ? T[P] : never };
export type TransactionInput = {
  amount: number;
  description: string;
  startDate: string;
  type: TransactionTypes;
};

export type TransactionSortOrder =
  | 'NEWEST_TO_OLDEST'
  | 'OLDEST_TO_NEWEST';

export type TransactionTypes =
  | 'expense'
  | 'income';

export type AddAccountMutationVariables = Exact<{
  name: string;
  balance: number;
  userId: string;
}>;


export type AddAccountMutation = { __typename: 'Mutation', addAccount: { __typename: 'Account', _id: string, balance: number, name: string, transactions: Array<{ __typename: 'Transaction', amount: number, description: string, startDate: string, type: TransactionTypes } | null> } | null };

export type UpdateAccountMutationVariables = Exact<{
  accountId: string | number;
  name: string;
  balance: number;
  transactions: Array<TransactionInput | null | undefined> | TransactionInput;
}>;


export type UpdateAccountMutation = { __typename: 'Mutation', updateAccount: { __typename: 'Account', _id: string, balance: number, name: string, transactions: Array<{ __typename: 'Transaction', amount: number, description: string, startDate: string, type: TransactionTypes } | null> } | null };

export type UpdateUserSettingsMutationVariables = Exact<{
  userId: string;
  transactionSortOrder: TransactionSortOrder;
}>;


export type UpdateUserSettingsMutation = { __typename: 'Mutation', updateUserSettings: { __typename: 'UserSettings', userId: string, transactionSortOrder: TransactionSortOrder } };

export type DeleteAccountMutationVariables = Exact<{
  accountId: string | number;
}>;


export type DeleteAccountMutation = { __typename: 'Mutation', deleteAccount: { __typename: 'DeleteAccountPayload', _id: string } | null };

export type GetAccountsQueryVariables = Exact<{
  userId: string;
}>;


export type GetAccountsQuery = { __typename: 'Query', accounts: Array<{ __typename: 'Account', _id: string, balance: number, name: string } | null> | null };

export type GetAccountQueryVariables = Exact<{
  id: string | number;
  userId: string;
}>;


export type GetAccountQuery = { __typename: 'Query', account: { __typename: 'Account', _id: string, balance: number, name: string, transactions: Array<{ __typename: 'Transaction', startDate: string, description: string, amount: number, type: TransactionTypes } | null> } | null };

export type GetUserSettingsQueryVariables = Exact<{
  userId: string;
}>;


export type GetUserSettingsQuery = { __typename: 'Query', userSettings: { __typename: 'UserSettings', userId: string, transactionSortOrder: TransactionSortOrder } };
