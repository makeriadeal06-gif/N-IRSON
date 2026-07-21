import { 
  signInWithEmailAndPassword, 
  createUserWithEmailAndPassword, 
  signOut, 
  sendPasswordResetEmail,
  onAuthStateChanged,
  updateProfile as updateFirebaseProfile,
  User as FirebaseUser,
  GoogleAuthProvider,
  signInWithPopup
} from 'firebase/auth';
import { 
  doc, 
  getDoc, 
  setDoc, 
  updateDoc,
  collection,
  query,
  where,
  getDocs,
  deleteDoc
} from 'firebase/firestore';
import { auth, db } from './firebase';
import { User, UserProfile, UserRole, UserPermissions } from '../types';
import { emailNotificationService } from './emailNotificationService';

/**
 * Returns the default permissions object associated with a role.
 */
export function getDefaultPermissions(role: UserRole): UserPermissions {
  switch (role) {
    case 'admin':
      return {
        dashboard: true,
        clients: true,
        orders: true,
        projects: true,
        files: true,
        reports: true,
        settings: true,
        users: true,
      };
    case 'manager':
      return {
        dashboard: true,
        clients: true,
        orders: true,
        projects: true,
        files: true,
        reports: true,
        settings: true,
        users: false,
      };
    case 'technician':
      return {
        dashboard: true,
        clients: true,
        orders: true,
        projects: true,
        files: true,
        reports: false,
        settings: false,
        users: false,
      };
    case 'client':
    default:
      return {
        dashboard: false,
        clients: false,
        orders: true,
        projects: true,
        files: true,
        reports: false,
        settings: false,
        users: false,
      };
  }
}

/**
 * Custom friendly translation utility for raw Firebase Auth exception codes.
 */
export function translateAuthError(error: any): string {
  if (!error) return 'Ocorreu um erro inesperado de autenticação.';
  const code = error.code || '';
  const message = error.message || '';

  if (code === 'auth/invalid-email' || message.includes('invalid-email')) {
    return 'O formato do e-mail inserido é inválido.';
  }
  if (code === 'auth/user-disabled' || message.includes('user-disabled') || message === 'ACCOUNT_DISABLED') {
    return 'Esta conta de usuário foi desativada pelo administrador.';
  }
  if (code === 'auth/user-not-found' || message.includes('user-not-found')) {
    return 'Usuário não localizado no sistema.';
  }
  if (code === 'auth/wrong-password' || message.includes('wrong-password') || code === 'auth/invalid-credential') {
    return 'E-mail ou senha incorretos. Verifique os dados e tente novamente.';
  }
  if (code === 'auth/email-already-in-use' || message.includes('email-already-in-use')) {
    return 'Este endereço de e-mail já está sendo utilizado por outra conta.';
  }
  if (code === 'auth/weak-password' || message.includes('weak-password')) {
    return 'A senha inserida é muito fraca. Escolha uma senha de pelo menos 6 caracteres.';
  }
  if (code === 'auth/operation-not-allowed' || message.includes('operation-not-allowed')) {
    return 'O método de login por e-mail e senha não está habilitado.';
  }
  if (code === 'auth/network-request-failed' || message.includes('network-request-failed')) {
    return 'Erro de conexão com o servidor. Verifique sua internet.';
  }
  if (code === 'auth/too-many-requests' || message.includes('too-many-requests')) {
    return 'Acesso bloqueado temporariamente devido a excesso de tentativas falhas.';
  }
  return 'Falha na autenticação. Por favor, tente novamente mais tarde.';
}

