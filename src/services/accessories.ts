import { collection, addDoc, doc, updateDoc, getDocs, query, where, Timestamp, getDoc, deleteDoc } from 'firebase/firestore';
import { db } from '../app/firebase';
import type { Accessory } from '../shared/types';
import { logAction } from './logs';

export const getAccessories = async () => {
  const snapshot = await getDocs(collection(db, 'accessories'));
  // Excluir accesorios marcados como 'lost' para que desaparezcan del listado
  return snapshot.docs
    .map(doc => ({ id: doc.id, ...(doc.data() as any) }))
    .filter((d) => (d.status || 'active') !== 'lost')
    .map((d) => ({
      ...d,
      purchaseDate: d.purchaseDate ? (d.purchaseDate as Timestamp).toDate() : undefined,
      installDate: d.installDate ? (d.installDate as Timestamp).toDate() : undefined,
      removalDate: d.removalDate ? (d.removalDate as Timestamp).toDate() : undefined,
      warrantyUntil: d.warrantyUntil ? (d.warrantyUntil as Timestamp).toDate() : undefined,
    } as Accessory));
};

export const addAccessory = async (
  data: Omit<Accessory, 'id'>,
  userId: string,
  userEmail: string
) => {
  const docRef = await addDoc(collection(db, 'accessories'), {
    ...data,
    createdAt: new Date(),
    updatedAt: new Date(),
  });

  await logAction(
    { uid: userId, email: userEmail, role: '', displayName: '' },
    'ACCESSORY_ADD',
    `Añadió el accesorio ${data.name} (${data.type})`,
    data.pcId
  );

  return docRef.id;
};

export const updateAccessory = async (
  id: string,
  data: Partial<Accessory>,
  userId: string,
  userEmail: string
) => {
  const docRef = doc(db, 'accessories', id);
  await updateDoc(docRef, {
    ...data,
    updatedAt: new Date(),
  });

  await logAction(
    { uid: userId, email: userEmail, role: '', displayName: '' },
    'ACCESSORY_EDIT',
    `Actualizó el accesorio ${data.name || id}`,
    data.pcId
  );
};

export const removeAccessory = async (
  id: string,
  accessoryName: string,
  userId: string,
  userEmail: string,
  pcId?: string
) => {
  const docRef = doc(db, 'accessories', id);
  const snapshot = await getDoc(docRef);
  if (!snapshot.exists()) {
    throw new Error('Accesorio no encontrado');
  }

  const data = snapshot.data() as any;

  // Copiar el documento a una colección de eliminados para auditoría
  await addDoc(collection(db, 'accessories_deleted'), {
    originalId: id,
    deletedAt: new Date(),
    deletedBy: { uid: userId, email: userEmail },
    ...data,
  });

  // Eliminar el documento original
  await deleteDoc(docRef);

  await logAction(
    { uid: userId, email: userEmail, role: '', displayName: '' },
    'ACCESSORY_REMOVE',
    `Eliminó el accesorio ${accessoryName}`,
    pcId
  );
};

export const getAccessoriesByPc = async (pcId: string) => {
  const q = query(
    collection(db, 'accessories'),
    where('pcId', '==', pcId),
    where('status', '==', 'active')
  );
  
  const snapshot = await getDocs(q);
  return snapshot.docs.map(doc => ({
    id: doc.id,
    ...doc.data()
  })) as Accessory[];
};

export const getSpareAccessories = async () => {
  const q = query(
    collection(db, 'accessories'),
    where('status', '==', 'spare')
  );
  
  const snapshot = await getDocs(q);
  return snapshot.docs.map(doc => ({
    id: doc.id,
    ...doc.data()
  })) as Accessory[];
};

// --- Deleted accessories (audit) ---
export const getDeletedAccessories = async () => {
  const snapshot = await getDocs(collection(db, 'accessories_deleted'));
  return snapshot.docs.map((d) => ({ id: d.id, ...(d.data() as any) }));
};

export const restoreDeletedAccessory = async (deletedId: string, userId: string, userEmail: string) => {
  const delRef = doc(db, 'accessories_deleted', deletedId);
  const snap = await getDoc(delRef);
  if (!snap.exists()) throw new Error('Registro eliminado no encontrado');
  const data = snap.data() as any;

  // Remove audit fields
  const { originalId, deletedAt, deletedBy, ...rest } = data;

  const newDocRef = await addDoc(collection(db, 'accessories'), {
    ...rest,
    createdAt: new Date(),
    updatedAt: new Date(),
  });

  // Remove deleted record
  await deleteDoc(delRef);

  await logAction(
    { uid: userId, email: userEmail, role: '', displayName: '' },
    'ACCESSORY_ADD',
    `Restauró el accesorio ${rest.name}`,
    rest.pcId
  );

  return newDocRef.id;
};

export const permanentlyDeleteAccessory = async (deletedId: string, userId: string, userEmail: string) => {
  const delRef = doc(db, 'accessories_deleted', deletedId);
  const snap = await getDoc(delRef);
  if (!snap.exists()) throw new Error('Registro eliminado no encontrado');
  const data = snap.data() as any;

  await deleteDoc(delRef);

  await logAction(
    { uid: userId, email: userEmail, role: '', displayName: '' },
    'ACCESSORY_REMOVE',
    `Eliminó permanentemente registro de accesorio ${data.name || deletedId}`,
    data.pcId
  );
};