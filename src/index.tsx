import { ApolloClient, HttpLink, InMemoryCache } from '@apollo/client';
import { ApolloProvider } from '@apollo/client/react';
import { Analytics } from '@vercel/analytics/react';
import { createRoot } from 'react-dom/client';
import { BrowserRouter } from 'react-router-dom';

import App from './App';
import Auth0ProviderWithNavigate from './components/Auth0ProviderWithNavigate';
import './index.css';
import * as serviceWorkerRegistration from './serviceWorkerRegistration';

// If you want your app to work offline and load faster, you can change
// unregister() to register() below. Note this comes with some pitfalls.
// Learn more about service workers: https://cra.link/PWA
serviceWorkerRegistration.register();

const serverUrl = process.env.REACT_APP_SERVER_URL;
if (!serverUrl) {
  throw new Error('REACT_APP_SERVER_URL is required');
}

const client = new ApolloClient({
  link: new HttpLink({ uri: serverUrl }),

  cache: new InMemoryCache({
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
  }),
});

const container = document.getElementById('app');
if (!container) {
  throw new Error('App root element "#app" was not found');
}
const root = createRoot(container);

root.render(
  <>
    <BrowserRouter>
      <Auth0ProviderWithNavigate>
        <ApolloProvider client={client}>
          <App />
        </ApolloProvider>
      </Auth0ProviderWithNavigate>
    </BrowserRouter>
    <Analytics />
  </>,
);
