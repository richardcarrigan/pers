import { useMutation } from '@apollo/client/react';
import { useAuth0 } from '@auth0/auth0-react';
import { useRouter } from 'next/navigation';

import { DELETE_ACCOUNT } from '../graphQL/mutations';
import { GET_ACCOUNTS } from '../graphQL/queries';

import type {
  DeleteAccountMutation,
  DeleteAccountMutationVariables,
  GetAccountsQuery,
} from '../generated/graphql';
import Modal from './Modal';

interface DeleteAccountFormProps {
  _id: string;
}

const DeleteAccountForm = ({ _id }: DeleteAccountFormProps) => {
  const { user } = useAuth0();
  const userId = user?.sub;
  if (!userId) {
    throw new Error('Authenticated user ID is unavailable');
  }

  const router = useRouter();

  const [deleteAccount] = useMutation<
    DeleteAccountMutation,
    DeleteAccountMutationVariables
  >(DELETE_ACCOUNT, {
    update(cache, result) {
      const deleteAccount = result.data?.deleteAccount;
      const existing = cache.readQuery<GetAccountsQuery>({
        query: GET_ACCOUNTS,
        variables: { userId },
      });
      if (!deleteAccount) {
        return;
      }
      const data = {
        accounts: (existing?.accounts ?? [])
          .filter(
            (account): account is NonNullable<typeof account> =>
              account !== null,
          )
          .filter((account) => {
            return account._id !== deleteAccount._id;
          }),
      };
      cache.writeQuery({ query: GET_ACCOUNTS, variables: { userId }, data });
    },
  });

  return (
    <Modal
      id="deleteAccountModal"
      heading="Delete Account?"
      submitHandler={(e) => {
        e.preventDefault();
        deleteAccount({
          variables: { accountId: _id },
          optimisticResponse: {
            __typename: 'Mutation',
            deleteAccount: {
              _id,
              __typename: 'DeleteAccountPayload',
            },
          },
        });
        router.push('/');
      }}
    >
      <p>
        Are you sure you want to delete this account? This action cannot be
        undone.
      </p>
    </Modal>
  );
};

export default DeleteAccountForm;
