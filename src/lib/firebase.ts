import { initializeApp, getApps, getApp } from 'firebase/app';
import { getAuth } from 'firebase/auth';
import { getFirestore, collection } from 'firebase/firestore';
import firebaseConfigJson from '@/firebase-applet-config.json';

/**
 * Validates whether all required Firebase environment variables are defined.
 * If any are missing, logs a clear, descriptive error listing the missing variables.
 */
export function validateFirebaseEnv(): boolean {
  const missingVars: string[] = [];
  const requiredEnvVars = [
    'VITE_FIREBASE_API_KEY',
    'VITE_FIREBASE_AUTH_DOMAIN',
    'VITE_FIREBASE_PROJECT_ID',
    'VITE_FIREBASE_STORAGE_BUCKET',
    'VITE_FIREBASE_MESSAGING_SENDER_ID',
    'VITE_FIREBASE_APP_ID'
  ];

  requiredEnvVars.forEach(varName => {
    if (!import.meta.env[varName]) {
      missingVars.push(varName);
    }
  });

  const hasValidJsonConfig = !!(
    firebaseConfigJson.apiKey &&
    firebaseConfigJson.apiKey !== 'remixed-api-key' &&
    firebaseConfigJson.projectId &&
    firebaseConfigJson.projectId !== 'remixed-project-id'
  );

  if (missingVars.length > 0 && !hasValidJsonConfig) {
    console.error(
      `[NØIRSON System - Firebase Config Validation Error]:\n` +
      `As seguintes variáveis de ambiente obrigatórias não foram encontradas:\n` +
      missingVars.map(v => ` - ${v}`).join('\n') +
      `\n\nFallback: Utilizando credenciais de 'firebase-applet-config.json' para garantir o funcionamento.`
    );
    return false;
  } else if (missingVars.length > 0 && hasValidJsonConfig) {
    console.info(
      `[NØIRSON System - Firebase Config]: Variáveis de ambiente ausentes, mas utilizando credenciais válidas do 'firebase-applet-config.json'.`
    );
  }
  return true;
}

// Run the validation check on initialization
validateFirebaseEnv();

// Build config from environment variables if present, or fallback to the provided JSON config
const firebaseConfig = {
  apiKey: import.meta.env.VITE_FIREBASE_API_KEY || firebaseConfigJson.apiKey,
  authDomain: import.meta.env.VITE_FIREBASE_AUTH_DOMAIN || firebaseConfigJson.authDomain,
  projectId: import.meta.env.VITE_FIREBASE_PROJECT_ID || firebaseConfigJson.projectId,
  storageBucket: import.meta.env.VITE_FIREBASE_STORAGE_BUCKET || firebaseConfigJson.storageBucket,
  messagingSenderId: import.meta.env.VITE_FIREBASE_MESSAGING_SENDER_ID || firebaseConfigJson.messagingSenderId,
  appId: import.meta.env.VITE_FIREBASE_APP_ID || firebaseConfigJson.appId,
  measurementId: import.meta.env.VITE_FIREBASE_MEASUREMENT_ID || firebaseConfigJson.measurementId,
  databaseURL: (firebaseConfigJson as any).databaseURL || undefined,
};

// Ensure we have a valid configuration to initialize the SDK
const isConfigured = !!(firebaseConfig.apiKey && firebaseConfig.projectId);

export const app = isConfigured 
  ? (getApps().length === 0 ? initializeApp(firebaseConfig) : getApp()) 
  : null;

export const auth = app ? getAuth(app) : null;

// Initialize Firestore with default database or specific databaseId from config if provided
const dbId = firebaseConfigJson.firestoreDatabaseId;
export const db = app 
  ? (dbId && dbId !== '(default)' && dbId !== 'remixed-firestore-database-id'
      ? getFirestore(app, dbId)
      : getFirestore(app))
  : null;

// Base Firestore Collections mapping
export const collections = db ? {
  users: collection(db, 'users'),
  clients: collection(db, 'clients'),
  orders: collection(db, 'orders'),
  projects: collection(db, 'projects'),
  services: collection(db, 'services'),
  notifications: collection(db, 'notifications'),
  files: collection(db, 'files'),
  settings: collection(db, 'settings'),
} : null;

/**
 * Validates whether the Firebase service has been initialized correctly.
 */
export async function validateFirebaseConnection(): Promise<boolean> {
  try {
    return !!app && !!auth && !!db;
  } catch (error) {
    console.error('Falha de conexão / inicialização do Firebase:', error);
    return false;
  }
}

/**
 * Função utilitária para salvar dados básicos de clientes no Firestore.
 */
export async function saveBasicClientData(clientData: {
  id?: string;
  name: string;
  companyName: string;
  cnpj: string;
  email: string;
  phone: string;
  status?: 'active' | 'inactive';
}): Promise<string> {
  const { doc, setDoc } = await import('firebase/firestore');
  
  if (!db) {
    throw new Error('Banco de dados Firestore não inicializado ou disponível.');
  }

  const targetId = clientData.id || `CLI-${Math.floor(100000 + Math.random() * 900000)}`;
  const clientDoc = {
    name: clientData.name,
    companyName: clientData.companyName,
    cnpj: clientData.cnpj,
    email: clientData.email,
    phone: clientData.phone,
    status: clientData.status || 'active',
    projectsCount: 0,
    createdAt: new Date().toISOString()
  };

  const docRef = doc(db, 'clients', targetId);
  await setDoc(docRef, clientDoc);
  return targetId;
}

