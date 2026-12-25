import { useQuery } from '@apollo/client/react';
import { useAuth0 } from '@auth0/auth0-react';
import '@testing-library/jest-dom';
import { render, screen, waitFor } from '@testing-library/react';

import AccountPage from '../../src/app/(protected)/accounts/[id]/page';
import AccountsPage from '../../src/app/(protected)/page';
import ProfilePage from '../../src/app/(protected)/profile/page';
import AccountFormProvider from '../../src/components/AccountFormProvider';
import PrivateRoute from '../../src/components/PrivateRoute';

jest.mock('next/navigation', () => ({
  useRouter: () => ({
    push: jest.fn(),
    replace: jest.fn(),
    refresh: jest.fn(),
  }),
  useParams: () => ({ id: 'test-account' }),
}));

jest.mock('@apollo/client/react', () => ({
  useQuery: jest.fn(),
}));

jest.mock('@auth0/auth0-react', () => ({
  useAuth0: jest.fn(),
}));

beforeEach(() => {
  useAuth0.mockReturnValue({
    isAuthenticated: true,
    isLoading: false,
    user: { sub: 'test-user' },
    loginWithRedirect: jest.fn(),
  });
  useQuery.mockReturnValue({ loading: true });
});

test('shows account card skeletons while accounts are loading', () => {
  render(
    <AccountFormProvider>
      <AccountsPage />
    </AccountFormProvider>,
  );

  expect(screen.getByRole('region', { name: 'Accounts' })).toHaveAttribute(
    'aria-busy',
    'true',
  );
  expect(
    screen
      .getByRole('region', { name: 'Accounts' })
      .querySelectorAll('.MuiSkeleton-root'),
  ).toHaveLength(9);
});

test('shows account and transaction skeletons while the account is loading', () => {
  render(
    <AccountFormProvider>
      <AccountPage />
    </AccountFormProvider>,
  );

  expect(
    screen.getByRole('region', { name: 'Account details' }),
  ).toHaveAttribute('aria-busy', 'true');
  expect(document.querySelectorAll('.MuiSkeleton-root')).toHaveLength(12);
});

test('shows a skeleton while Auth0 restores the session', () => {
  useAuth0.mockReturnValue({
    isAuthenticated: false,
    isLoading: true,
    loginWithRedirect: jest.fn(),
  });

  render(
    <PrivateRoute>
      <div>Protected content</div>
    </PrivateRoute>,
  );

  expect(
    screen.getByRole('region', { name: 'Application content' }),
  ).toHaveAttribute('aria-busy', 'true');
  expect(screen.queryByText(/loading/i)).not.toBeInTheDocument();
});

test('preserves the requested route when redirecting to Auth0', async () => {
  const loginWithRedirect = jest.fn();
  useAuth0.mockReturnValue({
    isAuthenticated: false,
    isLoading: false,
    loginWithRedirect,
  });
  window.history.replaceState(
    {},
    '',
    '/accounts/account-1?view=all#recent',
  );

  render(
    <PrivateRoute>
      <div>Protected content</div>
    </PrivateRoute>,
  );

  await waitFor(() => {
    expect(loginWithRedirect).toHaveBeenCalledWith({
      appState: { returnTo: '/accounts/account-1?view=all#recent' },
    });
  });
});

test('shows a skeleton while profile data is loading', () => {
  useAuth0.mockReturnValue({
    isAuthenticated: true,
    isLoading: true,
  });

  render(<ProfilePage />);

  expect(screen.getByRole('region', { name: 'Profile' })).toHaveAttribute(
    'aria-busy',
    'true',
  );
  expect(screen.queryByText(/loading/i)).not.toBeInTheDocument();
});
