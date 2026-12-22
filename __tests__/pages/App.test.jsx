import '@testing-library/jest-dom';
import { render, screen } from '@testing-library/react';
import Home from '../../src/pages/Home';

test('renders the home screen', () => {
  render(<Home />);

  expect(screen.getByRole('heading', { name: 'Pers' })).toBeInTheDocument();
  expect(
    screen.getByRole('heading', { name: 'Track your money how you want' }),
  ).toBeInTheDocument();
});
