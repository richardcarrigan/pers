'use client';

import { ApolloClient, HttpLink, InMemoryCache } from '@apollo/client';
import { RemoveTypenameFromVariablesLink } from '@apollo/client/link/remove-typename';
import { ApolloProvider } from '@apollo/client/react';
import { Auth0Provider, type AppState } from '@auth0/auth0-react';
import { CssBaseline, useMediaQuery } from '@mui/material';
import { createTheme, ThemeProvider } from '@mui/material/styles';
import { useRouter } from 'next/navigation';
import { useCallback, useMemo, type ReactNode } from 'react';

interface ProvidersProps {
  children: ReactNode;
}

export default function Providers({ children }: ProvidersProps) {
  const router = useRouter();
  const prefersDarkMode = useMediaQuery('(prefers-color-scheme: dark)');

  const domain = process.env.NEXT_PUBLIC_AUTH0_DOMAIN;
  const clientId = process.env.NEXT_PUBLIC_AUTH0_CLIENT_ID;
  const serverUrl = process.env.NEXT_PUBLIC_SERVER_URL;

  if (!domain || !clientId || !serverUrl) {
    throw new Error(
      'NEXT_PUBLIC_AUTH0_DOMAIN, NEXT_PUBLIC_AUTH0_CLIENT_ID, and NEXT_PUBLIC_SERVER_URL are required',
    );
  }

  const theme = useMemo(
    () =>
      createTheme({
        palette: {
          mode: prefersDarkMode ? 'dark' : 'light',
          primary: {
            light: '#af72f5',
            main: '#8722ED',
            dark: '#5e00d8',
            contrastText: '#fff',
          },
          secondary: {
            light: '#f8b4f6',
            main: '#ed22ed',
            dark: '#c500d8',
            contrastText: '#000',
          },
        },
      }),
    [prefersDarkMode],
  );

  const apolloClient = useMemo(
    () =>
      new ApolloClient({
        link: new RemoveTypenameFromVariablesLink().concat(
          new HttpLink({ uri: serverUrl }),
        ),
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
      }),
    [serverUrl],
  );

  const handleRedirectCallback = useCallback(
    (appState?: AppState) => {
      const requestedPath = appState?.returnTo;
      const returnTo =
        requestedPath?.startsWith('/') && !requestedPath.startsWith('//')
          ? requestedPath
          : typeof window === 'undefined'
            ? '/'
            : `${window.location.pathname}${window.location.search}${window.location.hash}`;

      router.replace(returnTo);
    },
    [router],
  );

  const authorizationParams = {
    ...(typeof window !== 'undefined'
      ? { redirect_uri: window.location.origin }
      : {}),
  };

  return (
    <ThemeProvider theme={theme}>
      <CssBaseline />
      <Auth0Provider
        domain={domain}
        clientId={clientId}
        authorizationParams={authorizationParams}
        cacheLocation="localstorage"
        useRefreshTokens
        onRedirectCallback={handleRedirectCallback}
      >
        <ApolloProvider client={apolloClient}>{children}</ApolloProvider>
      </Auth0Provider>
    </ThemeProvider>
  );
}
