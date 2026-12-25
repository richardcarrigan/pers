import { useMutation } from "@apollo/client/react";
import { useAuth0 } from '@auth0/auth0-react';
import Modal from './Modal';

import { GET_ACCOUNT, GET_ACCOUNTS } from '../graphQL/queries';
import { ADD_ACCOUNT, UPDATE_ACCOUNT } from '../graphQL/mutations';
import type {
  AddAccountMutation,
  AddAccountMutationVariables,
  UpdateAccountMutation,
  UpdateAccountMutationVariables,
  GetAccountsQuery,
  GetAccountQuery,
} from '../generated/graphql';
import type {
  Account,
  AccountFormData,
  AccountFormSetter,
  Transaction,
} from '../types';
import type { ChangeEvent } from 'react';

interface NewAccountFormProps {
  account?: Account;
  formData: AccountFormData;
  setFormData: AccountFormSetter;
}

const NewAccountForm = ({
  account,
  formData,
  setFormData
}: NewAccountFormProps) => {
  const { _id, name, balance } = formData;
  
  const { user } = useAuth0();
  
  const userId = user?.sub;
  if (!userId) {
    throw new Error('Authenticated user ID is unavailable');
  }
  const authenticatedUserId: string = userId;
  
  const [addAccount] = useMutation<
    AddAccountMutation,
    AddAccountMutationVariables
  >(
    ADD_ACCOUNT,
    {
      update(cache, result) {
        const addAccount = result.data?.addAccount;
        const existing = cache.readQuery<GetAccountsQuery>({
          query: GET_ACCOUNTS,
          variables: { userId },
        });
        if (!addAccount) {
          return;
        }
        const data = {
          accounts: [
            ...(existing?.accounts ?? []).filter(
              (item): item is NonNullable<typeof item> => item !== null,
            ),
            addAccount,
          ],
        };
        cache.writeQuery({ query: GET_ACCOUNTS, variables: { userId }, data });
      }
    }
    );
    
  const [updateAccount] =
    useMutation<UpdateAccountMutation, UpdateAccountMutationVariables>(
      UPDATE_ACCOUNT,
      {
      update(cache, result) {
        const updateAccount = result.data?.updateAccount;
        const existing = cache.readQuery<GetAccountQuery>({
            query: GET_ACCOUNT,
            variables: { id: _id, userId }
          });
        const data = { ...existing };
        if (!updateAccount) {
          return;
        }
        data.account = { ...updateAccount };
        cache.writeQuery({
          query: GET_ACCOUNT,
          variables: { id: _id, userId },
          data,
        });
      }
    });
    
  function handleFormChange(
    e: ChangeEvent<HTMLInputElement>,
  ) {
    if (e.target.id === 'balance' && !isNaN(parseFloat(e.target.value))) {
      setFormData({ ...formData, [e.target.id]: parseFloat(e.target.value) });
    } else {
      setFormData({ ...formData, [e.target.id]: e.target.value });
    }
  };

  function handleSubmit() {
    if (typeof balance !== 'number') {
      throw new Error('Account balance is required');
    }
    if (_id) {
      if (!account) {
        throw new Error('Account data is unavailable');
      }
      let { transactions } = account;

      const updateTransactions = transactions.map(transaction => {
        const { __typename, ...reducedTransaction } = transaction;
        return {
          __typename: 'Transaction' as const,
          ...reducedTransaction,
        };
      });

      updateAccount({
        variables: {
          accountId: _id,
          name,
          balance,
          transactions: updateTransactions
        },
        optimisticResponse: {
          __typename: 'Mutation',
          updateAccount: {
            _id,
            __typename: 'Account',
            name,
            balance,
            transactions: updateTransactions
          }
        }
      });
    } else {
      addAccount({
        variables: { name, balance, userId: authenticatedUserId },
        optimisticResponse: {
          __typename: 'Mutation',
          addAccount: {
            _id: 'temp-id',
            __typename: 'Account',
            name,
            balance,
            transactions: []
          }
        }
      });
    }
    setFormData({
      name: '',
      balance: ''
    });
  }

  function handleCancel() {
    setFormData({
      name: '',
      balance: ''
    });
  }

  return (
    <Modal
      id='accountModal'
      heading={`${_id ? 'Update' : 'Add a new'} account`}
      submitHandler={handleSubmit}
      cancelHandler={handleCancel}
    >
      <label htmlFor='name'>Account Name</label>
      <input
        id='name'
        type='text'
        value={name}
        onChange={handleFormChange}
        required
        placeholder='Account name'
      />
      <label htmlFor='balance'>Current Balance</label>
      <div className='amountInputWithIcon'>
        <span aria-hidden="true">$</span>
        <input
          id='balance'
          type='number'
          min='0'
          step='0.01'
          required
          placeholder='Account balance'
          value={balance}
          onChange={handleFormChange}
        />
      </div>
    </Modal>
  );
};
export default NewAccountForm;
