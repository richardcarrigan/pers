'use client';

import { useAuth0 } from '@auth0/auth0-react';
import { Box, Skeleton } from '@mui/material';
import { useEffect, type ReactNode } from 'react';

interface PrivateRouteProps {
  children: ReactNode;
}

export default function PrivateRoute({ children }: PrivateRouteProps) {
  const { isAuthenticated, loginWithRedirect, isLoading } = useAuth0();

  useEffect(() => {
    if (!isLoading && !isAuthenticated) {
      const returnTo =
        window.location.pathname +
        window.location.search +
        window.location.hash;

      void loginWithRedirect({ appState: { returnTo } });
    }
  }, [isAuthenticated, isLoading, loginWithRedirect]);

  if (isLoading || !isAuthenticated) {
    return (
      <Box
        role="region"
        aria-label="Application content"
        aria-busy="true"
      >
        <Skeleton
          variant="text"
          width={220}
          height={48}
        />
        <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 2 }}>
          {Array.from({ length: 3 }, (_, index) => (
            <Skeleton
              key={index}
              variant="rounded"
              width={275}
              height={140}
            />
          ))}
        </Box>
      </Box>
    );
  }

  return children;
}
