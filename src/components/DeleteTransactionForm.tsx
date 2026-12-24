import { useMutation } from "@apollo/client/react";

import { UPDATE_ACCOUNT } from '../graphQL/mutations';

import Modal from './Modal';
import type { Account, TransactionFormData, TransactionFormSetter } from '../types';
import type {
  UpdateAccountMutation,
  UpdateAccountMutationVariables,
} from '../generated/graphql';

interface DeleteTransactionFormProps {
  account: Account;
  formData: TransactionFormData;
  setFormData: TransactionFormSetter;
}

const DeleteTransactionForm = ({
  account,
  formData,
  setFormData,
}: DeleteTransactionFormProps) => {
  const { index } = formData;

  const [updateAccount] =
    useMutation<UpdateAccountMutation, UpdateAccountMutationVariables>(
      UPDATE_ACCOUNT,
    );

  return (
    <Modal id='deleteTransactionModal' heading='Delete Transaction?'
      submitHandler={() => {
        if (index === null) {
          throw new Error('Transaction index is unavailable');
        }
        const { _id: accountId, name, balance, transactions } = account;

        let updatedTransactions = [...transactions.map(transaction => {
          const { __typename, ...reducedTransaction } = transaction;
          return {
            __typename: 'Transaction' as const,
            ...reducedTransaction,
          };
        })];

        updatedTransactions.splice(index, 1);

        const updatedAccount = {
          accountId,
          name,
          balance,
          transactions: updatedTransactions
        };

        updateAccount({
          variables: updatedAccount,
          optimisticResponse: {
            __typename: 'Mutation',
            updateAccount: {
              __typename: 'Account',
              _id: accountId,
              name,
              balance,
              transactions: updatedTransactions,
            }
          }
        });
        setFormData({
          index: null,
          description: '',
          amount: '',
          type: 'expense',
          startDate: '',
        })
      }}
      cancelHandler={() => {
        setFormData({
          index: null,
          description: '',
          amount: '',
          type: 'expense',
          startDate: '',
        });
      }} >
      <p>Are you sure you want to delete this transaction? This action cannot be undone.</p>
    </Modal>
  )
}

export default DeleteTransactionForm