import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import {
  User,
  createUserWithEmailAndPassword,
  deleteUser,
  onAuthStateChanged,
  reload,
  sendEmailVerification,
  sendPasswordResetEmail,
  signInWithEmailAndPassword,
  signInWithPopup,
  signOut,
  updateProfile,
} from 'firebase/auth';
import { deleteDoc, doc, getDoc, serverTimestamp, setDoc, updateDoc } from 'firebase/firestore';
import { auth, db, googleProvider, handleFirestoreError, OperationType } from '../lib/firebase';
import { APP_CONFIG } from '../config/appConfig';
import { PrivacySettings, UserProfile } from '../types/academic';
import { clampString } from '../lib/studyAlgorithms';

interface AuthContextValue {
  firebaseUser: User | null;
  profile: UserProfile | null;
  authReady: boolean;
  isAdmin: boolean;
  emailUnverified: boolean;
  signInGoogle: () => Promise<void>;
  signInEmail: (email: string, password: string) => Promise<void>;
  registerEmail: (name: string, email: string, password: string) => Promise<void>;
  resetPassword: (email: string) => Promise<void>;
  resendVerification: () => Promise<void>;
  refreshVerificationStatus: () => Promise<boolean>;
  logout: () => Promise<void>;
  saveProfileUpdate: (patch: Partial<UserProfile>) => Promise<void>;
  syncPublicProfile: (userProfile: UserProfile) => Promise<void>;
  deleteAccount: () => Promise<void>;
  refreshProfile: () => Promise<void>;
}

const DEFAULT_PRIVACY: PrivacySettings = {
  discoverableForPartners: true,
  showOnLeaderboards: true,
  shareStreakWithPartners: true,
  browserNotifications: false,
  dailyCheckinReminder: true,
};

const AuthContext = createContext<AuthContextValue | null>(null);

