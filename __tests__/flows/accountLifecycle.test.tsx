import { ApolloClient, ApolloLink, InMemoryCache } from '@apollo/client';
import { RemoveTypenameFromVariablesLink } from '@apollo/client/link/remove-typename';
import { ApolloProvider } from '@apollo/client/react';
import { useAuth0 } from '@auth0/auth0-react';
import '@testing-library/jest-dom';
import {
  fireEvent,
  render,
  screen,
  waitFor,
  within,
} from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { useEffect, useState } from 'react';
import { Observable } from 'rxjs';

import AccountPage from '../../src/app/(protected)/accounts/[id]/page';
import AccountsPage from '../../src/app/(protected)/page';
import AccountFormProvider from '../../src/components/AccountFormProvider';
import PrivateRoute from '../../src/components/PrivateRoute';

const mockRouter = {
  push: jest.fn((path: string) => {
    window.history.pushState({}, '', path);
    window.dispatchEvent(new PopStateEvent('popstate'));
  }),
  replace: jest.fn((path: string) => {
    window.history.replaceState({}, '', path);
    window.dispatchEvent(new PopStateEvent('popstate'));
  }),
  refresh: jest.fn(),
};

jest.mock('next/navigation', () => ({
  useRouter: () => mockRouter,
  useParams: () => ({
    id: window.location.pathname.split('/').pop(),
  }),
}));

jest.mock('@auth0/auth0-react', () => ({
  useAuth0: jest.fn(),
}));

jest.mock('react-datepicker', () => {
  const React = require('react');

  return {
    __esModule: true,
    default: ({ id, selected, onChange, placeholderText }) =>
      React.createElement('input', {
        id,
        placeholder: placeholderText,
        value: selected ? selected.toISOString().slice(0, 10) : '',
        onChange: (event) =>
          onChange(new Date(`${event.target.value}T12:00:00.000Z`)),
      }),
  };
});

jest.mock('@atlaskit/pragmatic-drag-and-drop/adapter/element-adapter', () => ({
  draggable: jest.fn(() => () => {}),
  dropTargetForElements: jest.fn(() => () => {}),
  monitorForElements: jest.fn(() => () => {}),
}));

const USER_ID = 'jest-user';

function snapshot(account) {
  return {
    ...account,
    __typename: 'Account',
    transactions: account.transactions.map((transaction) => ({
      ...transaction,
      __typename: 'Transaction',
    })),
  };
}

function createTestClient() {
  const database = { accounts: [], getAccountReads: 0 };

  const link = new ApolloLink(
    (operation) =>
      new Observable((observer) => {
        try {
          const variables = operation.variables;
          let data;

          switch (operation.operationName) {
            case 'GetAccounts':
              data = {
                accounts: database.accounts
                  .filter((account) => account.userId === variables.userId)
                  .map(({ _id, name, balance }) => ({
                    _id,
                    name,
                    balance,
                    __typename: 'Account',
                  })),
              };
              break;

            case 'AddAccount': {
              const account = {
                _id: 'account-1',
                __typename: 'Account',
                userId: variables.userId,
                name: variables.name,
                balance: variables.balance,
                transactions: [],
              };
              database.accounts.push(account);
              data = { addAccount: snapshot(account) };
              break;
            }

            case 'GetAccount': {
              database.getAccountReads += 1;
              const account = database.accounts.find(
                (item) => item._id === variables.id,
              );
              data = { account: snapshot(account) };
              break;
            }

            case 'UpdateAccount': {
              if (
                variables.transactions.some(
                  (transaction) => '__typename' in transaction,
                )
              ) {
                throw new Error(
                  'TransactionInput must not include __typename',
                );
              }
              const account = database.accounts.find(
                (item) => item._id === variables.accountId,
              );
              account.name = variables.name;
              account.balance = variables.balance;
              account.transactions = variables.transactions.map(
                ({ __typename, ...transaction }) => transaction,
              );
              data = { updateAccount: snapshot(account) };
              break;
            }

            case 'DeleteAccount':
              database.accounts = database.accounts.filter(
                (account) => account._id !== variables.accountId,
              );
              data = {
                deleteAccount: {
                  _id: variables.accountId,
                  __typename: 'Account',
                },
              };
              break;

            default:
              throw new Error(
                `Unexpected GraphQL operation: ${operation.operationName}`,
              );
          }

          observer.next({ data });
          observer.complete();
        } catch (error) {
          observer.error(error);
        }
      }),
  );

  const cache = new InMemoryCache({
    typePolicies: {
      Account: {
        fields: {
          transactions: {
            merge(_, incoming) {
              return incoming;
            },
          },
        },
      },
      Query: {
        fields: {
          accounts: {
            merge(_, incoming) {
              return incoming;
            },
          },
        },
      },
    },
  });

  return {
    database,
    client: new ApolloClient({
      link: new RemoveTypenameFromVariablesLink().concat(link),
      cache,
    }),
  };
}

