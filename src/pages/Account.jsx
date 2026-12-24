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

export default function Account({ accountFormData, setAccountFormData }) {
  const { id } = useParams();
  const [transactionFormData, setTransactionFormData] = useState({
    index: null,
    amount: '',
    description: '',
    startDate: '',
    type: 'expense',
  });

  const { user } = useAuth0();
  const userId = user.sub;

  const { loading, error, data } = useQuery(GET_ACCOUNT, {
    variables: { id, userId },
  });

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

  const { account } = data;
  const { name, balance } = account;

  return (
    <>
      <AccountHeading
        _id={id}
        balance={balance}
        name={name}
        setAccountFormData={setAccountFormData}
      />
      <TransactionList
        account={account}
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
        account={account}
        formData={accountFormData}
        setFormData={setAccountFormData}
      />
      <NewTransactionForm
        account={account}
        formData={transactionFormData}
        setFormData={setTransactionFormData}
      />
      <DeleteAccountForm _id={id} />
      <DeleteTransactionForm
        account={account}
        formData={transactionFormData}
        setFormData={setTransactionFormData}
      />
    </>
  );
}
