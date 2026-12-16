import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useState,
  type ReactNode,
} from 'react';
import { onAuthStateChanged, signInWithPopup, signOut, type User } from 'firebase/auth';
import { auth, googleProvider } from '../lib/firebase';
import { verifyOwnerAdminRecord } from '../services/portfolioFirestore';

export interface AuthContextValue {
  authReady: boolean;
  user: User | null;
  isOwner: boolean;
  checkingOwner: boolean;
  authBusy: boolean;
  authError: string;
  signInWithGoogle: () => Promise<void>;
  signOutAdmin: () => Promise<void>;
  recheckOwnerAccess: () => Promise<boolean>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [authReady, setAuthReady] = useState(false);
  const [user, setUser] = useState<User | null>(null);
  const [isOwner, setIsOwner] = useState(false);
  const [checkingOwner, setCheckingOwner] = useState(false);
  const [authBusy, setAuthBusy] = useState(false);
  const [authError, setAuthError] = useState('');

  const verifyUserOwner = useCallback(async (firebaseUser: User | null): Promise<boolean> => {
    if (!firebaseUser) {
      setIsOwner(false);
      setCheckingOwner(false);
      return false;
    }
    setCheckingOwner(true);
    try {
      const result = await verifyOwnerAdminRecord(firebaseUser.uid);
      setIsOwner(result.isOwner);
      if (result.error) {
        setAuthError(result.error);
      }
      return result.isOwner;
    } finally {
      setCheckingOwner(false);
    }
  }, []);

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (firebaseUser) => {
      setUser(firebaseUser);
      setAuthError('');
      await verifyUserOwner(firebaseUser);
      setAuthReady(true);
    });
    return () => unsubscribe();
  }, [verifyUserOwner]);

  const signInWithGoogle = useCallback(async () => {
    setAuthBusy(true);
    setAuthError('');
    try {
      const cred = await signInWithPopup(auth, googleProvider);
      await verifyUserOwner(cred.user);
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Google Sign-In failed.';
      if (!msg.includes('popup-closed-by-user')) {
        setAuthError(msg);
      }
    } finally {
      setAuthBusy(false);
    }
  }, [verifyUserOwner]);

  const signOutAdmin = useCallback(async () => {
    setAuthBusy(true);
    setAuthError('');
    try {
      await signOut(auth);
      setUser(null);
      setIsOwner(false);
    } finally {
      setAuthBusy(false);
    }
  }, []);

  const recheckOwnerAccess = useCallback(async () => {
    setAuthError('');
    return verifyUserOwner(auth.currentUser);
  }, [verifyUserOwner]);

  return (
    <AuthContext.Provider
      value={{
        authReady,
        user,
        isOwner,
        checkingOwner,
        authBusy,
        authError,
        signInWithGoogle,
        signOutAdmin,
        recheckOwnerAccess,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAuth must be used inside AuthProvider');
  }
  return ctx;
}
