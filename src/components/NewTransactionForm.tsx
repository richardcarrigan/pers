import { FaDollarSign } from 'react-icons/fa';
import { useMutation } from "@apollo/client/react";
import DatePicker from 'react-datepicker';

import 'react-datepicker/dist/react-datepicker.css';

import Modal from './Modal';
import { UPDATE_ACCOUNT } from '../graphQL/mutations';
import type {
  UpdateAccountMutation,
  UpdateAccountMutationVariables,
} from '../generated/graphql';
import type {
  Account,
  Transaction,
  TransactionFormData,
  TransactionFormSetter,
} from '../types';
import type { ChangeEvent, FormEvent } from 'react';

interface NewTransactionFormProps {
  account: Account;
  formData: TransactionFormData;
  setFormData: TransactionFormSetter;
}

const NewTransactionForm = ({
  account,
  formData,
  setFormData
}: NewTransactionFormProps) => {
  const {
    index,
    description,
    amount,
    type,
    startDate
  } = formData;

  const [updateAccount, { loading, error }] =
    useMutation<UpdateAccountMutation, UpdateAccountMutationVariables>(
      UPDATE_ACCOUNT,
    );

  function handleFormChange(
    e:
      | ChangeEvent<HTMLInputElement | HTMLSelectElement>
      | { target: { id: string; value: string } },
  ) {
    if (e.target.id === 'amount' && !isNaN(parseFloat(e.target.value))) {
      setFormData({ ...formData, amount: parseFloat(e.target.value) });
    } else if (e.target.id === 'startDate') {
      setFormData({ ...formData, startDate: Date.parse(e.target.value).toString() });
    } else {
      setFormData({ ...formData, [e.target.id]: e.target.value });
    }
  };

  function handleSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (typeof amount !== 'number') {
      throw new Error('Transaction amount is required');
    }

    const { index, ...reducedFormDataWithAmount } = formData;
    const reducedFormData = {
      ...reducedFormDataWithAmount,
      amount,
    };
    const { _id: accountId, name, balance } = account;
    let transactions = [...account.transactions];
    
    if (index === null) {
      // Add new transaction to end of array
      transactions.push(reducedFormData);
    } else {
      // Update existing transaction within array
      const existingTransaction = transactions[index];
      if (!existingTransaction) {
        throw new Error('Transaction is unavailable');
      }
      const originalStartDate = existingTransaction.startDate;
      transactions[index] = reducedFormData;

      if (originalStartDate !== reducedFormData.startDate) {
        const [updatedTransaction] = transactions.splice(index, 1);
        if (!updatedTransaction) {
          throw new Error('Transaction is unavailable');
        }
        const updatedDate = Number(updatedTransaction.startDate);
        const insertionIndex = transactions.findIndex(
          ({ startDate }) => Number(startDate) > updatedDate,
        );

        transactions.splice(
          insertionIndex === -1 ? transactions.length : insertionIndex,
          0,
          updatedTransaction,
        );
      }
    }

    transactions = transactions.map(transaction => {
      const { __typename, ...reducedTransaction } = transaction;
      return {
        __typename: 'Transaction' as const,
        ...reducedTransaction,
      };
    });

    const optimisticTransactions = transactions.map((transaction) => ({
      __typename: 'Transaction' as const,
      description: transaction.description,
      amount: transaction.amount,
      type: transaction.type,
      startDate: transaction.startDate,
    }));
    const updatedAccount = {
      accountId,
      name,
      balance,
      transactions: optimisticTransactions,
    };

    const optimisticResponse: UpdateAccountMutation = {
      __typename: 'Mutation',
      updateAccount: {
        _id: accountId,
        __typename: 'Account',
        balance,
        name,
        transactions: optimisticTransactions
      }
    }

    updateAccount({ variables: updatedAccount, optimisticResponse });

    setFormData({
      index: null,
      description: '',
      amount: '',
      type: 'expense',
      startDate: ''
    });
  }

  function handleCancel() {
    setFormData({
      index: null,
      description: '',
      amount: '',
      type: 'expense',
      startDate: ''
    });
  }

  if (loading || error) {
    return;
  }

  return (
    <Modal
      id='transactionModal'
      heading={`${index === null ? 'Add a new' : 'Update'} transaction`}
      submitHandler={handleSubmit}
      cancelHandler={handleCancel}
    >
      <label htmlFor='description'>Description</label>
      <input
        id='description'
        type='text'
        value={description}
        onChange={handleFormChange}
        required
        placeholder='Description'
      />
      <label htmlFor='amount'>Amount</label>
      <div className='amountInputWithIcon'>
        <FaDollarSign />
        <input
          type='number'
          min='0'
          step='0.01'
          id='amount'
          required
          value={amount}
          onChange={handleFormChange}
          placeholder='Transaction amount'
        />
      </div>
      <label htmlFor='type'>Transaction Type</label>
      <select
        id='type'
        required
        value={type}
        onChange={handleFormChange}
      >
        <option value='income'>income</option>
        <option value='expense'>expense</option>
      </select>
      <label htmlFor='startDate'>Date</label>
      <DatePicker
        id='startDate'
        selected={startDate ? new Date(Number(startDate)) : null}
        onChange={date => {
          handleFormChange({
            target: {
              id: 'startDate',
              value: date ? date.toISOString() : '',
            },
          })
        }}
        placeholderText='Transaction date'
      />
    </Modal>
  );
};
export default NewTransactionForm;
