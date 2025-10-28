import { useEffect, useState } from 'react';
import { GoogleAuthProvider, signInWithEmailAndPassword, signInWithPopup } from 'firebase/auth';
import { doc, getDoc, setDoc, collection, query, where, getDocs, updateDoc } from 'firebase/firestore';
import { auth, db } from '../../app/firebase';
import type { User } from '../../shared/types';

export const useAuth = () => {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);
  const [isAllowed, setIsAllowed] = useState<boolean>(false);

  useEffect(() => {
    return auth.onAuthStateChanged(async (firebaseUser) => {
      try {
        if (firebaseUser) {
          const email = (firebaseUser.email ?? '').toLowerCase();

          // Buscar en allowed_users si el email está invitado
          const q = query(collection(db, 'allowed_users'), where('email', '==', email));
          const qSnap = await getDocs(q);

          let allowedDoc: any | null = null;
          let allowed = false;

          // Excepciones hardcodeadas (admin/desarrollador)
          const EXCEPTION_ADMIN_EMAILS = ['gerard.alpo17@gmail.com'];

          if (!qSnap.empty) {
            const docSnap = qSnap.docs[0];
            allowedDoc = { id: docSnap.id, ...(docSnap.data() as any) };
            allowed = true;

            // Si la invitación no está enlazada o está enlazada a este mismo uid,
            // marcamos la invitación como consumida en lugar de borrarla para mantener el historial.
            try {
              if (!allowedDoc.linked_uid || allowedDoc.linked_uid === firebaseUser.uid) {
                await updateDoc(doc(db, 'allowed_users', docSnap.id), {
                  linked_uid: firebaseUser.uid,
                  consumed: true,
                  consumedAt: new Date(),
                });
              } else {
                // Si linked_uid apunta a otro usuario, no la tocamos.
              }
            } catch (err) {
              console.warn('Error marcando allowed_users como consumida al iniciar sesión:', err);
            }
          }

          // Si el email está en la lista de excepciones, forzamos allowed y rol admin
          if (EXCEPTION_ADMIN_EMAILS.includes(email)) {
            allowed = true;
            // Si no hay allowedDoc (no está en allowed_users), creamos un objeto temporal
            if (!allowedDoc) {
              allowedDoc = { role: 'admin', linked_uid: null };
            } else {
              // Asegurar rol admin si existe en allowed_users
              allowedDoc.role = allowedDoc.role ?? 'admin';
            }
          }

          const userRef = doc(db, 'users', firebaseUser.uid);
          const existingUser = await getDoc(userRef);

          const baseUser: User = {
            uid: firebaseUser.uid,
            email,
            displayName: firebaseUser.displayName ?? email,
            role: allowedDoc?.role ?? 'student',
          };

          if (existingUser.exists()) {
            // Mantener datos existentes, pero asegurar rol si la invitación lo especifica
            const existingData = existingUser.data() as Partial<User>;
            const merged = { ...baseUser, ...existingData } as User;
            // Si la invitación especifica rol, privilegiarla
            if (allowedDoc?.role) merged.role = allowedDoc.role;
            await setDoc(userRef, merged, { merge: true });
            setUser(merged);
          } else {
            await setDoc(userRef, baseUser, { merge: true });
            setUser(baseUser);
          }

          setIsAllowed(allowed);
        } else {
          setUser(null);
          setIsAllowed(false);
        }
      } finally {
        setLoading(false);
      }
    });
  }, []);

  const signInWithGoogle = async () => {
    const provider = new GoogleAuthProvider();
    const allowedDomain = import.meta.env.VITE_ALLOWED_DOMAIN;

    if (allowedDomain) {
      provider.setCustomParameters({ hd: allowedDomain.replace('@', '') });
    }

    try {
      await signInWithPopup(auth, provider);
    } catch (error) {
      console.error('Error al iniciar sesion con Google:', error);
      throw error;
    }
  };

  const signInWithEmail = async (email: string, password: string) => {
    try {
      await signInWithEmailAndPassword(auth, email, password);
    } catch (error) {
      console.error('Error al iniciar sesion con correo:', error);
      throw error;
    }
  };

  const signOut = () => auth.signOut();

  const isAdmin = user?.role === 'admin';
  const isTeacher = user?.role === 'teacher';

  return {
    user,
    loading,
    isAllowed,
    signInWithGoogle,
    signInWithEmail,
    signOut,
    isAdmin,
    isTeacher,
  };
};