function getFriendlyAuthError(error: unknown, fallback: string): string {
  const code = (error as { code?: string })?.code || '';
  switch (code) {
    case 'auth/operation-not-allowed':
      return 'Email/Password sign-in is not yet enabled in Firebase Console. Enable it under Authentication > Sign-in method > Email/Password, or continue with Google sign-in.';
    case 'auth/email-already-in-use':
      return 'An account already exists with this email address. Try signing in instead or reset your password.';
    case 'auth/invalid-email':
      return 'Enter a valid email address.';
    case 'auth/weak-password':
      return 'Choose a stronger password (at least 6 characters).';
    case 'auth/invalid-credential':
    case 'auth/user-not-found':
    case 'auth/wrong-password':
      return 'Incorrect email or password. Double-check your details and try again.';
    case 'auth/user-disabled':
      return 'This account has been disabled. Contact support for help.';
    case 'auth/too-many-requests':
      return 'Too many attempts. Wait a few minutes and try again.';
    case 'auth/network-request-failed':
      return 'Network error. Check your internet connection and try again.';
    default:
      return error instanceof Error ? error.message : fallback;
  }
}

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [firebaseUser, setFirebaseUser] = useState<User | null>(null);
  const [emailVerified, setEmailVerified] = useState(false);
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [authReady, setAuthReady] = useState(false);

  const isAdmin =
    emailVerified &&
    (firebaseUser?.email?.toLowerCase() === APP_CONFIG.bootstrapAdminEmail.toLowerCase() ||
      profile?.role === 'admin');

  const emailUnverified = Boolean(firebaseUser && !emailVerified);

  const syncPublicProfile = useCallback(async (u: UserProfile) => {
    if (!u.category || !auth.currentUser?.emailVerified) return;
    const institution =
      u.category === 'jamb'
        ? u.jamb?.preferredInstitution || ''
        : u.university?.institution || '';
    const courseOfStudy =
      u.category === 'jamb'
        ? u.jamb?.intendedCourse || ''
        : u.university?.courseOfStudy || '';
    const examYearOrLevel =
      u.category === 'jamb'
        ? String(u.jamb?.examYear || new Date().getFullYear())
        : u.university?.academicLevel || '';
    const studyInterests =
      u.category === 'jamb'
        ? (u.jamb?.subjects || []).slice(0, 10)
        : [u.university?.department, u.university?.faculty].filter(Boolean) as string[];
    const availableHoursPerDay =
      u.category === 'jamb'
        ? u.jamb?.availableHoursPerDay || 3
        : u.university?.availableHoursPerDay || 3;

    const path = `publicProfiles/${u.uid}`;
    try {
      await setDoc(
        doc(db, 'publicProfiles', u.uid),
        {
          uid: u.uid,
          displayName: clampString(u.displayName || 'Student', 80),
          category: u.category,
          institution: clampString(institution, 140),
          courseOfStudy: clampString(courseOfStudy, 140),
          examYearOrLevel: clampString(examYearOrLevel, 40),
          studyInterests: studyInterests.slice(0, 12).map((s) => clampString(s, 60)),
          availableHoursPerDay: Number(availableHoursPerDay) || 3,
          discoverable: Boolean(u.privacy?.discoverableForPartners),
          showOnLeaderboards: Boolean(u.privacy?.showOnLeaderboards),
          streakDays: Math.max(0, Math.floor(u.streakDays || 0)),
          totalStudyMinutes: Math.max(0, Math.floor(u.totalStudyMinutes || 0)),
          updatedAt: serverTimestamp(),
        },
        { merge: false }
      );
    } catch (error) {
      handleFirestoreError(error, OperationType.WRITE, path);
    }
  }, []);

  const loadOrBootstrapProfile = useCallback(async (user: User) => {
    const userPath = `users/${user.uid}`;
    try {
      const ref = doc(db, 'users', user.uid);
      const snap = await getDoc(ref);
      if (snap.exists()) {
        setProfile(snap.data() as UserProfile);
        return;
      }
      if (!user.emailVerified) {
        // Defer Firestore profile creation until email is verified per security rules
        setProfile(null);
        return;
      }
      const isBootstrapAdmin =
        user.email?.toLowerCase() === APP_CONFIG.bootstrapAdminEmail.toLowerCase();
      const newProfile: UserProfile = {
        uid: user.uid,
        displayName: clampString(user.displayName || user.email?.split('@')[0] || 'Student', 80),
        email: clampString(user.email || '', 254),
        category: null,
        role: isBootstrapAdmin ? 'admin' : 'student',
        plan: 'free',
        onboardingComplete: false,
        jamb: null,
        university: null,
        privacy: DEFAULT_PRIVACY,
        streakDays: 0,
        longestStreak: 0,
        lastCheckinDate: '',
        totalStudyMinutes: 0,
      };
      await setDoc(ref, {
        ...newProfile,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      setProfile(newProfile);
    } catch (error) {
      handleFirestoreError(error, OperationType.GET, userPath);
    }
  }, []);

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (user) => {
      setFirebaseUser(user);
      setEmailVerified(Boolean(user?.emailVerified));
      if (user) {
        try {
          await loadOrBootstrapProfile(user);
        } catch (err) {
          console.error('Failed to load profile:', err);
        }
      } else {
        setProfile(null);
      }
      setAuthReady(true);
    });
    return unsubscribe;
  }, [loadOrBootstrapProfile]);

  const signInGoogle = async () => {
    await signInWithPopup(auth, googleProvider);
  };

  const signInEmail = async (email: string, password: string) => {
    try {
      await signInWithEmailAndPassword(auth, email.trim(), password);
    } catch (error: unknown) {
      throw new Error(getFriendlyAuthError(error, 'Sign-in failed. Please try again.'));
    }
  };

  const registerEmail = async (name: string, email: string, password: string) => {
    try {
      const cred = await createUserWithEmailAndPassword(auth, email.trim(), password);
      if (name.trim()) {
        await updateProfile(cred.user, { displayName: clampString(name, 80) });
      }
      await sendEmailVerification(cred.user);
    } catch (error: unknown) {
      throw new Error(getFriendlyAuthError(error, 'Registration failed. Please try again.'));
    }
  };

  const resetPassword = async (email: string) => {
    try {
      await sendPasswordResetEmail(auth, email.trim());
    } catch (error: unknown) {
      throw new Error(getFriendlyAuthError(error, 'Could not send password reset email.'));
    }
  };

  const resendVerification = async () => {
    if (!auth.currentUser) return;
    try {
      await sendEmailVerification(auth.currentUser);
    } catch (error: unknown) {
      throw new Error(getFriendlyAuthError(error, 'Could not resend verification email.'));
    }
  };

  const refreshVerificationStatus = async (): Promise<boolean> => {
    if (!auth.currentUser) return false;
    await reload(auth.currentUser);
    const updated = auth.currentUser;
    if (updated.emailVerified) {
      // Force refresh ID token so Firestore security rules immediately see email_verified: true
      await updated.getIdToken(true);
      setFirebaseUser(updated);
      setEmailVerified(true);
      await loadOrBootstrapProfile(updated);
      return true;
    }
    setEmailVerified(false);
    return false;
  };

  const logout = async () => {
    await signOut(auth);
    setEmailVerified(false);
    setProfile(null);
  };

  const saveProfileUpdate = async (patch: Partial<UserProfile>) => {
    const uid = auth.currentUser?.uid;
    if (!uid) return;
    const ref = doc(db, 'users', uid);
    const allowedPatch: Record<string, unknown> = { updatedAt: serverTimestamp() };
    const allowedKeys: (keyof UserProfile)[] = [
      'displayName',
      'category',
      'onboardingComplete',
      'jamb',
      'university',
      'privacy',
      'streakDays',
      'longestStreak',
      'lastCheckinDate',
      'totalStudyMinutes',
    ];
    for (const k of allowedKeys) {
      if (k in patch) {
        allowedPatch[k] = patch[k];
      }
    }
    try {
      await updateDoc(ref, allowedPatch);
      const nextProfile: UserProfile = {
        ...(profile as UserProfile),
        ...patch,
      };
      setProfile(nextProfile);
      if (nextProfile.category && nextProfile.onboardingComplete) {
        await syncPublicProfile(nextProfile);
      }
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, `users/${uid}`);
    }
  };

  const refreshProfile = async () => {
    if (auth.currentUser) {
      await loadOrBootstrapProfile(auth.currentUser);
    }
  };

  const deleteAccount = async () => {
    const user = auth.currentUser;
    if (!user) return;
    try {
      await deleteDoc(doc(db, 'publicProfiles', user.uid)).catch(() => undefined);
      await deleteDoc(doc(db, 'users', user.uid));
      await deleteUser(user);
      setProfile(null);
    } catch (error) {
      handleFirestoreError(error, OperationType.DELETE, `users/${user.uid}`);
    }
  };

  return (
    <AuthContext.Provider
      value={{
        firebaseUser,
        profile,
        authReady,
        isAdmin,
        emailUnverified,
        signInGoogle,
        signInEmail,
        registerEmail,
        resetPassword,
        resendVerification,
        refreshVerificationStatus,
        logout,
        saveProfileUpdate,
        syncPublicProfile,
        deleteAccount,
        refreshProfile,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used inside AuthProvider');
  return ctx;
}
