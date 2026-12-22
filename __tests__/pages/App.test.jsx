import '@testing-library/jest-dom';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import App from '../../src/App';
import Home from '../../src/pages/Home';

jest.mock('@auth0/auth0-react', () => ({
  useAuth0: () => ({
    isAuthenticated: true,
    isLoading: false,
    user: { sub: 'test-user' },
    loginWithRedirect: jest.fn(),
    logout: jest.fn(),
  }),
}));

jest.mock('@apollo/client/react', () => ({
  useQuery: () => ({
    loading: false,
    error: null,
    data: { accounts: [] },
  }),
}));

jest.mock('../../src/components/NewAccountForm', () => () => null);

test('the Accounts button takes the user to the accounts page', async () => {
  window.history.replaceState({}, '', '/');
  const user = userEvent.setup();

  render(<App />);

  await user.click(screen.getByRole('button', { name: 'Accounts' }));

  expect(
    await screen.findByRole('heading', { name: 'Your Accounts' }),
  ).toBeInTheDocument();
});

test('renders the home screen', () => {
  render(<Home />);

  expect(screen.getByRole('heading', { name: 'Pers' })).toBeInTheDocument();
  expect(
    screen.getByRole('heading', { name: 'Track your money how you want' }),
  ).toBeInTheDocument();
});
