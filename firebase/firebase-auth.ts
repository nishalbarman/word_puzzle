// src/services/firebase/auth.ts - Firebase Authentication Service

import {
  deleteUser,
  EmailAuthProvider,
  signInAnonymously as firebaseSignInAnonymously,
  User as FirebaseUser,
  linkWithCredential,
  onAuthStateChanged,
  signInWithCredential,
} from "@react-native-firebase/auth";
import { GoogleSignin } from "@react-native-google-signin/google-signin";
import { User } from "../../utils/types";
import { auth } from "./config";

class AuthService {
  private authStateListener: (() => void) | null = null;

  constructor() {
    this.initializeGoogleSignIn();
  }

  private initializeGoogleSignIn() {
    GoogleSignin.configure({
      webClientId: "your-web-client-id.googleusercontent.com", // Replace with your web client ID
      offlineAccess: true,
    });
  }

  private mapFirebaseUserToUser(firebaseUser: FirebaseUser): User {
    return {
      id: firebaseUser.uid,
      email: firebaseUser.email || undefined,
      displayName: firebaseUser.displayName || undefined,
      avatar: firebaseUser.photoURL || undefined,
      isAnonymous: firebaseUser.isAnonymous,
      createdAt: firebaseUser.metadata.creationTime
        ? new Date(firebaseUser.metadata.creationTime)
        : Date.now(),
      lastLoginAt: firebaseUser.metadata.lastSignInTime
        ? new Date(firebaseUser.metadata.lastSignInTime)
        : Date.now(),
    };
  }

  async getCurrentUser(): Promise<User | null> {
    return new Promise((resolve) => {
      const unsubscribe = onAuthStateChanged(auth, (user) => {
        unsubscribe();
        if (user) {
          resolve(this.mapFirebaseUserToUser(user));
        } else {
          resolve(null);
        }
      });
    });
  }

  onAuthStateChanged(callback: (user: User | null) => void): () => void {
    return onAuthStateChanged(auth, (firebaseUser) => {
      if (firebaseUser) {
        callback(this.mapFirebaseUserToUser(firebaseUser));
      } else {
        callback(null);
      }
    });
  }

  async signInAnonymously(): Promise<User> {
    try {
      const result = await firebaseSignInAnonymously(auth);
      if (!result.user) {
        throw new Error("Failed to create anonymous user");
      }

      return this.mapFirebaseUserToUser(result.user);
    } catch (error: any) {
      console.error("Anonymous sign in error:", error);
      throw new Error(error.message || "Failed to sign in anonymously");
    }
  }

  async signInWithGoogle(): Promise<User> {
    try {
      // Check if your device supports Google Play
      await GoogleSignin.hasPlayServices({
        showPlayServicesUpdateDialog: true,
      });

      // Get the users ID token
      const { idToken } = await GoogleSignin.signIn();

      // Create a Google credential with the token
      const googleCredential = auth.GoogleAuthProvider.credential(idToken);

      // Sign-in the user with the credential
      const result = await signInWithCredential(auth, googleCredential);

      if (!result.user) {
        throw new Error("Failed to sign in with Google");
      }

      return this.mapFirebaseUserToUser(result.user);
    } catch (error: any) {
      console.error("Google sign in error:", error);

      if (error.code === "auth/account-exists-with-different-credential") {
        throw new Error(
          "An account already exists with the same email address but different sign-in credentials."
        );
      }

      throw new Error(error.message || "Failed to sign in with Google");
    }
  }

  async upgradeAnonymousAccount(
    email: string,
    password: string
  ): Promise<User> {
    try {
      const currentUser = auth.currentUser;

      if (!currentUser || !currentUser.isAnonymous) {
        throw new Error("No anonymous user to upgrade");
      }

      // Create email credential
      const credential = EmailAuthProvider.credential(email, password);

      // Link the anonymous account with the email/password credential
      const result = await linkWithCredential(currentUser, credential);

      if (!result.user) {
        throw new Error("Failed to upgrade anonymous account");
      }

      return this.mapFirebaseUserToUser(result.user);
    } catch (error: any) {
      console.error("Account upgrade error:", error);

      if (error.code === "auth/credential-already-in-use") {
        throw new Error(
          "This email is already associated with another account."
        );
      } else if (error.code === "auth/email-already-in-use") {
        throw new Error(
          "The email address is already in use by another account."
        );
      } else if (error.code === "auth/invalid-email") {
        throw new Error("The email address is not valid.");
      } else if (error.code === "auth/weak-password") {
        throw new Error("The password is too weak.");
      }

      throw new Error(error.message || "Failed to upgrade account");
    }
  }

  async linkWithGoogle(): Promise<User> {
    try {
      const currentUser = auth.currentUser;

      if (!currentUser) {
        throw new Error("No user signed in");
      }

      // Get Google credentials
      await GoogleSignin.hasPlayServices({
        showPlayServicesUpdateDialog: true,
      });
      const { idToken } = await GoogleSignin.signIn();
      const googleCredential = auth.GoogleAuthProvider.credential(idToken);

      // Link with Google
      const result = await linkWithCredential(currentUser, googleCredential);

      if (!result.user) {
        throw new Error("Failed to link with Google");
      }

      return this.mapFirebaseUserToUser(result.user);
    } catch (error: any) {
      console.error("Link with Google error:", error);

      if (error.code === "auth/credential-already-in-use") {
        throw new Error(
          "This Google account is already linked to another user."
        );
      }

      throw new Error(error.message || "Failed to link with Google");
    }
  }

  async signOut(): Promise<void> {
    try {
      // Sign out from Google if signed in
      if (await GoogleSignin.isSignedIn()) {
        await GoogleSignin.signOut();
      }

      // Sign out from Firebase
      await auth.signOut();
    } catch (error: any) {
      console.error("Sign out error:", error);
      throw new Error(error.message || "Failed to sign out");
    }
  }

  async deleteAccount(): Promise<void> {
    try {
      const currentUser = auth.currentUser;

      if (!currentUser) {
        throw new Error("No user signed in");
      }

      await deleteUser(currentUser);
    } catch (error: any) {
      console.error("Delete account error:", error);

      if (error.code === "auth/requires-recent-login") {
        throw new Error(
          "This operation requires recent authentication. Please sign in again."
        );
      }

      throw new Error(error.message || "Failed to delete account");
    }
  }

  async reauthenticate(password?: string): Promise<void> {
    try {
      const currentUser = auth.currentUser;

      if (!currentUser) {
        throw new Error("No user signed in");
      }

      if (currentUser.isAnonymous) {
        // Anonymous users don't need reauthentication
        return;
      }

      // For email/password users
      if (currentUser.email && password) {
        const credential = EmailAuthProvider.credential(
          currentUser.email,
          password
        );
        await reauthenticateWithCredential(currentUser, credential);
        return;
      }

      // For Google users, re-sign in with Google
      const providerIds = currentUser.providerData.map((p) => p.providerId);
      if (providerIds.includes("google.com")) {
        await GoogleSignin.hasPlayServices({
          showPlayServicesUpdateDialog: true,
        });
        const { idToken } = await GoogleSignin.signIn();
        const googleCredential = auth.GoogleAuthProvider.credential(idToken);
        await reauthenticateWithCredential(currentUser, googleCredential);
        return;
      }

      throw new Error("Unable to reauthenticate user");
    } catch (error: any) {
      console.error("Reauthentication error:", error);
      throw new Error(error.message || "Failed to reauthenticate");
    }
  }
}

// Import reauthenticateWithCredential
import { reauthenticateWithCredential } from "@react-native-firebase/auth";

export const authService = new AuthService();
