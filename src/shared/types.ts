// Roles de usuario
export type UserRole = 'admin' | 'teacher' | 'intern' | 'student';

// Usuario
export interface User {
  uid: string;
  email: string;
  displayName: string;
  role: UserRole;
}

// Estado de PC
export type PcStatus = 'ok' | 'maintenance' | 'down';

// PC
export interface Pc {
  id: string;
  tag: string;
  status: PcStatus;
  location: string;
  owner: string;
  cpu: string;
  gpu?: string;
  ram_gb: number;
  storage_capacity_gb: number;
  storage_type: string;
  brand_model: string;
  qrPath?: string;
  createdAt?: Date | null;
  updatedAt?: Date | null;
}

// Especificaciones de PC
export interface PcSpecs {
  cpu: string;
  ram: string;
  storage: string;
  gpu?: string;
  os: string;
  model: string;
}

// Tipos de componentes
export type ComponentType = 
  | 'cpu' 
  | 'gpu' 
  | 'ram' 
  | 'storage' 
  | 'motherboard' 
  | 'psu' 
  | 'case' 
  | 'cooling' 
  | 'peripheral'
  | 'other';

// Componente (estructura mínima para compatibilidad)
export interface Component {
  id: string;
  type: ComponentType;
  name: string;
  serialNumber?: string | null;
  pcId?: string | undefined;
  specs?: Record<string, string>;
  price?: number | null;
  vendor?: string | null;
  // Estado y fechas opcionales
  status?: 'active' | 'replaced' | 'removed' | 'spare' | string;
  purchaseDate?: Date | null;
  installDate?: Date | null;
  warrantyUntil?: Date | null;
  notes?: string | null;
  createdAt?: Date | null;
  updatedAt?: Date | null;
}

// Nuevos tipos para accesorios (cables, adaptadores, conversores, cargadores...)
export type AccessoryType =
  | 'cable'
  | 'adapter'
  | 'converter'
  | 'charger'
  | 'accessory_generic';

// Unión completa incluyendo componentes y accesorios
export type ComponentOrAccessoryType = ComponentType | AccessoryType;

// Estado de accesorio
export type AccessoryStatus = 'active' | 'spare' | 'broken' | 'lost';

// Accesorio
export interface Accessory {
  id: string;
  type: AccessoryType;
  name: string;
  quantity: number;
  serialNumber?: string | null;
  purchaseDate?: Date | null;
  installDate?: Date | null;
  removalDate?: Date | null;
  status: AccessoryStatus;
  specs: Record<string, string>;
  pcId?: string;
  notes?: string;
  price?: number;
  vendor?: string;
  warrantyUntil?: Date | null;
}

// Actualizacion
export interface Upgrade {
  id: string;
  type: string;
  description: string;
  date?: Date | null;
  performedBy: string;
}

// Registro de acciones
// Registro de acciones
export type ActionType = 
  | 'status_change'      // Cambio de estado de PC
  | 'component_add'      // Añadir componente (obsoleto)
  | 'component_remove'   // Quitar componente (obsoleto)
  | 'component_edit'     // Editar componente (obsoleto)
  | 'COMPONENT_ADD'      // Añadir componente (obsoleto)
  | 'COMPONENT_REMOVE'   // Quitar componente (obsoleto)
  | 'COMPONENT_EDIT'     // Editar componente (obsoleto)
  | 'ACCESSORY_ADD'      // Añadir accesorio
  | 'ACCESSORY_REMOVE'   // Quitar accesorio
  | 'ACCESSORY_EDIT'     // Editar accesorio
  | 'upgrade'           // Actualización de PC
  | 'PC_CREATE'         // Crear nuevo PC
  | 'PC_EDIT'          // Editar PC existente
  | 'PC_DELETE'        // Eliminar PC
  | 'SCAN_VIEW'        // Ver PC por QR
  | 'SCAN_VIEW_IMAGE'  // Ver PC por imagen QR
  | 'QR_FALLBACK'      // Entrada manual de QR
  | 'QR_GENERATE'      // Generar nuevo QR
  | 'QR_SHARE'         // Compartir QR
  | 'EXPORT_QR_BULK'   // Exportar QRs en masa;
  | 'USER_INVITE'      // Invitación de usuario
  | 'USER_REVOKE'      // Revocación de usuario
  | 'ROLE_CHANGE'      // Cambio de rol de usuario
  | 'QR_SCAN'          // Escaneo de QR (acción de escáner)

export interface Action {
  id: string;
  type: ActionType;
  description: string;
  pcTag: string;
  performedBy: string;
  date: Date;
  newStatus?: PcStatus;
  previousStatus?: PcStatus;
}

// Estado de una incidencia
export type IncidentStatus = 'pending' | 'in_progress' | 'blocked' | 'resolved';

// Prioridad de una incidencia
export type IncidentPriority = 'low' | 'medium' | 'high';

// Categoría de incidencia
export type IncidentCategory = 'hardware' | 'software' | 'network' | 'peripherals' | 'other';

// Tipo de incidencia
export type IncidentType = 'error' | 'improvement' | 'request' | 'maintenance';

// Etiquetas predefinidas
export type IncidentTag = 'urgent' | 'needs-review' | 'waiting' | 'duplicate';

// Comentario en una incidencia
export interface IncidentComment {
  id: string;
  incidentId: string;
  content: string;
  createdBy: string;
  createdByName?: string;
  createdAt: Date;
}

// Cambio en el historial
export interface IncidentChange {
  id: string;
  incidentId: string;
  field: 'status' | 'priority' | 'category' | 'type' | 'tags';
  oldValue: string;
  newValue: string;
  changedBy: string;
  changedByName?: string;
  changedAt: Date;
}

// Incidencia
export interface Incident {
  id: string;
  pcId: string;
  title: string;
  description: string;
  status: IncidentStatus;
  priority: IncidentPriority;
  category: IncidentCategory;
  type: IncidentType;
  tags: IncidentTag[];
  estimatedTime?: number; // en minutos
  createdBy: string;
  reportedByName?: string;
  reportedByEmail?: string;
  createdAt: Date;
  updatedAt: Date;
  resolvedAt?: Date;
  resolvedBy?: string;
  resolutionNotes?: string;
  imageUrl?: string;
  driveFileId?: string;
  attachments?: IncidentAttachment[];
  comments?: IncidentComment[];
  changes?: IncidentChange[];
  relatedIncidents?: string[]; // IDs de incidencias relacionadas
  meToo: string[]; // UIDs de usuarios que tienen el mismo problema
};

// Adjuntos de la incidencia (fotos, documentos, etc.)
export interface IncidentAttachment {
  id: string;
  incidentId: string;
  fileId: string;  // ID en Google Drive
  fileUrl: string; // URL de Google Drive
  fileName: string;
  fileType: string;
  uploadedBy: string;
  uploadedAt: Date;
}
