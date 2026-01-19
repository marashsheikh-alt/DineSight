import { useEffect } from 'react';
import { useRouter, usePathname } from 'expo-router';
import { useAuth } from '@clerk/clerk-expo';
import { View, ActivityIndicator, StyleSheet } from 'react-native';
import { useUser } from '../context/UserContext';

interface AuthGuardProps {
  children: React.ReactNode;
  requireAuth?: boolean;
  redirectTo?: string;
}

export default function AuthGuard({ 
  children, 
  requireAuth = true,
  redirectTo = '/sign-in'
}: AuthGuardProps) {
  const { isSignedIn, isLoaded } = useAuth();
  const { isLoading, accountType } = useUser();
  const router = useRouter();
  const pathname = usePathname();

  // List of public routes that don't require authentication
  const publicRoutes = ['/sign-in', '/sign-up', '/forgot-password', '/'];
  
  // Check if current route is in the (auth) group
  const isAuthRoute = pathname?.startsWith('/sign-in') || 
                      pathname?.startsWith('/sign-up') || 
                      pathname?.startsWith('/forgot-password');

  // Determine the correct home route based on account type
  const getHomeRoute = () => {
    if (accountType === 'restaurant') {
      return '/Admin/restaurantprofile';
    }
    return '/Home/home';
  };

  useEffect(() => {
    if (!isLoaded || isLoading) {
      return; // Wait for auth and user context to load
    }

    // If signed in but accountType is not loaded yet, wait
    if (isSignedIn && accountType === null && !isLoading) {
      // Account type is still loading, wait a bit more
      return;
    }

    const isPublicRoute = publicRoutes.includes(pathname) || isAuthRoute;
    const homeRoute = getHomeRoute();

    // Only redirect if we're not already on the target route
    if (requireAuth && !isSignedIn && !isPublicRoute && pathname !== redirectTo) {
      // User is not signed in and trying to access protected route
      // Use push instead of replace to avoid route group navigation issues
      router.push(redirectTo);
    } else if (isSignedIn && (isPublicRoute || isAuthRoute) && pathname === '/') {
      // User is signed in and on welcome page, redirect based on account type
      router.replace(homeRoute);
    } else if (isSignedIn && isAuthRoute && pathname !== '/') {
      // User is signed in but on auth page, redirect based on account type
      router.replace(homeRoute);
    } else if (isSignedIn && accountType === 'restaurant' && pathname?.startsWith('/Home/')) {
      // Restaurant user trying to access customer home, redirect to restaurant profile
      router.replace('/Admin/restaurantprofile');
    } else if (isSignedIn && accountType === 'customer' && pathname?.startsWith('/Admin/')) {
      // Customer user trying to access admin routes, redirect to customer home
      router.replace('/Home/home');
    }
  }, [isSignedIn, isLoaded, isLoading, pathname, requireAuth, redirectTo, router, isAuthRoute, accountType]);

  // Show loading indicator while checking auth state
  if (!isLoaded || isLoading) {
    return (
      <View style={styles.loadingContainer}>
        <ActivityIndicator size="large" color="#32B768" />
      </View>
    );
  }

  // If auth is required and user is not signed in, don't render children
  // (redirect will happen in useEffect)
  if (requireAuth && !isSignedIn && !publicRoutes.includes(pathname)) {
    return (
      <View style={styles.loadingContainer}>
        <ActivityIndicator size="large" color="#32B768" />
      </View>
    );
  }

  return <>{children}</>;
}

const styles = StyleSheet.create({
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: '#fff',
  },
});
