import { useQuery } from '@apollo/client/react';
import { useAuth0 } from '@auth0/auth0-react';
import AddIcon from '@mui/icons-material/Add';
import {
  Fab,
  Paper,
  Skeleton,
  Stack,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
} from '@mui/material';
import { useState } from 'react';
import { useParams } from 'react-router-dom';

import AccountHeading from '../components/AccountHeading';
import DeleteAccountForm from '../components/DeleteAccountForm';
import DeleteTransactionForm from '../components/DeleteTransactionForm';
import NewAccountForm from '../components/NewAccountForm';
import NewTransactionForm from '../components/NewTransactionForm';
import TransactionList from '../components/TransactionList';
import { GET_ACCOUNT } from '../graphQL/queries';
import type {
  GetAccountQuery,
  GetAccountQueryVariables,
} from '../generated/graphql';
import type {
  AccountFormData,
  AccountFormSetter,
  TransactionFormData,
  Account,
} from '../types';

interface AccountProps {
  accountFormData: AccountFormData;
  setAccountFormData: AccountFormSetter;
}

export default function Account({
  accountFormData,
  setAccountFormData,
}: AccountProps) {
  const { id } = useParams();
  if (!id) {
    throw new Error('Account ID route parameter is unavailable');
  }
  const [transactionFormData, setTransactionFormData] =
    useState<TransactionFormData>({
    index: null,
    amount: '',
    description: '',
    startDate: '',
    type: 'expense',
  });

  const { user } = useAuth0();
  const userId = user?.sub;
  if (!userId) {
    throw new Error('Authenticated user ID is unavailable');
  }

  const { loading, error, data } =
    useQuery<GetAccountQuery, GetAccountQueryVariables>(
      GET_ACCOUNT,
      { variables: { id, userId } },
    );

  if (loading) {
    return (
      <div
        role="region"
        aria-label="Account details"
        aria-busy="true"
      >
        <Stack
          direction={{ md: 'row' }}
          sx={{ justifyContent: 'space-between', flexWrap: 'wrap' }}
        >
          <Skeleton variant="text" width={240} height={56} />
          <Skeleton variant="text" width={140} height={56} />
        </Stack>
        <TableContainer
          component={Paper}
          sx={{ marginBlock: '15px', maxHeight: '70vh' }}
        >
          <Table stickyHeader>
            <TableHead>
              <TableRow>
                <TableCell>Description</TableCell>
                <TableCell align="right">Amount</TableCell>
                <TableCell />
              </TableRow>
            </TableHead>
            <TableBody>
              <TableRow>
                <TableCell colSpan={3}>
                  <Skeleton variant="text" width={150} />
                </TableCell>
              </TableRow>
              {Array.from({ length: 3 }, (_, index) => (
                <TableRow key={index}>
                  <TableCell width="65%">
                    <Skeleton variant="text" width="65%" />
                  </TableCell>
                  <TableCell width="30%">
                    <Skeleton variant="text" width="70%" />
                  </TableCell>
                  <TableCell width="5%">
                    <Skeleton variant="circular" width={32} height={32} />
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </TableContainer>
      </div>
    );
  }
  if (error) return <p>Error 😢</p>;

  const account = data?.account;
  if (!account) {
    return <p>Account not found</p>;
  }
  const { name, balance } = account;
  const accountView: Account = {
    _id: account._id,
    name,
    balance,
    transactions: account.transactions
      .filter((transaction): transaction is NonNullable<typeof transaction> => transaction !== null)
      .map((transaction) => ({
        __typename: 'Transaction',
        description: transaction.description,
        amount: transaction.amount,
        startDate: transaction.startDate,
        type: transaction.type,
      })),
  };

  return (
    <>
      <AccountHeading
        _id={id}
        balance={balance}
        name={name}
        setAccountFormData={setAccountFormData}
      />
      <TransactionList
        account={accountView}
        setTransactionFormData={setTransactionFormData}
        userId={userId}
      />
      <Fab
        color="secondary"
        aria-label="add"
        sx={{ position: 'fixed', bottom: '15px', right: '15px' }}
        onClick={() => transactionModal.showModal()}
      >
        <AddIcon />
      </Fab>
      <NewAccountForm
        account={accountView}
        formData={accountFormData}
        setFormData={setAccountFormData}
      />
      <NewTransactionForm
        account={accountView}
        formData={transactionFormData}
        setFormData={setTransactionFormData}
      />
      <DeleteAccountForm _id={id} />
      <DeleteTransactionForm
        account={accountView}
        formData={transactionFormData}
        setFormData={setTransactionFormData}
      />
    </>
  );
}
