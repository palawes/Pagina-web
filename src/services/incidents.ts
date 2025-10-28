import { 
  collection, 
  query, 
  getDocs, 
  addDoc, 
  updateDoc, 
  doc, 
  orderBy, 
  getDoc,
  arrayUnion,
  arrayRemove
} from 'firebase/firestore';
import { db } from '../app/firebase';
import type { 
  Incident, 
  IncidentAttachment,
  IncidentComment,
  IncidentChange
} from '../shared/types';
import { uploadToDrive } from './driveService';

// Colección de incidencias en Firestore
// Nota: las incidencias se almacenan como subcolecciones en `pcs/{pcId}/incidents`

// Crear una nueva incidencia en la subcolección del PC
export const createIncident = async (incident: Omit<Incident, 'id' | 'createdAt' | 'updatedAt'>) => {
  try {
    if (!incident.pcId) throw new Error('pcId is required to create incident in PC subcollection');
    const incidentsRef = collection(db, `pcs/${incident.pcId}/incidents`);
    
    // Valores por defecto para nuevos campos
    const incidentWithDefaults = {
      ...incident,
      category: incident.category || 'other',
      type: incident.type || 'error',
      tags: incident.tags || [],
      meToo: incident.meToo || [],
      comments: [],
      changes: [],
      createdAt: new Date(),
      updatedAt: new Date()
    };
    
    const docRef = await addDoc(incidentsRef, incidentWithDefaults);

    return {
      id: docRef.id,
      ...incident,
      createdAt: new Date(),
      updatedAt: new Date()
    };
  } catch (error) {
    console.error('Error al crear la incidencia:', error);
    throw new Error('Error al crear la incidencia');
  }
};

// Obtener incidencias de un PC específico
export const getPcIncidents = async (pcId: string): Promise<Incident[]> => {
  try {
    // Usar la subcolección de incidencias dentro del PC
    const incidentsRef = collection(db, `pcs/${pcId}/incidents`);
    const q = query(incidentsRef, orderBy('createdAt', 'desc'));

    const querySnapshot = await getDocs(q);
    return querySnapshot.docs.map(doc => ({
      id: doc.id,
      ...doc.data(),
      pcId // añadir el pcId ya que no está en el documento
    } as Incident));
  } catch (error) {
    console.error('Error al obtener las incidencias:', error);
    throw new Error('Error al obtener las incidencias');
  }
};

// Actualizar una incidencia
export const updateIncident = async (
  pcId: string,
  incidentId: string,
  updates: Partial<Incident>
): Promise<void> => {
  try {
    const incidentRef = doc(db, `pcs/${pcId}/incidents`, incidentId);
    await updateDoc(incidentRef, {
      ...updates,
      updatedAt: new Date()
    });
  } catch (error) {
    console.error('Error al actualizar la incidencia:', error);
    throw new Error('Error al actualizar la incidencia');
  }
};

// Marcar una incidencia como resuelta
export const resolveIncident = async (
  pcId: string,
  incidentId: string,
  resolutionNotes: string,
  resolvedBy: string
): Promise<void> => {
  try {
    const incidentRef = doc(db, `pcs/${pcId}/incidents`, incidentId);
    await updateDoc(incidentRef, {
      status: 'resolved',
      resolutionNotes,
      resolvedBy,
      resolvedAt: new Date(),
      updatedAt: new Date()
    });
  } catch (error) {
    console.error('Error al resolver la incidencia:', error);
    throw new Error('Error al resolver la incidencia');
  }
};