function installDialogSupport() {
  const prototype = window.HTMLDialogElement.prototype;

  if (!prototype.showModal) {
    prototype.showModal = function () {
      this.open = true;
    };
  }

  if (!prototype.close) {
    prototype.close = function () {
      this.open = false;
    };
  }

  for (const id of [
    'accountModal',
    'transactionModal',
    'deleteTransactionModal',
    'deleteAccountModal',
  ]) {
    Object.defineProperty(window, id, {
      configurable: true,
      get: () => document.getElementById(id),
    });
  }
}

function TestApp() {
  const [pathname, setPathname] = useState(window.location.pathname);

  useEffect(() => {
    const updatePathname = () => setPathname(window.location.pathname);
    window.addEventListener('popstate', updatePathname);
    return () => window.removeEventListener('popstate', updatePathname);
  }, []);

  const page = pathname.startsWith('/accounts/')
    ? <AccountPage />
    : <AccountsPage />;

  return <PrivateRoute>{page}</PrivateRoute>;
}

function renderApp() {
  window.history.replaceState({}, '', '/');
  installDialogSupport();
  mockRouter.push.mockClear();
  mockRouter.replace.mockClear();

  const { client, database } = createTestClient();

  render(
    <AccountFormProvider>
      <ApolloProvider client={client}>
        <TestApp />
      </ApolloProvider>
    </AccountFormProvider>,
  );

  return database;
}

function accountActionButtons(name) {
  const heading = screen.getByRole('heading', { name });
  return within(heading.parentElement).getAllByRole('button');
}

function getAccountDialog() {
  const dialog = document.getElementById('accountModal');
  if (!dialog) throw new Error('Account dialog was not found');
  return dialog;
}

async function submitDialog(user, dialog) {
  const form = dialog.querySelector('form');
  if (!form) throw new Error('Dialog form was not found');
  form.addEventListener('submit', (event) => event.preventDefault(), {
    once: true,
  });
  await user.click(within(dialog).getByRole('button', { name: 'Submit' }));
}

async function openTransactionActions(user, description) {
  await user.click(
    screen.getByRole('button', { name: `Actions for ${description}` }),
  );
  const actions = within(await screen.findByRole('menu'));

  await waitFor(() => {
    expect(
      window.getComputedStyle(actions.getByRole('menuitem', { name: 'Edit' }))
        .pointerEvents,
    ).not.toBe('none');
  });

  return actions;
}

async function submitTransaction(user, transaction) {
  await user.click(screen.getByRole('button', { name: 'add' }));

  const dialog = document.getElementById('transactionModal');
  await user.type(
    within(dialog).getByLabelText('Description'),
    transaction.description,
  );
  await user.type(
    within(dialog).getByLabelText('Amount'),
    String(transaction.amount),
  );
  await user.selectOptions(
    within(dialog).getByLabelText('Transaction Type'),
    transaction.type,
  );
  fireEvent.change(within(dialog).getByLabelText('Date'), {
    target: { value: transaction.date },
  });

  await submitDialog(user, dialog);
  await screen.findByText(transaction.description);

  // The form prevents its native dialog submit, so close it with Cancel.
  await user.click(within(dialog).getByRole('button', { name: 'Cancel' }));
}

beforeEach(() => {
  useAuth0.mockReturnValue({
    isAuthenticated: true,
    isLoading: false,
    user: { sub: USER_ID },
    loginWithRedirect: jest.fn(),
    logout: jest.fn(),
  });
});

test('Auth0 login triggered on initial app load', async () => {
  const loginWithRedirect = jest.fn();

  useAuth0.mockReturnValue({
    isAuthenticated: false,
    isLoading: false,
    user: undefined,
    loginWithRedirect,
    logout: jest.fn(),
  });

  renderApp();

  await waitFor(() => {
    expect(loginWithRedirect).toHaveBeenCalledTimes(1);
  });
});

