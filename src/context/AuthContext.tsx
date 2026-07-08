import React, { createContext, useContext, useEffect, useState } from 'react';
import {
  onAuthStateChanged, signInWithEmailAndPassword,
  signOut as fbSignOut, createUserWithEmailAndPassword,
  User,
} from 'firebase/auth';
import {
  doc, getDoc, setDoc, serverTimestamp,
} from 'firebase/firestore';
import { auth, db } from '../services/firebase';

export interface UserProfile {
  uid: string;
  email: string;
  name: string;
  role: 'super_admin' | 'district_admin' | 'staff';
  centreId: string | null;
  districtId: string;
  preferredLanguage: string;
  createdAt?: any;
}

interface AuthContextType {
  user: User | null;
  profile: UserProfile | null;
  loading: boolean;
  login: (email: string, password: string) => Promise<UserProfile>;
  logout: () => Promise<void>;
  registerStaff: (
    email: string, password: string, name: string,
    role: UserProfile['role'], centreId: string | null, districtId: string
  ) => Promise<UserProfile>;
  updateLanguage: (lang: string) => void;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [user, setUser]       = useState<User | null>(null);
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    // Listen to Firebase Auth state — this is the single source of truth.
    // No localStorage bypass; Firebase SDK handles session persistence automatically.
    const unsub = onAuthStateChanged(auth, async (fbUser) => {
      if (fbUser) {
        try {
          const snap = await getDoc(doc(db, 'users', fbUser.uid));
          if (snap.exists()) {
            const p = { uid: fbUser.uid, ...snap.data() } as UserProfile;
            setProfile(p);
            setUser(fbUser);
          } else {
            // Auth user exists but no Firestore profile — sign out for safety
            console.error('No Firestore profile found for authenticated user. Signing out.');
            await fbSignOut(auth);
            setProfile(null);
            setUser(null);
          }
        } catch (e) {
          console.error('Profile fetch failed:', e);
          setProfile(null);
          setUser(null);
        }
      } else {
        setProfile(null);
        setUser(null);
      }
      setLoading(false);
    });
    return unsub;
  }, []);

  /**
   * login()
   * All users — including super_admin — authenticate via Firebase Auth.
   * The super admin account is provisioned once via the seed script
   * (scripts/seedSuperAdmin.js) before first use.
   */
  const login = async (email: string, password: string): Promise<UserProfile> => {
    const cleanEmail = email.trim().toLowerCase();

    // Authenticate against Firebase Auth (works for ALL roles including super_admin)
    const cred = await signInWithEmailAndPassword(auth, cleanEmail, password);

    // Load Firestore profile
    const snap = await getDoc(doc(db, 'users', cred.user.uid));
    if (!snap.exists()) {
      // Auth passed but no profile — sign out and throw
      await fbSignOut(auth);
      throw new Error('Account exists in Auth but no system profile found. Contact your administrator.');
    }

    const p = { uid: cred.user.uid, ...snap.data() } as UserProfile;
    setProfile(p);
    setUser(cred.user);
    return p;
  };

  const logout = async () => {
    await fbSignOut(auth);
    setProfile(null);
    setUser(null);
  };

  /**
   * registerStaff()
   * Creates a Firebase Auth account + Firestore profile for a new staff/admin user.
   * Only callable by super_admin via the SuperAdmin Console.
   * Passwords are NEVER stored in Firestore — Firebase Auth manages credentials.
   */
  const registerStaff = async (
    email: string, password: string, name: string,
    role: UserProfile['role'], centreId: string | null, districtId: string
  ): Promise<UserProfile> => {
    const cleanEmail = email.trim().toLowerCase();

    // Create Firebase Auth account
    const cred = await createUserWithEmailAndPassword(auth, cleanEmail, password);
    const uid = cred.user.uid;

    // Write Firestore profile (NO password field — Auth handles credentials)
    const p: Omit<UserProfile, 'uid'> = {
      email: cleanEmail,
      name,
      role,
      centreId,
      districtId,
      preferredLanguage: 'en',
      createdAt: serverTimestamp(),
    };

    await setDoc(doc(db, 'users', uid), p);
    return { uid, ...p } as UserProfile;
  };

  const updateLanguage = (lang: string) => {
    if (profile) {
      setProfile({ ...profile, preferredLanguage: lang });
    }
  };

  return (
    <AuthContext.Provider value={{ user, profile, loading, login, logout, registerStaff, updateLanguage }}>
      {!loading && children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be inside AuthProvider');
  return ctx;
};
