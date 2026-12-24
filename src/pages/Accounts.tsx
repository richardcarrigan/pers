import { useState } from 'react';
import { useQuery } from "@apollo/client/react";
import { useNavigate } from 'react-router-dom';
import { useAuth0 } from '@auth0/auth0-react';
import AddIcon from '@mui/icons-material/Add';
import {
  Button,
  Card,
  CardActions,
  CardContent,
  Fab,
  Skeleton,
  Typography
} from '@mui/material';

import NewAccountForm from '../components/NewAccountForm';
import { GET_ACCOUNTS } from '../graphQL/queries';
import type {
  GetAccountsQuery,
  GetAccountsQueryVariables,
} from '../generated/graphql';
import type {
  AccountFormData,
  AccountFormSetter,
} from '../types';

interface AccountsProps {
  accountFormData: AccountFormData;
  setAccountFormData: AccountFormSetter;
}

const Accounts = ({
  accountFormData,
  setAccountFormData,
}: AccountsProps) => {
  const { user } = useAuth0();
  const navigate = useNavigate();

  const userId = user?.sub;
  if (!userId) {
    throw new Error('Authenticated user ID is unavailable');
  }

  const { loading, error, data } =
    useQuery<GetAccountsQuery, GetAccountsQueryVariables>(
      GET_ACCOUNTS,
      { variables: { userId } },
    );

  if (loading) {
    return (
      <>
        <h1>Your Accounts</h1>
        <div
          className="accounts"
          role="region"
          aria-label="Accounts"
          aria-busy="true"
        >
          {Array.from({ length: 3 }, (_, index) => (
            <Card raised sx={{ minWidth: 275 }} key={index}>
              <CardContent>
                <Skeleton variant="text" width="60%" height={38} />
                <Skeleton variant="text" width="45%" />
              </CardContent>
              <CardActions>
                <Skeleton variant="rounded" width={140} height={32} />
              </CardActions>
            </Card>
          ))}
        </div>
      </>
    );
  }
  if (error) return <p>{error.message}</p>;

  return (
    <>
      <h1>Your Accounts</h1>
      <div className='accounts'>
        {(data?.accounts ?? []).filter((account): account is NonNullable<typeof account> => account !== null).map(account => {
          return (
            <Card raised={true} sx={{ minWidth: 275 }} key={account._id}>
              <CardContent>
                <Typography variant="h5" component="div">
                  {account.name}
                </Typography>
                <Typography>
                  {
                    `Balance: ${Intl.NumberFormat('en-us', {
                      style: 'currency',
                      currency: 'USD'
                    }).format(account.balance)}`
                  }
                </Typography>
              </CardContent>
              <CardActions>
                <Button size="small" onClick={() => navigate(`/accounts/${account._id}`)}>View Transactions</Button>
              </CardActions>
            </Card>
          );
        })}
        <Fab color='secondary' aria-label='add' sx={{ position: 'fixed', bottom: '15px', right: '15px' }} onClick={() => accountModal.showModal()}><AddIcon /></Fab>
      </div>
      <NewAccountForm
        formData={accountFormData}
        setFormData={setAccountFormData}
      />
    </>
  );
};

export default Accounts;
