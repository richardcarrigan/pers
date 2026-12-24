import { Auth0Provider } from '@auth0/auth0-react';
import { useNavigate } from 'react-router-dom';

const Auth0ProviderWithNavigate = ({ children }) => {
  const navigate = useNavigate();

  const onRedirectCallback = (appState) => {
    navigate(appState?.returnTo || window.location.pathname, {
      replace: true,
    });
  };

  return (
    <Auth0Provider
      domain="dev-4d6u7snvyprxooqo.us.auth0.com"
      clientId="XPGKdNsp1T9ZvwQ69a8G30aQYdhZ0aNT"
      redirectUri={`${window.location.origin}`}
      cacheLocation="localstorage"
      useRefreshTokens
      onRedirectCallback={onRedirectCallback}
    >
      {children}
    </Auth0Provider>
  );
};

export default Auth0ProviderWithNavigate;
