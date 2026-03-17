import { useState, useEffect } from 'react';
import { Login } from './components/Login';
import { ProfileForm } from './components/ProfileForm';
import { Dashboard } from './components/Dashboard';
import { AdminDashboard } from './components/AdminDashboard';
import { UserProfile, NutritionGoals, User } from './types';
import { calculateNutritionGoals } from './services/nutritionService';
import { userService } from './services/userService';
import { auth, db, doc, onSnapshot } from './firebase';
import { onAuthStateChanged } from 'firebase/auth';
import { motion, AnimatePresence } from 'motion/react';

type AppState = 'loading' | 'login' | 'profile' | 'dashboard' | 'admin';

export default function App() {
  const [state, setState] = useState<AppState>('loading');
  const [currentUser, setCurrentUser] = useState<User | null>(null);
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [goals, setGoals] = useState<NutritionGoals | null>(null);

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (firebaseUser) => {
      if (firebaseUser) {
        // User is signed in, listen to their document
        const userDocRef = doc(db, 'users', firebaseUser.uid);
        const unsubDoc = onSnapshot(userDocRef, (docSnap) => {
          try {
            if (docSnap.exists()) {
              const userData = { id: docSnap.id, ...docSnap.data() } as User;
              setCurrentUser(userData);
              
              if (userData.role === 'admin') {
                setState('admin');
              } else if (userData.profile) {
                setProfile(userData.profile);
                setGoals(calculateNutritionGoals(userData.profile));
                setState('dashboard');
              } else {
                setState('profile');
              }
            } else {
              setState('profile');
            }
          } catch (err) {
            console.error("Error processing user data:", err);
            setState('login');
          }
        }, (error) => {
          console.error("Firestore snapshot error:", error);
          // Only redirect to login if it's a permission error or similar
          if (error.code === 'permission-denied') {
            setState('login');
          }
        });
        return () => unsubDoc();
      } else {
        setCurrentUser(null);
        setProfile(null);
        setGoals(null);
        setState('login');
      }
    });

    return () => unsubscribe();
  }, []);

  const handleLogin = (user: User) => {
    // Auth state listener will handle the rest
  };

  const handleProfileSave = async (newProfile: UserProfile) => {
    if (!currentUser) return;
    await userService.updateUserProfile(currentUser.id, newProfile);
    // Firestore listener will update the state
  };

  const handleLogout = async () => {
    await userService.logout();
  };

  if (state === 'loading') {
    return (
      <div className="min-h-screen bg-[#121212] flex items-center justify-center">
        <div className="w-12 h-12 border-4 border-google-blue border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  return (
    <div className="min-h-screen font-sans">
      <AnimatePresence mode="wait">
        {state === 'login' && (
          <motion.div
            key="login"
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -20 }}
            transition={{ duration: 0.3 }}
          >
            <Login onLogin={handleLogin} />
          </motion.div>
        )}

        {state === 'profile' && (
          <motion.div
            key="profile"
            initial={{ opacity: 0, x: 20 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: -20 }}
            transition={{ duration: 0.3 }}
          >
            <ProfileForm onSave={handleProfileSave} />
          </motion.div>
        )}

        {state === 'dashboard' && currentUser && profile && goals && (
          <motion.div
            key="dashboard"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ duration: 0.5 }}
          >
            <Dashboard 
              user={currentUser}
              profile={profile} 
              goals={goals} 
              onLogout={handleLogout} 
            />
          </motion.div>
        )}

        {state === 'admin' && (
          <motion.div
            key="admin"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ duration: 0.5 }}
          >
            <AdminDashboard onLogout={handleLogout} />
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
