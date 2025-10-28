import { addDoc, collection } from 'firebase/firestore';
import { db } from '../app/firebase';
import type { ActionType } from '../shared/types';

interface LogUser {
  uid: string;
  email: string;
  displayName: string;
  role: string;
}

export const logAction = async (
  user: LogUser,
  action: ActionType,
  details: string,
  pcId?: string,
  pcTag?: string
) => {
  try {
    const actionData: Record<string, any> = {
      userId: user.uid,
      userEmail: user.email,
      action,
      details,
      timestamp: new Date(),
    };

    // Solo añadir pcId y pcTag si tienen valor
    if (pcId) actionData.pcId = pcId;
    if (pcTag) actionData.pcTag = pcTag;

    await addDoc(collection(db, 'actions_log'), actionData);
  } catch (error) {
    console.error('Error al registrar acción:', error);
  }
};