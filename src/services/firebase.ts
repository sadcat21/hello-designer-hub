import { AuthTokens } from '@/types/lovable';

const FIREBASE_API_KEY = 'AIzaSyBQNjlw9Vp4tP4VVeANzyPJnqbG2wLbYPw';
const AUTH_ENDPOINT = 'https://identitytoolkit.googleapis.com/v1/accounts:signInWithPassword';
const REFRESH_ENDPOINT = 'https://securetoken.googleapis.com/v1/token';

export const signInWithPassword = async (
  email: string,
  password: string
): Promise<AuthTokens> => {
  const response = await fetch(`${AUTH_ENDPOINT}?key=${FIREBASE_API_KEY}`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      email,
      password,
      returnSecureToken: true,
    }),
  });

  if (!response.ok) {
    const error = await response.json();
    throw new Error(error.error?.message || 'Authentication failed');
  }

  const data = await response.json();
  return {
    idToken: data.idToken,
    refreshToken: data.refreshToken,
    expiresIn: data.expiresIn,
    localId: data.localId,
    email: data.email,
  };
};

export const refreshIdToken = async (refreshToken: string): Promise<string> => {
  console.log('Refreshing token...');
  const response = await fetch(`${REFRESH_ENDPOINT}?key=${FIREBASE_API_KEY}`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/x-www-form-urlencoded',
    },
    body: `grant_type=refresh_token&refresh_token=${refreshToken}`,
  });

  if (!response.ok) {
    const error = await response.json();
    console.error('Token refresh error:', error);
    throw new Error(error.error?.message || 'Token refresh failed');
  }

  const data = await response.json();
  console.log('Token refreshed successfully');
  return data.id_token;
};
