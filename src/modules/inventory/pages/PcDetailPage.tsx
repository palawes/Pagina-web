import React, { useState } from 'react';
import {
  Add as AddIcon,
  Edit as EditIcon,
  History as HistoryIcon,
  QrCode2 as QrIcon,
  WarningAmber,
  ReportProblem as ReportProblemIcon,
} from '@mui/icons-material';
import {
  Alert,
  Box,
  Button,
  Chip,
  Divider,
  Paper,
  Skeleton,
  Stack,
  Tab,
  Tabs,
  Typography,
} from '@mui/material';
import type { ChipProps } from '@mui/material';
import { useQuery } from '@tanstack/react-query';
import { Timestamp, collection, doc, getDoc, getDocs } from 'firebase/firestore';
import { useParams } from 'react-router-dom';
import { db } from '../../../app/firebase';
import { useAuth } from '../../auth/useAuth';
import { PcFormDialog } from '../components/PcFormDialog';
import { QrViewerDialog } from '../components/QrViewerDialog';
import IncidentsList from '../components/IncidentsList';
import IncidentDialog from '../components/IncidentDialog';
import type { Pc, Component as PcComponent, Upgrade, IncidentPriority } from '../../../shared/types';
import { createIncident, addIncidentAttachment } from '../../../services/incidents';

type FirestorePc = Omit<Pc, 'createdAt' | 'updatedAt'> & {
  createdAt?: Timestamp | Date | null;
  updatedAt?: Timestamp | Date | null;
};

type FirestoreComponent = Omit<PcComponent, 'installDate'> & {
  installDate?: Timestamp | Date | null;
};

type FirestoreUpgrade = Omit<Upgrade, 'date'> & {
  date?: Timestamp | Date | null;
};

const statusColor = (status: Pc['status']): ChipProps['color'] => {
  switch (status) {
    case 'ok':
      return 'success';
    case 'maintenance':
      return 'warning';
    case 'down':
      return 'error';
    default:
      return 'default';
  }
};

const toDate = (value?: Timestamp | Date | null): Date | null => {
  if (!value) return null;
  if (value instanceof Timestamp) return value.toDate();
  return value as Date | null;
};

