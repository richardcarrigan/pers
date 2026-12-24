import '@testing-library/jest-dom';
import { render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { useAuth0 } from '@auth0/auth0-react';
import { useQuery } from '@apollo/client/react';

import Account from '../../src/pages/Account';
import Accounts from '../../src/pages/Accounts';
import PrivateRoute from '../../src/components/PrivateRoute';
import Profile from '../../src/pages/Profile';

jest.mock('@apollo/client/react', () => ({
  useQuery: jest.fn(),
}));

jest.mock('@auth0/auth0-react', () => ({
  useAuth0: jest.fn(),
}));

beforeEach(() => {
  useAuth0.mockReturnValue({ user: { sub: 'test-user' } });
  useQuery.mockReturnValue({ loading: true });
});

test('shows account card skeletons while accounts are loading', () => {
  render(
    <MemoryRouter>
      <Accounts accountFormData={{}} setAccountFormData={jest.fn()} />
    </MemoryRouter>,
  );

  expect(
    screen.getByRole('region', { name: 'Accounts' }),
  ).toHaveAttribute('aria-busy', 'true');
  expect(
    screen.getByRole('region', { name: 'Accounts' }).querySelectorAll(
      '.MuiSkeleton-root',
    ),
  ).toHaveLength(9);
});

test('shows account and transaction skeletons while the account is loading', () => {
  render(
    <MemoryRouter initialEntries={['/accounts/test-account']}>
      <Routes>
        <Route
          path="/accounts/:id"
          element={
            <Account accountFormData={{}} setAccountFormData={jest.fn()} />
          }
        />
      </Routes>
    </MemoryRouter>,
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
  });

  render(
    <MemoryRouter>
      <PrivateRoute>
        <div>Protected content</div>
      </PrivateRoute>
    </MemoryRouter>,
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

  render(
    <MemoryRouter initialEntries={['/accounts/account-1?view=all#recent']}>
      <PrivateRoute>
        <div>Protected content</div>
      </PrivateRoute>
    </MemoryRouter>,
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

  render(<Profile />);

  expect(screen.getByRole('region', { name: 'Profile' })).toHaveAttribute(
    'aria-busy',
    'true',
  );
  expect(screen.queryByText(/loading/i)).not.toBeInTheDocument();
});