// Añadir un adjunto a una incidencia
export const addIncidentAttachment = async (
  incidentId: string,
  file: File,
  pcId: string
): Promise<{ fileId: string; fileUrl: string }> => {
  try {
    // 1. Subir archivo a Google Drive usando como nombre el ID de la incidencia
    const { fileId, fileUrl } = await uploadToDrive(file, pcId, incidentId);

    // 2. Actualizar el documento de la incidencia para añadir imageUrl y driveFileId
    const incidentRef = doc(db, `pcs/${pcId}/incidents`, incidentId);
    await updateDoc(incidentRef, {
      imageUrl: fileUrl,
      driveFileId: fileId,
      updatedAt: new Date()
    });

    // 3. Devolver info básica
    return { fileId, fileUrl };
  } catch (error) {
    console.error('Error al añadir el adjunto:', error);
    throw new Error('Error al añadir el adjunto');
  }
};

// Añadir un comentario a una incidencia
export const addIncidentComment = async (
  pcId: string,
  incidentId: string,
  content: string,
  user: { uid: string; displayName?: string }
): Promise<void> => {
  try {
    const incidentRef = doc(db, `pcs/${pcId}/incidents`, incidentId);
    const comment: IncidentComment = {
      id: crypto.randomUUID(),
      incidentId,
      content,
      createdBy: user.uid,
      createdByName: user.displayName,
      createdAt: new Date()
    };

    await updateDoc(incidentRef, {
      comments: arrayUnion(comment),
      updatedAt: new Date()
    });
  } catch (error) {
    console.error('Error al añadir comentario:', error);
    throw new Error('Error al añadir comentario');
  }
};

// Registrar un cambio en la incidencia
export const logIncidentChange = async (
  pcId: string,
  incidentId: string,
  field: IncidentChange['field'],
  oldValue: string,
  newValue: string,
  user: { uid: string; displayName?: string }
): Promise<void> => {
  try {
    const incidentRef = doc(db, `pcs/${pcId}/incidents`, incidentId);
    const change: IncidentChange = {
      id: crypto.randomUUID(),
      incidentId,
      field,
      oldValue,
      newValue,
      changedBy: user.uid,
      changedByName: user.displayName,
      changedAt: new Date()
    };

    await updateDoc(incidentRef, {
      changes: arrayUnion(change),
      updatedAt: new Date()
    });
  } catch (error) {
    console.error('Error al registrar cambio:', error);
    throw new Error('Error al registrar cambio');
  }
};

// Marcar "me too" en una incidencia
export const toggleMeToo = async (
  pcId: string,
  incidentId: string,
  userId: string
): Promise<void> => {
  try {
    const incidentRef = doc(db, `pcs/${pcId}/incidents`, incidentId);
    const incidentDoc = await getDoc(incidentRef);
    const incident = incidentDoc.data() as Incident;
    
    const meToo = incident.meToo || [];
    const hasMarked = meToo.includes(userId);
    
    await updateDoc(incidentRef, {
      meToo: hasMarked ? arrayRemove(userId) : arrayUnion(userId),
      updatedAt: new Date()
    });
  } catch (error) {
    console.error('Error al actualizar me too:', error);
    throw new Error('Error al actualizar me too');
  }
};

// Relacionar incidencias
export const linkIncidents = async (
  pcId: string,
  incidentId: string,
  relatedId: string
): Promise<void> => {
  try {
    const incidentRef = doc(db, `pcs/${pcId}/incidents`, incidentId);
    await updateDoc(incidentRef, {
      relatedIncidents: arrayUnion(relatedId),
      updatedAt: new Date()
    });
  } catch (error) {
    console.error('Error al relacionar incidencias:', error);
    throw new Error('Error al relacionar incidencias');
  }
};

// Obtener adjuntos de una incidencia (si existen en el propio documento)
export const getIncidentAttachments = async (pcId: string, incidentId: string): Promise<IncidentAttachment[]> => {
  try {
    const incidentRef = doc(db, `pcs/${pcId}/incidents`, incidentId);
    const snap = await getDoc(incidentRef);
    const data = snap.data();
    if (!data) return [];
    return (data.attachments || []) as IncidentAttachment[];
  } catch (error) {
    console.error('Error al obtener los adjuntos:', error);
    throw new Error('Error al obtener los adjuntos');
  }
};