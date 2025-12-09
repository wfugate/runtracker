import { Stack } from 'expo-router';
import { useEffect, useState } from 'react';
import { useRouter } from 'expo-router';
import { isLoggedIn } from '../services/auth';

export default function RootLayout() {//layout to check for authentication status
  const [isChecking, setIsChecking] = useState(true);
  const router = useRouter();

  useEffect(() => { //checks auth status on mount
    checkAuth();
  }, []);

  const checkAuth = async () => { //check if we're logged in and if not send to the login page
    try {
      const loggedIn = await isLoggedIn();
      if (!loggedIn) {
        router.replace('/login' as any);
      }
    } catch (error) {
      console.error('Auth check error:', error);
    } finally {
      setIsChecking(false);
    }
  };

  return ( //we're authenticated, show the app
    <Stack>
      <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
      <Stack.Screen name="login" options={{ headerShown: false }} />
    </Stack>
  );
}