export const authService = {
  /**
   * Retrieves the raw Firebase Auth user if initialized, otherwise parses localStorage.
   */
  async getCurrentUser(): Promise<FirebaseUser | null> {
    if (!auth) return null;
    return auth.currentUser;
  },

  /**
   * Creates a single flow responsible for the existence of user profile.
   * Checks if user profile exists, returns it. If not, auto-creates it.
   */
  async ensureUserProfile(
    uid: string, 
    fallbackData?: {
      name?: string;
      email?: string;
      role?: UserRole;
      photoURL?: string;
      phone?: string;
      company?: string;
      active?: boolean;
    }
  ): Promise<UserProfile> {
    const email = (fallbackData?.email || '').trim().toLowerCase();
    const isOwnerEmail = email === 'makeriadeal06@gmail.com';
    const targetRoleDefault: UserRole = isOwnerEmail ? 'admin' : (fallbackData?.role || 'client');

    const localFallbackProfile: UserProfile = {
      uid,
      name: fallbackData?.name || 'Usuário NØIRSON',
      email,
      role: targetRoleDefault,
      active: fallbackData?.active ?? true,
      photoURL: fallbackData?.photoURL || '',
      phone: fallbackData?.phone || '',
      company: fallbackData?.company || '',
      createdAt: new Date().toISOString(),
      lastLogin: new Date().toISOString(),
      permissions: getDefaultPermissions(targetRoleDefault),
      technicalArea: '',
    };

    if (!db) {
      return localFallbackProfile;
    }

    try {
      // 1. Get existing profile first
      const existingProfile = await this.getUserProfile(uid);
      if (existingProfile) {
        // Auto-upgrade if it is the owner
        const email = (existingProfile.email || '').toLowerCase();
        const isOwnerEmail = email === 'makeriadeal06@gmail.com';
        if (isOwnerEmail && existingProfile.role !== 'admin') {
          existingProfile.role = 'admin';
          existingProfile.permissions = getDefaultPermissions('admin');
          await this.updateProfile(uid, {
            role: 'admin',
            permissions: existingProfile.permissions
          }).catch(err => console.error('Erro ao auto-atualizar papel de admin:', err));
        }

        // Race condition guard: If the profile was created as 'Usuário NØIRSON' (the fallback name),
        // and we now have a better real name in fallbackData, update the name in the database.
        const fallbackName = fallbackData?.name;
        if (
          fallbackName &&
          fallbackName !== 'Usuário NØIRSON' &&
          (existingProfile.name === 'Usuário NØIRSON' || !existingProfile.name)
        ) {
          existingProfile.name = fallbackName;
          await this.updateProfile(uid, { name: fallbackName }).catch(err =>
            console.error('Erro ao atualizar nome padrão do perfil para o real:', err)
          );
        }

        return existingProfile;
      }

      // 2. If it does not exist under UID, check if there's a pre-created document with the same email
      let adminPreset: any = null;
      if (email) {
        try {
          const q = query(collection(db, 'users'), where('email', '==', email));
          const snap = await getDocs(q);
          if (!snap.empty) {
            const matchDoc = snap.docs[0];
            if (matchDoc.id !== uid) {
              adminPreset = matchDoc.data();
              await deleteDoc(doc(db, 'users', matchDoc.id)).catch(e => console.error('Error deleting temp user doc:', e));
            } else {
              adminPreset = matchDoc.data();
            }
          }
        } catch (err) {
          console.warn('Error querying pre-existing user by email:', err);
        }
      }

      // 3. Create/save the profile
      const name = fallbackData?.name || adminPreset?.name || 'Usuário NØIRSON';
      
      let targetRole: UserRole = 'client';
      if (isOwnerEmail) {
        targetRole = 'admin';
      } else if (adminPreset?.role) {
        targetRole = adminPreset.role as UserRole;
      } else if (fallbackData?.role && fallbackData.role !== 'admin') {
        targetRole = fallbackData.role;
      }

      const nowStr = new Date().toISOString();
      const docRef = doc(db, 'users', uid);
      
      const userProfile: UserProfile = {
        uid,
        name,
        email,
        role: targetRole,
        active: fallbackData?.active ?? adminPreset?.active ?? true,
        photoURL: fallbackData?.photoURL || adminPreset?.photoURL || '',
        phone: fallbackData?.phone || adminPreset?.phone || '',
        company: fallbackData?.company || adminPreset?.company || '',
        createdAt: adminPreset?.createdAt || nowStr,
        lastLogin: nowStr,
        permissions: adminPreset?.permissions || getDefaultPermissions(targetRole),
        technicalArea: adminPreset?.technicalArea || '',
      };

      try {
        await setDoc(docRef, userProfile);
      } catch (writeErr: any) {
        console.warn('[NØIRSON System - Auth] Permissão insuficiente ou erro ao salvar perfil no Firestore. Utilizando perfil local:', writeErr);
      }
      return userProfile;
    } catch (error: any) {
      const isPermissionErr = error?.message?.includes('permission') || 
                              error?.message?.includes('Missing or insufficient permissions') ||
                              String(error).includes('permissions');
      if (isPermissionErr) {
        console.warn('[NØIRSON System - Auth] Erro de permissão do Firestore. Usando fallback de perfil local:', error);
        return localFallbackProfile;
      }
      console.error('Erro em ensureUserProfile:', error);
      throw error;
    }
  },

  /**
   * Helper to update the lastLogin field on the user document in a single place.
   */
  async updateLastLogin(uid: string): Promise<string> {
    if (!db) return new Date().toISOString();
    const nowStr = new Date().toISOString();
    try {
      const docRef = doc(db, 'users', uid);
      await updateDoc(docRef, { lastLogin: nowStr });
    } catch (err) {
      console.warn('Erro ao atualizar lastLogin:', err);
    }
    return nowStr;
  },

  /**
   * Authenticate a user via Firebase Auth
   */
  async login(email: string, password: string): Promise<{ user: FirebaseUser; profile: UserProfile }> {
    if (!auth) {
      throw new Error('Serviço de autenticação não inicializado.');
    }

    try {
      const cleanEmail = email.trim().toLowerCase();
      const userCredential = await signInWithEmailAndPassword(auth, cleanEmail, password);
      const firebaseUser = userCredential.user;

      // Use the single centralized flow to ensure profile exists
      const profile = await this.ensureUserProfile(firebaseUser.uid, {
        name: firebaseUser.displayName || 'Usuário NØIRSON',
        email: cleanEmail,
        photoURL: firebaseUser.photoURL || '',
      });

      if (!profile.active) {
        // Sign out if inactive
        await signOut(auth);
        throw new Error('ACCOUNT_DISABLED');
      }

      // Standardized update of lastLogin using centralized helper
      const freshLastLogin = await this.updateLastLogin(firebaseUser.uid);
      profile.lastLogin = freshLastLogin;

      return { user: firebaseUser, profile };
    } catch (error) {
      throw new Error(translateAuthError(error));
    }
  },

  /**
   * Authenticate a user via Google Account
   */
  async loginWithGoogle(): Promise<{ user: FirebaseUser; profile: UserProfile }> {
    if (!auth) {
      throw new Error('Serviço de autenticação não inicializado.');
    }

    try {
      const provider = new GoogleAuthProvider();
      provider.setCustomParameters({ prompt: 'select_account' });
      
      const userCredential = await signInWithPopup(auth, provider);
      const firebaseUser = userCredential.user;
      const email = firebaseUser.email || '';

      // Use the single centralized flow to ensure profile exists
      const profile = await this.ensureUserProfile(firebaseUser.uid, {
        name: firebaseUser.displayName || 'Usuário NØIRSON',
        email: email,
        photoURL: firebaseUser.photoURL || '',
      });

      if (!profile.active) {
        await signOut(auth);
        throw new Error('ACCOUNT_DISABLED');
      }

      // Standardized update of lastLogin using centralized helper
      const freshLastLogin = await this.updateLastLogin(firebaseUser.uid);
      profile.lastLogin = freshLastLogin;

      return { user: firebaseUser, profile };
    } catch (error) {
      throw new Error(translateAuthError(error));
    }
  },

  /**
   * Register a new user via Firebase Auth, then automatically bootstrap their Firestore profile
   */
  async register(
    email: string, 
    password: string, 
    name: string, 
    role: UserRole = 'client',
    additionalFields: Partial<Omit<UserProfile, 'uid' | 'email' | 'role' | 'name' | 'permissions' | 'createdAt' | 'lastLogin'>> = {}
  ): Promise<{ user: FirebaseUser; profile: UserProfile }> {
    if (!auth) {
      throw new Error('Serviço de autenticação não inicializado.');
    }

    const cleanEmail = email.trim().toLowerCase();

    try {
      const userCredential = await createUserWithEmailAndPassword(auth, cleanEmail, password);
      const firebaseUser = userCredential.user;

      // Update displayName on Firebase Auth account
      await updateFirebaseProfile(firebaseUser, {
        displayName: name,
        photoURL: additionalFields.photoURL || ''
      }).catch(err => console.warn('Erro ao atualizar displayName no Firebase Auth:', err));

      // Use the single centralized flow to ensure profile exists
      const profile = await this.ensureUserProfile(firebaseUser.uid, {
        name,
        email: cleanEmail,
        role: role,
        photoURL: additionalFields.photoURL || '',
        phone: additionalFields.phone || '',
        company: additionalFields.company || '',
        active: additionalFields.active ?? true,
      });

      // Trigger welcome email notification (non-blocking)
      emailNotificationService.sendWelcomeEmail(cleanEmail, name).catch(err => {
        console.error('Error sending welcome email notification:', err);
      });

      return { user: firebaseUser, profile };
    } catch (error) {
      throw new Error(translateAuthError(error));
    }
  },

  /**
   * Sign out the active user
   */
  async logout(): Promise<void> {
    if (!auth) return;
    await signOut(auth);
  },

  /**
   * Dispatches a recovery email using Firebase Auth
   */
  async resetPassword(email: string): Promise<boolean> {
    if (!auth) {
      throw new Error('Serviço de autenticação não inicializado.');
    }
    try {
      const cleanEmail = email.trim().toLowerCase();
      await sendPasswordResetEmail(auth, cleanEmail);
      return true;
    } catch (error) {
      throw new Error(translateAuthError(error));
    }
  },

  /**
   * Retrieve the Firestore document corresponding to a UID
   */
  async getUserProfile(uid: string): Promise<UserProfile | null> {
    if (!db) return null;
    try {
      const docRef = doc(db, 'users', uid);
      const docSnap = await getDoc(docRef);
      if (docSnap.exists()) {
        const raw = docSnap.data() as Record<string, any>;
        const formatDateToString = (val: any): string => {
          if (!val) return new Date().toISOString();
          if (typeof val === 'object' && 'toDate' in val && typeof val.toDate === 'function') {
            return val.toDate().toISOString();
          }
          if (val instanceof Date) return val.toISOString();
          return String(val);
        };

        return {
          ...raw,
          uid: raw.uid || uid,
          createdAt: formatDateToString(raw.createdAt),
          lastLogin: raw.lastLogin ? formatDateToString(raw.lastLogin) : formatDateToString(raw.createdAt),
        } as UserProfile;
      }
      return null;
    } catch (error) {
      console.error('Erro ao ler perfil do Firestore:', error);
      return null;
    }
  },

  /**
   * Wrapper for backward compatibility - calls ensureUserProfile underneath
   */
  async createUserDocument(
    uid: string, 
    data: Omit<UserProfile, 'uid' | 'createdAt' | 'lastLogin' | 'permissions'> & Partial<Pick<UserProfile, 'permissions'>>
  ): Promise<UserProfile> {
    return this.ensureUserProfile(uid, data);
  },

  /**
   * Updates partial data in a user profile
   */
  async updateProfile(uid: string, data: Partial<Omit<UserProfile, 'uid' | 'createdAt'>>): Promise<void> {
    if (!db) {
      throw new Error('Banco de dados não disponível.');
    }
    try {
      const docRef = doc(db, 'users', uid);
      // Clean any undefined properties to prevent firestore validation errors
      const cleanData: Record<string, any> = {};
      Object.entries(data).forEach(([key, val]) => {
        if (val !== undefined) {
          cleanData[key] = val;
        }
      });
      await updateDoc(docRef, cleanData);
    } catch (error) {
      throw new Error(`Falha ao atualizar perfil: ${error instanceof Error ? error.message : error}`);
    }
  },

  /**
   * Re-evaluates and pulls fresh session or state from Firebase Auth
   */
  async refreshSession(): Promise<FirebaseUser | null> {
    if (!auth) return null;
    return new Promise((resolve) => {
      const unsubscribe = onAuthStateChanged(auth, (user) => {
        unsubscribe();
        resolve(user);
      });
    });
  }
};
