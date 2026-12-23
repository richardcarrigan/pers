import { AppBar, Box, Container, Toolbar, Typography } from '@mui/material';
import { Link } from 'react-router-dom';

import LoginLogoutButton from './LoginLogoutButton';
import Logo from './Logo';

function Header() {
  return (
    <>
      <AppBar position="sticky">
        <Container maxWidth="xl">
          <Toolbar
            disableGutters
            sx={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
            }}
          >
            <Box sx={{ display: 'flex', alignItems: 'center' }}>
              <Logo sx={{ mr: 1 }} />
              <Link to="/">
                <Typography
                  variant="h6"
                  noWrap
                  sx={{
                    mr: 2,
                    // display: 'flex',
                    color: 'inherit',
                    textDecoration: 'none',
                  }}
                >
                  Pers
                </Typography>
              </Link>
            </Box>

            <Box>
              <LoginLogoutButton />
            </Box>
          </Toolbar>
        </Container>
      </AppBar>
    </>
  );
}

export default Header;