test('creates, edits, reorders, and deletes an account and its transactions', async () => {
  const user = userEvent.setup();
  const database = renderApp();

  await screen.findByRole('heading', { name: 'Your Accounts' });

  // 1. Create a new account named 'Checking' with a balance of $500
  await user.click(screen.getByRole('button', { name: 'add' }));
  await user.type(
    within(getAccountDialog()).getByLabelText('Account Name'),
    'Checking',
  );
  await user.type(
    within(getAccountDialog()).getByLabelText('Current Balance'),
    '500',
  );
  await submitDialog(user, getAccountDialog());
  getAccountDialog().close();

  // 2. Navigate from Accounts page to account detail page
  await screen.findByText('Checking');
  await user.click(screen.getByRole('button', { name: 'View Transactions' }));
  expect(
    await screen.findByRole('heading', { name: 'Checking' }),
  ).toBeInTheDocument();
  expect(database.getAccountReads).toBe(1);

  // 3. Change the account name to 'Updated checking' and balance to $750
  await user.click(accountActionButtons('Checking')[0]);
  await user.clear(within(getAccountDialog()).getByLabelText('Account Name'));
  await user.type(
    within(getAccountDialog()).getByLabelText('Account Name'),
    'Updated checking',
  );
  await user.clear(
    within(getAccountDialog()).getByLabelText('Current Balance'),
  );
  await user.type(
    within(getAccountDialog()).getByLabelText('Current Balance'),
    '750',
  );
  await submitDialog(user, getAccountDialog());
  getAccountDialog().close();

  expect(
    await screen.findByRole('heading', { name: 'Updated checking' }),
  ).toBeInTheDocument();
  expect(screen.getByText('$750.00')).toBeInTheDocument();

  // 4. Create two transactions and verify the menu can reorder them.
  await submitTransaction(user, {
    description: 'New transaction',
    amount: 25,
    type: 'expense',
    date: '2026-03-14',
  });
  let actions = await openTransactionActions(user, 'New transaction');
  expect(actions.getByRole('menuitem', { name: 'Move up' })).toHaveAttribute(
    'aria-disabled',
    'true',
  );
  await user.keyboard('{Escape}');

  await submitTransaction(user, {
    description: 'Second transaction',
    amount: 10,
    type: 'income',
    date: '2026-03-14',
  });

  await user.click(screen.getByRole('button', { name: 'Search transactions' }));
  const searchField = screen.getByPlaceholderText('Search');
  await user.type(searchField, 'SECOND');
  expect(screen.getByText('Second transaction')).toBeInTheDocument();
  expect(screen.queryByText('New transaction')).not.toBeInTheDocument();
  await user.clear(searchField);
  expect(screen.getByText('New transaction')).toBeInTheDocument();

  await user.type(searchField, 'no matching transaction');
  expect(screen.getByText('No transactions found.')).toBeInTheDocument();
  await user.clear(searchField);

  actions = await openTransactionActions(user, 'Second transaction');
  expect(actions.getByRole('menuitem', { name: 'Move down' })).toHaveAttribute(
    'aria-disabled',
    'true',
  );
  await user.click(actions.getByRole('menuitem', { name: 'Move up' }));
  await waitFor(() => {
    expect(
      database.accounts[0].transactions.map(({ description }) => description),
    ).toEqual(['Second transaction', 'New transaction']);
  });
  await waitFor(() => {
    expect(screen.queryByRole('menu')).not.toBeInTheDocument();
  });

  actions = await openTransactionActions(user, 'Second transaction');
  await user.click(actions.getByRole('menuitem', { name: 'Move down' }));
  await waitFor(() => {
    expect(
      database.accounts[0].transactions.map(({ description }) => description),
    ).toEqual(['New transaction', 'Second transaction']);
  });

  // 5. Update the first transaction's description, amount, type, and date.
  actions = await openTransactionActions(user, 'New transaction');
  await user.click(actions.getByRole('menuitem', { name: 'Edit' }));

  const transactionDialog = document.getElementById('transactionModal');
  await user.clear(within(transactionDialog).getByLabelText('Description'));
  await user.type(
    within(transactionDialog).getByLabelText('Description'),
    'New transaction updated',
  );
  await user.clear(within(transactionDialog).getByLabelText('Amount'));
  await user.type(within(transactionDialog).getByLabelText('Amount'), '30');
  await user.selectOptions(
    within(transactionDialog).getByLabelText('Transaction Type'),
    'income',
  );
  fireEvent.change(within(transactionDialog).getByLabelText('Date'), {
    target: { value: '2026-03-16' },
  });
  await submitDialog(user, transactionDialog);
  await screen.findByText('New transaction updated');
  await user.click(
    within(transactionDialog).getByRole('button', { name: 'Cancel' }),
  );

  // 6. Delete the updated transaction.
  actions = await openTransactionActions(user, 'New transaction updated');
  await user.click(actions.getByRole('menuitem', { name: 'Delete' }));

  const deleteDialog = document.getElementById('deleteTransactionModal');
  await submitDialog(user, deleteDialog);
  deleteDialog.close();

  await waitFor(() => {
    expect(
      screen.queryByText('New transaction updated'),
    ).not.toBeInTheDocument();
  });
  expect(database.getAccountReads).toBe(1);

  // 8. Delete the account
  await user.click(accountActionButtons('Updated checking')[1]);
  const deleteAccountDialog = document.getElementById('deleteAccountModal');
  await submitDialog(user, deleteAccountDialog);

  expect(
    await screen.findByRole('heading', { name: 'Your Accounts' }),
  ).toBeInTheDocument();
  await waitFor(() => expect(database.accounts).toHaveLength(0));
}, 20000);
