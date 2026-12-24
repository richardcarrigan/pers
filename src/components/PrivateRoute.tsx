import { useAuth0 } from '@auth0/auth0-react';
import { Box, Skeleton } from '@mui/material';
import { useEffect } from 'react';
import { useLocation } from 'react-router-dom';
import type { ReactElement } from 'react';

interface PrivateRouteProps {
  children: ReactElement;
}

const PrivateRoute = ({ children }: PrivateRouteProps): ReactElement => {
  const { isAuthenticated, loginWithRedirect, isLoading } = useAuth0();
  const location = useLocation();
  const returnTo = `${location.pathname}${location.search}${location.hash}`;

  useEffect(() => {
    if (!isLoading && !isAuthenticated) {
      loginWithRedirect({ appState: { returnTo } });
    }
  }, [isAuthenticated, isLoading, loginWithRedirect, returnTo]);

  if (isLoading || !isAuthenticated) {
    return (
      <Box
        role="region"
        aria-label="Application content"
        aria-busy="true"
      >
        <Skeleton variant="text" width={220} height={48} />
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
};

export default PrivateRoute;
