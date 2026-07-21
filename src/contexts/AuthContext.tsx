import { createContext, useState, useEffect, ReactNode } from 'react';
import { onAuthStateChanged, User as FirebaseUser } from 'firebase/auth';
import { auth } from '../services/firebase';
import { authService } from '../services/authService';
import { User, UserProfile, UserRole, UserPermissions } from '../types';

interface AuthContextType {
  user: User | null; // Compatibility-mapped user (id, name, email, role, avatar, permissions, etc.)
  profile: UserProfile | null; // Full firestore user profile
  role: UserRole | null;
  permissions: UserPermissions | null;
  loading: boolean;
  isLoading: boolean; // Exposed both for full system compatibility
  login: (email: string, password: string) => Promise<boolean>;
  loginWithGoogle: () => Promise<boolean>;
  logout: () => Promise<void>;
  register: (email: string, password: string, name: string, role?: UserRole, additionalFields?: any) => Promise<boolean>;
  resetPassword: (email: string) => Promise<boolean>;
  refreshProfile: () => Promise<void>;
}

export const AuthContext = createContext<AuthContextType | undefined>(undefined);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [firebaseUser, setFirebaseUser] = useState<FirebaseUser | null>(null);
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [loading, setLoading] = useState<boolean>(true);

  // Sync state with Firebase auth state changes
  useEffect(() => {
    if (!auth) {
      setLoading(false);
      return;
    }

    const unsubscribe = onAuthStateChanged(auth, async (currentFirebaseUser) => {
      setFirebaseUser(currentFirebaseUser);
      
      if (currentFirebaseUser) {
        try {
          const email = (currentFirebaseUser.email || '').toLowerCase();
          const fetchedProfile = await authService.ensureUserProfile(currentFirebaseUser.uid, {
            name: currentFirebaseUser.displayName || 'Usuário NØIRSON',
            email: email,
            photoURL: currentFirebaseUser.photoURL || '',
          });

          if (fetchedProfile) {
            if (fetchedProfile.active) {
              setProfile(fetchedProfile);
              // Save basic compatibility details to localstorage for fallback if needed
              localStorage.setItem('gx-user', JSON.stringify({
                id: fetchedProfile.uid,
                name: fetchedProfile.name,
                email: fetchedProfile.email,
                role: fetchedProfile.role,
                avatar: fetchedProfile.photoURL || "data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24' fill='none' stroke='%23888888' stroke-width='2' stroke-linecap='round' stroke-linejoin='round'%3E%3Cpath d='M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2'/%3E%3Ccircle cx='12' cy='7' r='4'/%3E%3C/svg%3E"
              }));
            } else {
              // Sign out if disabled
              setProfile(null);
              localStorage.removeItem('gx-user');
              await authService.logout();
            }
          } else {
            setProfile(null);
          }
        } catch (error) {
          console.error('Erro ao sincronizar perfil do Firestore no AuthProvider:', error);
          setProfile(null);
        }
      } else {
        setProfile(null);
        localStorage.removeItem('gx-user');
      }
      setLoading(false);
    });

    return () => unsubscribe();
  }, []);

  const getFirstAndSecondName = (fullName: string): string => {
    if (!fullName) return '';
    const parts = fullName.trim().split(/\s+/);
    if (parts.length <= 1) return fullName;
    
    const prepositions = ['de', 'da', 'do', 'dos', 'das', 'e', 'di', 'del'];
    if (prepositions.includes(parts[1].toLowerCase()) && parts.length > 2) {
      return `${parts[0]} ${parts[1]} ${parts[2]}`;
    }
    return `${parts[0]} ${parts[1]}`;
  };

  // Map profile to User object for full backwards-compatibility with existing screens
  const user: User | null = profile ? {
    id: profile.uid,
    name: getFirstAndSecondName(profile.name),
    fullName: profile.name,
    email: profile.email,
    role: profile.role,
    avatar: profile.photoURL || "data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24' fill='none' stroke='%23888888' stroke-width='2' stroke-linecap='round' stroke-linejoin='round'%3E%3Cpath d='M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2'/%3E%3Ccircle cx='12' cy='7' r='4'/%3E%3C/svg%3E",
    clientCompany: profile.company,
    active: profile.active,
    phone: profile.phone,
    permissions: profile.permissions
  } : null;

  const login = async (email: string, password: string): Promise<boolean> => {
    setLoading(true);
    try {
      const { profile: userProfile } = await authService.login(email, password);
      setProfile(userProfile);
      return true;
    } catch (error) {
      setLoading(false);
      throw error;
    }
  };

  const loginWithGoogle = async (): Promise<boolean> => {
    setLoading(true);
    try {
      const { profile: userProfile } = await authService.loginWithGoogle();
      setProfile(userProfile);
      return true;
    } catch (error) {
      setLoading(false);
      throw error;
    }
  };

  const register = async (
    email: string, 
    password: string, 
    name: string, 
    role: UserRole = 'client',
    additionalFields: any = {}
  ): Promise<boolean> => {
    setLoading(true);
    try {
      const { profile: userProfile } = await authService.register(email, password, name, role, additionalFields);
      setProfile(userProfile);
      return true;
    } catch (error) {
      setLoading(false);
      throw error;
    }
  };

  const logout = async () => {
    setLoading(true);
    try {
      await authService.logout();
      setProfile(null);
      setFirebaseUser(null);
      localStorage.removeItem('gx-user');
    } catch (error) {
      console.error('Erro ao efetuar logout:', error);
    } finally {
      setLoading(false);
    }
  };

  const resetPassword = async (email: string): Promise<boolean> => {
    return await authService.resetPassword(email);
  };

  const refreshProfile = async () => {
    if (!firebaseUser) return;
    try {
      const freshProfile = await authService.getUserProfile(firebaseUser.uid);
      if (freshProfile) {
        setProfile(freshProfile);
      }
    } catch (error) {
      console.error('Erro ao atualizar perfil:', error);
    }
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        profile,
        role: profile ? profile.role : null,
        permissions: profile ? profile.permissions : null,
        loading,
        isLoading: loading,
        login,
        loginWithGoogle,
        logout,
        register,
        resetPassword,
        refreshProfile
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}
