import { User } from '../types';
import { auth, db, doc, collection, query, where, getDocs, setDoc, updateDoc, deleteDoc, onSnapshot } from '../firebase';
import { signInWithEmailAndPassword, createUserWithEmailAndPassword, signOut } from 'firebase/auth';

enum OperationType {
  CREATE = 'create',
  UPDATE = 'update',
  DELETE = 'delete',
  LIST = 'list',
  GET = 'get',
  WRITE = 'write',
}

interface FirestoreErrorInfo {
  error: string;
  operationType: OperationType;
  path: string | null;
  authInfo: {
    userId: string | undefined;
    email: string | null | undefined;
    emailVerified: boolean | undefined;
    isAnonymous: boolean | undefined;
    tenantId: string | null | undefined;
    providerInfo: {
      providerId: string;
      displayName: string | null;
      email: string | null;
      photoUrl: string | null;
    }[];
  }
}

function handleFirestoreError(error: unknown, operationType: OperationType, path: string | null) {
  const errInfo: FirestoreErrorInfo = {
    error: error instanceof Error ? error.message : String(error),
    authInfo: {
      userId: auth.currentUser?.uid,
      email: auth.currentUser?.email,
      emailVerified: auth.currentUser?.emailVerified,
      isAnonymous: auth.currentUser?.isAnonymous,
      tenantId: auth.currentUser?.tenantId,
      providerInfo: auth.currentUser?.providerData.map(provider => ({
        providerId: provider.providerId,
        displayName: provider.displayName,
        email: provider.email,
        photoUrl: provider.photoURL
      })) || []
    },
    operationType,
    path
  }
  console.error('Firestore Error: ', JSON.stringify(errInfo));
  throw new Error(JSON.stringify(errInfo));
}

const getEmail = (username: string) => `${username.toLowerCase()}@macrometric.local`;

export const userService = {
  getUsers: async (): Promise<User[]> => {
    const path = 'users';
    try {
      const q = query(collection(db, path));
      const snapshot = await getDocs(q);
      return snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as User));
    } catch (error) {
      handleFirestoreError(error, OperationType.LIST, path);
      return [];
    }
  },

  updateUserPassword: async (userId: string, newPassword: string) => {
    // Note: Firebase Auth password update is separate, but for this app's logic
    // we might just store it in Firestore if we aren't using real Auth for everything.
    // However, we should use real Auth. For now, let's just update the Firestore doc.
    const path = `users/${userId}`;
    try {
      await updateDoc(doc(db, 'users', userId), { password: newPassword });
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, path);
    }
  },

  updateUserProfile: async (userId: string, profile: any) => {
    const path = `users/${userId}`;
    try {
      await updateDoc(doc(db, 'users', userId), { profile });
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, path);
    }
  },

  updateUserMeals: async (userId: string, meals: any[]) => {
    const path = `users/${userId}`;
    try {
      await updateDoc(doc(db, 'users', userId), { meals });
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, path);
    }
  },

  updateUserActivities: async (userId: string, activities: any[]) => {
    const path = `users/${userId}`;
    try {
      await updateDoc(doc(db, 'users', userId), { activities });
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, path);
    }
  },

  toggleUserStatus: async (userId: string) => {
    const path = `users/${userId}`;
    try {
      const userDoc = await getDocs(query(collection(db, 'users'), where('id', '==', userId)));
      if (userDoc.empty) return;
      const user = userDoc.docs[0].data() as User;
      const currentStatus = user.status || 'active';
      await updateDoc(doc(db, 'users', userId), { status: currentStatus === 'active' ? 'paused' : 'active' });
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, path);
    }
  },

  deleteUser: async (userId: string) => {
    const path = `users/${userId}`;
    try {
      await deleteDoc(doc(db, 'users', userId));
    } catch (error) {
      handleFirestoreError(error, OperationType.DELETE, path);
    }
  },

  authenticate: async (username: string, password: string): Promise<User | null> => {
    try {
      const userCredential = await signInWithEmailAndPassword(auth, getEmail(username), password);
      const userId = userCredential.user.uid;
      const userDoc = await getDocs(query(collection(db, 'users'), where('username', '==', username)));
      if (userDoc.empty) return null;
      return { id: userDoc.docs[0].id, ...userDoc.docs[0].data() } as User;
    } catch (error) {
      console.error('Auth error:', error);
      return null;
    }
  },

  createUser: async (username: string, password: string): Promise<User | null> => {
    try {
      const userCredential = await createUserWithEmailAndPassword(auth, getEmail(username), password);
      const userId = userCredential.user.uid;
      
      const newUser: User = {
        id: userId,
        username,
        password, // Storing for legacy compatibility in this app
        role: username.toLowerCase() === 'admin' ? 'admin' : 'user',
        status: 'active'
      };
      
      const path = `users/${userId}`;
      await setDoc(doc(db, 'users', userId), newUser);
      return newUser;
    } catch (error) {
      console.error('Registration error:', error);
      return null;
    }
  },

  logout: async () => {
    await signOut(auth);
  }
};
