'use client';

import { useAuth0 } from '@auth0/auth0-react';
import { Skeleton, Stack } from '@mui/material';

export default function Page() {
  const { user, isAuthenticated, isLoading } = useAuth0();

  if (isLoading) {
    return (
      <Stack
        sx={{ alignItems: 'center' }}
        spacing={1}
        role="region"
        aria-label="Profile"
        aria-busy="true"
      >
        <Skeleton
          variant="circular"
          width={120}
          height={120}
        />
        <Skeleton
          variant="text"
          width={180}
          height={36}
        />
        <Skeleton
          variant="text"
          width={220}
        />
      </Stack>
    );
  }
  if (!isAuthenticated) {
    return null;
  }

  return (
    <div>
      {user && (
        <>
          {user.picture && (
            <img
              src={user.picture}
              alt={user.name ?? 'Profile'}
            />
          )}
          {user.name && <h2>{user.name}</h2>}
          {user.email && <p>{user.email}</p>}
        </>
      )}
    </div>
  );
}