const PcDetailPage: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const { user } = useAuth();
  const canManage = user?.role === 'teacher' || user?.role === 'admin' || user?.role === 'intern';

  const [tabIndex, setTabIndex] = useState(0);
  const [isEditOpen, setIsEditOpen] = useState(false);
  const [isQrOpen, setIsQrOpen] = useState(false);
  const [isIncidentDialogOpen, setIsIncidentDialogOpen] = useState(false);

  const pcQuery = useQuery({
    queryKey: ['pc', id],
    queryFn: async () => {
      if (!id) return null;
      const snapshot = await getDoc(doc(db, 'pcs', id));
      if (!snapshot.exists()) return null;
      const data = snapshot.data() as FirestorePc;
      return {
        ...data,
        id: snapshot.id,
        createdAt: toDate(data.createdAt),
        updatedAt: toDate(data.updatedAt),
      } as Pc;
    },
  });

  const componentsQuery = useQuery({
    queryKey: ['pc-components', id],
    queryFn: async () => {
      if (!id) return [] as PcComponent[];
      const snapshot = await getDocs(collection(db, 'pcs', id, 'components'));
      return snapshot.docs.map((doc) => {
        const data = doc.data() as FirestoreComponent;
        return {
          ...data,
          id: doc.id,
          installDate: toDate(data.installDate),
        } as PcComponent;
      });
    },
    enabled: Boolean(id),
  });

  const upgradesQuery = useQuery({
    queryKey: ['pc-upgrades', id],
    queryFn: async () => {
      if (!id) return [] as Upgrade[];
      const snapshot = await getDocs(collection(db, 'pcs', id, 'upgrades'));
      return snapshot.docs.map((doc) => {
        const data = doc.data() as FirestoreUpgrade;
        return {
          ...data,
          id: doc.id,
          date: toDate(data.date),
        } as Upgrade;
      });
    },
    enabled: Boolean(id),
  });

  if (pcQuery.isLoading) {
    return (
      <Stack spacing={3}>
        <Skeleton variant="text" width="40%" height={40} />
        <Paper sx={{ p: 3 }}>
          <Skeleton variant="text" width="30%" height={32} />
          <Skeleton variant="text" width="50%" height={24} />
          <Skeleton variant="rectangular" height={180} sx={{ mt: 3, borderRadius: 2 }} />
        </Paper>
      </Stack>
    );
  }

  if (!pcQuery.data) {
    return (
      <Alert severity="warning" icon={<WarningAmber />}>
        No se encontró el equipo solicitado o no tienes permisos para verlo.
      </Alert>
    );
  }

  const pc = pcQuery.data;

  return (
    <Stack spacing={3}>
      <Box sx={{ display: 'flex', flexDirection: { xs: 'column', md: 'row' }, gap: 3, alignItems: { md: 'center' } }}>
        <Box sx={{ flexGrow: 1 }}>
          <Typography variant="h4" gutterBottom>
            Equipo {pc.tag}
          </Typography>
          <Stack direction="row" spacing={2} alignItems="center" sx={{ flexWrap: 'wrap' }}>
            <Chip label={pc.status.toUpperCase()} color={statusColor(pc.status)} />
            <Typography variant="body2" color="text.secondary">
              Ubicación: <strong>{pc.location}</strong>
            </Typography>
          </Stack>
        </Box>
        <Stack direction="row" spacing={1}>
          <Button variant="outlined" startIcon={<QrIcon />} onClick={() => setIsQrOpen(true)}>
            Ver QR
          </Button>
          {canManage && (
            <>
              <Button variant="contained" startIcon={<EditIcon />} onClick={() => setIsEditOpen(true)}>
                Editar equipo
              </Button>
              <Button variant="contained" color="warning" startIcon={<ReportProblemIcon />} onClick={() => setIsIncidentDialogOpen(true)}>
                Reportar Incidencia
              </Button>
            </>
          )}
        </Stack>
      </Box>

      <Paper sx={{ p: 3 }}>
        <Typography variant="h6" gutterBottom>
          Especificaciones técnicas
        </Typography>
        <Box
          sx={{
            display: 'grid',
            gridTemplateColumns: {
              xs: '1fr',
              sm: 'repeat(2, 1fr)',
              md: 'repeat(2, 1fr)',
            },
            gap: 2,
            mt: 2,
          }}
        >
          <Paper sx={{ p: 2, bgcolor: 'background.paper' }}>
            <Typography variant="subtitle2" color="text.secondary" gutterBottom>
              Procesador
            </Typography>
            <Typography variant="h6">{pc.cpu}</Typography>
          </Paper>

          <Paper sx={{ p: 2, bgcolor: 'background.paper' }}>
            <Typography variant="subtitle2" color="text.secondary" gutterBottom>
              Memoria RAM
            </Typography>
            <Typography variant="h6">{pc.ram_gb} GB</Typography>
          </Paper>

          <Paper sx={{ p: 2, bgcolor: 'background.paper' }}>
            <Typography variant="subtitle2" color="text.secondary" gutterBottom>
              Almacenamiento
            </Typography>
            <Typography variant="h6">{pc.storage_capacity_gb} GB {pc.storage_type}</Typography>
          </Paper>

          {pc.gpu && (
            <Paper sx={{ p: 2, bgcolor: 'background.paper' }}>
              <Typography variant="subtitle2" color="text.secondary" gutterBottom>
                Tarjeta Gráfica
              </Typography>
              <Typography variant="h6">{pc.gpu}</Typography>
            </Paper>
          )}

          <Paper sx={{ p: 2, bgcolor: 'background.paper' }}>
            <Typography variant="subtitle2" color="text.secondary" gutterBottom>
              Modelo
            </Typography>
            <Typography variant="h6">{pc.brand_model}</Typography>
          </Paper>
        </Box>
      </Paper>

      <Paper sx={{ width: '100%' }}>
        <Tabs value={tabIndex} onChange={(_e, value) => setTabIndex(value)} textColor="primary" indicatorColor="primary" variant="scrollable">
          <Tab label="Accesorios" />
          <Tab label="Actualizaciones" />
          <Tab label="Historial" />
          <Tab label="Incidencias" />
        </Tabs>
        <Divider />
        <Box sx={{ p: 3 }}>
          {tabIndex === 0 && (
            <Stack spacing={2}>
              {canManage && (
                <Button variant="contained" startIcon={<AddIcon />} disabled>
                  Agregar accesorio
                </Button>
              )}
              {componentsQuery.isLoading ? (
                Array.from({ length: 3 }).map((_, index) => (
                  <Skeleton key={index} variant="rectangular" height={96} sx={{ borderRadius: 2 }} />
                ))
              ) : !componentsQuery.data || componentsQuery.data.length === 0 ? (
                <Typography variant="body2" color="text.secondary">No hay accesorios registrados para este equipo.</Typography>
              ) : (
                componentsQuery.data.map((component) => (
                  <Paper key={component.id} sx={{ p: 2, borderRadius: 2 }}>
                    <Typography variant="h6">{component.name}</Typography>
                    <Typography variant="body2" color="text.secondary">Tipo: {component.type}</Typography>
                    {component.serialNumber && <Typography variant="body2" color="text.secondary">Número de serie: {component.serialNumber}</Typography>}
                    <Typography variant="body2" color="text.secondary">Instalado: {component.installDate ? component.installDate.toLocaleDateString() : 'Sin dato'}</Typography>
                    <Chip label={component.status} color={component.status === 'active' ? 'success' : 'default'} size="small" sx={{ mt: 1 }} />
                  </Paper>
                ))
              )}
            </Stack>
          )}

          {tabIndex === 1 && (
            <Stack spacing={2}>
              {canManage && (
                <Button variant="contained" startIcon={<AddIcon />} disabled>Agregar actualización</Button>
              )}
              {upgradesQuery.isLoading ? (
                Array.from({ length: 3 }).map((_, index) => (
                  <Skeleton key={index} variant="rectangular" height={96} sx={{ borderRadius: 2 }} />
                ))
              ) : !upgradesQuery.data || upgradesQuery.data.length === 0 ? (
                <Typography variant="body2" color="text.secondary">No hay actualizaciones registradas para este equipo.</Typography>
              ) : (
                upgradesQuery.data.map((upgrade) => (
                  <Paper key={upgrade.id} sx={{ p: 2, borderRadius: 2 }}>
                    <Typography variant="h6">{upgrade.type}</Typography>
                    <Typography variant="body1">{upgrade.description}</Typography>
                    <Typography variant="body2" color="text.secondary">Fecha: {upgrade.date ? upgrade.date.toLocaleDateString() : 'Sin dato'}</Typography>
                    <Typography variant="body2" color="text.secondary">Realizado por: {upgrade.performedBy}</Typography>
                  </Paper>
                ))
              )}
            </Stack>
          )}

          {tabIndex === 3 && <IncidentsList pcId={pc.id} />}

          {tabIndex === 2 && (
            <Stack spacing={2} alignItems="flex-start">
              <Stack direction="row" spacing={1} alignItems="center">
                <HistoryIcon color="primary" />
                <Typography variant="h6">Historial de acciones</Typography>
              </Stack>
              <Typography variant="body2" color="text.secondary">Esta sección estará disponible próximamente.</Typography>
            </Stack>
          )}
        </Box>
      </Paper>

      <PcFormDialog open={isEditOpen} onClose={() => setIsEditOpen(false)} pc={pc} onSuccess={() => setIsEditOpen(false)} />

      <QrViewerDialog open={isQrOpen} onClose={() => setIsQrOpen(false)} pcId={pc.id} pcTag={pc.tag} qrPath={pc.qrPath} />

      <IncidentDialog
        open={isIncidentDialogOpen}
        onClose={() => setIsIncidentDialogOpen(false)}
        onSubmit={async (title: string, description: string, priority: IncidentPriority, file?: File) => {
          const newIncident = await createIncident({
            pcId: pc.id,
            title,
            description,
            status: 'pending',
            priority,
            category: 'other',
            type: 'error',
            tags: [],
            meToo: [],
            createdBy: user?.uid || 'unknown',
            reportedByName: user?.displayName,
            reportedByEmail: user?.email,
            attachments: [],
          });
          if (file) {
            try {
              const uploaded = await addIncidentAttachment(newIncident.id, file, pc.id);
              (newIncident as any).imageUrl = uploaded.fileUrl;
              (newIncident as any).driveFileId = uploaded.fileId;
            } catch (uploadError) {
              console.error('Error al subir archivo:', uploadError);
            }
          }
        }}
      />
    </Stack>
  );
};

export default PcDetailPage;
