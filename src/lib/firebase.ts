import { initializeApp } from 'firebase/app';
import { getAuth, GoogleAuthProvider } from 'firebase/auth';
import { doc, getDocFromServer, getFirestore, initializeFirestore, type Firestore } from 'firebase/firestore';
import firebaseConfig from '../../firebase-applet-config.json';

export const app = initializeApp(firebaseConfig);
export const auth = getAuth(app);
export const googleProvider = new GoogleAuthProvider();

function hasValidFirebaseConfig(): boolean {
  return Boolean(
    firebaseConfig?.projectId &&
      firebaseConfig?.apiKey &&
      firebaseConfig?.firestoreDatabaseId &&
      firebaseConfig.projectId !== 'remixed-project-id'
  );
}

function createFirestore(): Firestore {
  try {
    return initializeFirestore(
      app,
      {
        experimentalForceLongPolling: true,
        ignoreUndefinedProperties: true,
      },
      firebaseConfig.firestoreDatabaseId
    );
  } catch {
    return getFirestore(app, firebaseConfig.firestoreDatabaseId);
  }
}

export const db = createFirestore();

export const firebaseDiagnostics = {
  projectId: firebaseConfig.projectId,
  firestoreDatabaseId: firebaseConfig.firestoreDatabaseId,
  appCheckConfigured: Boolean(firebaseConfig.recaptchaSiteKey),
};

export enum OperationType {
  CREATE = 'create',
  UPDATE = 'update',
  DELETE = 'delete',
  LIST = 'list',
  GET = 'get',
  WRITE = 'write',
}

export interface FirestoreErrorInfo {
  error: string;
  operationType: OperationType;
  path: string | null;
  authInfo: {
    userId?: string | null;
    email?: string | null;
    emailVerified?: boolean | null;
    isAnonymous?: boolean | null;
    tenantId?: string | null;
    providerInfo?: {
      providerId?: string | null;
      email?: string | null;
    }[];
  };
}

export function handleFirestoreError(
  error: unknown,
  operationType: OperationType,
  path: string | null
): never {
  const errInfo: FirestoreErrorInfo = {
    error: error instanceof Error ? error.message : String(error),
    authInfo: {
      userId: auth.currentUser?.uid,
      email: auth.currentUser?.email,
      emailVerified: auth.currentUser?.emailVerified,
      isAnonymous: auth.currentUser?.isAnonymous,
      tenantId: auth.currentUser?.tenantId,
      providerInfo:
        auth.currentUser?.providerData?.map((provider) => ({
          providerId: provider.providerId,
          email: provider.email,
        })) || [],
    },
    operationType,
    path,
  };
  console.error('Firestore Error:', JSON.stringify(errInfo));
  throw new Error(JSON.stringify(errInfo));
}

export function isTransientFirestoreError(error: unknown): boolean {
  const code = (error as { code?: string })?.code || '';
  const message = error instanceof Error ? error.message : String(error);
  return (
    code === 'unavailable' ||
    code === 'deadline-exceeded' ||
    code === 'cancelled' ||
    message.includes('the client is offline') ||
    message.includes('Could not reach Cloud Firestore')
  );
}

export function handleFirestoreReadError(
  error: unknown,
  operationType: OperationType,
  path: string | null
): void {
  if (isTransientFirestoreError(error)) {
    console.warn(`Firestore ${operationType} (${path ?? 'unknown'}) deferred while offline/reconnecting.`);
    return;
  }
  handleFirestoreError(error, operationType, path);
}

let connectionChecked = false;
let connectionCheckInFlight: Promise<boolean> | null = null;

export async function testFirestoreConnection(): Promise<boolean> {
  if (connectionChecked) return true;
  if (connectionCheckInFlight) return connectionCheckInFlight;
  if (typeof navigator !== 'undefined' && navigator.onLine === false) {
    return false;
  }

  connectionCheckInFlight = (async () => {
    if (!hasValidFirebaseConfig()) {
      console.error('Please check your Firebase configuration.');
      return false;
    }
    try {
      await getDocFromServer(doc(db, 'test', 'connection'));
      connectionChecked = true;
      return true;
    } catch (error) {
      if (isTransientFirestoreError(error)) {
        // Transient network/proxy reachability issue — do not report as broken config
        console.warn('Firestore temporarily unreachable; retrying automatically when online.');
        return false;
      }
      // Permission denied on nonexistent test/connection doc proves online connectivity
      connectionChecked = true;
      return true;
    } finally {
      connectionCheckInFlight = null;
    }
  })();

  return connectionCheckInFlight;
}
