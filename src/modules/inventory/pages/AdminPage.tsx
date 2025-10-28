import { ManageAccounts } from '@mui/icons-material';
import { Box, Button, CircularProgress, Dialog, DialogTitle, DialogContent, DialogActions, MenuItem, Paper, Select, Stack, Table, TableBody, TableCell, TableContainer, TableHead, TableRow, Typography, Snackbar, Alert } from '@mui/material';
import { ExportDatabaseButton } from '../components/ExportDatabaseButton';
import { ImportDatabaseButton } from '../components/ImportDatabaseButton';
import { InviteUserDialog } from '../../auth/InviteUserDialog';
import { ReportPdfDialog } from '../components/ReportPdfDialog';
import { useQuery, useMutation } from '@tanstack/react-query';
import { collection, getDocs, getDoc, updateDoc, doc, query, orderBy, limit, deleteDoc, where } from 'firebase/firestore';
import { db } from '../../../app/firebase';
import { useMemo, useState } from 'react';
import type { User } from '../../../shared/types';
import { Timestamp } from 'firebase/firestore';
import { logAction } from '../../../services/logs';
import { useAuth } from '../../auth/useAuth';

const roleNames: Record<string, string> = {
  admin: 'Administrador',
  teacher: 'Profesor',
  intern: 'Interno',
  student: 'Estudiante',
};

export const AdminPage = () => {
  const [notification, setNotification] = useState<{ type: 'success' | 'error'; message: string } | null>(null);
  const [pendingRoles, setPendingRoles] = useState<Record<string, string>>({});
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [confirmPayload, setConfirmPayload] = useState<{ uid: string; name: string; oldRole: string; newRole: string } | null>(null);
  const [inviteDialogOpen, setInviteDialogOpen] = useState(false);
  const [revokeOpen, setRevokeOpen] = useState(false);
  const [revokePayload, setRevokePayload] = useState<{ uid: string; name: string } | null>(null);
  const [reportPdfOpen, setReportPdfOpen] = useState(false);
  const [invitedDialogOpen, setInvitedDialogOpen] = useState(false);
  const { user } = useAuth();
  
  console.log('Usuario actual:', user);

  const availableRoles = useMemo(() => {
    if (user?.role === 'admin') {
      return ['admin', 'teacher', 'intern', 'student'];
    }
    if (user?.role === 'teacher') {
      return ['intern', 'student'];
    }
    return [];
  }, [user]);

  const usersQuery = useQuery({
    queryKey: ['admin-users'],
    queryFn: async () => {
      const q = query(collection(db, 'users'), orderBy('displayName'));
      const snap = await getDocs(q);
      return snap.docs.map((d) => ({ id: d.id, ...(d.data() as any) })) as (User & { id: string })[];
    },
  });

  const actionsQuery = useQuery({
    queryKey: ['admin-actions'],
    queryFn: async () => {
      try {
        // Crear consultas separadas para cada tipo de acción
        const queries = ['ROLE_CHANGE', 'USER_INVITE', 'USER_REVOKE'].map(actionType => 
          query(
            collection(db, 'actions_log'),
            where('action', '==', actionType),
            orderBy('timestamp', 'desc'),
            limit(10)
          )
        );

        // Ejecutar todas las consultas en paralelo
        const snapshots = await Promise.all(queries.map(q => getDocs(q)));
        
        // Combinar y ordenar los resultados
        const actions = snapshots
          .flatMap(snap => snap.docs.map(d => ({
            id: d.id,
            ...(d.data() as { timestamp: Timestamp })
          })))
          .sort((a, b) => b.timestamp.toMillis() - a.timestamp.toMillis())
          .slice(0, 10);

        console.log('Acciones recuperadas:', actions);
        return actions;
      } catch (error) {
        console.error('Error al consultar acciones:', error);
        return [];
      }
    },
  });

  const invitedQuery = useQuery({
    queryKey: ['admin-invited'],
    queryFn: async () => {
      const q = query(collection(db, 'allowed_users'), orderBy('createdAt', 'desc'));
      const snap = await getDocs(q);
      // Filtrar invitaciones ya consumidas
      return snap.docs
        .map(d => ({ id: d.id, ...(d.data() as any) }))
        .filter((inv: any) => !inv.consumed);
    },
  });

  const invitedDeleteMutation = useMutation({
    mutationFn: async ({ id, email }: { id: string; email?: string }) => {
      await deleteDoc(doc(db, 'allowed_users', id));
      if (user) {
        await logAction(
          { uid: user.uid, email: user.email, displayName: user.displayName, role: user.role },
          'USER_REVOKE',
          `Eliminó la invitación del email ${email ?? id}`
        );
      }
    },
    onSuccess: () => {
      invitedQuery.refetch();
      actionsQuery.refetch();
      setNotification({ type: 'success', message: 'Invitación eliminada' });
    },
    onError: (err) => {
      console.error('Error eliminando invitación:', err);
      setNotification({ type: 'error', message: 'Error eliminando invitación' });
    },
  });

  const updateRoleMutation = useMutation({
    mutationFn: async ({ uid, role, userName }: { uid: string; role: User['role']; userName: string }) => {
      await updateDoc(doc(db, 'users', uid), { role });
      if (user) {
        await logAction(
          { uid: user.uid, email: user.email, displayName: user.displayName, role: user.role },
          'ROLE_CHANGE',
          `Cambió el rol de usuario "${userName}" a ${role}`
        );
      }
    },
    onSuccess: () => {
      usersQuery.refetch();
      actionsQuery.refetch();
      setNotification({ type: 'success', message: 'Rol actualizado' });
      if (confirmPayload) {
        setPendingRoles((s) => {
          const next = { ...s };
          delete next[confirmPayload.uid];
          return next;
        });
      }
      setConfirmPayload(null);
      setConfirmOpen(false);
    },
    onError: (error) => {
      console.error('Error actualizando rol:', error);
      if (error instanceof Error) {
        setNotification({ 
          type: 'error', 
          message: `Error actualizando rol: ${error.message}` 
        });
      } else {
        setNotification({ 
          type: 'error', 
          message: 'Error actualizando rol (revisa permisos)' 
        });
      }
    },
  });

  const revokeMutation = useMutation({
    mutationFn: async ({ uid, userName }: { uid: string; userName: string }) => {
      // Antes de eliminar el usuario, leemos su email para poder limpiar allowed_users por email
      let email: string | null = null;
      try {
        const uSnap = await getDoc(doc(db, 'users', uid));
        if (uSnap.exists()) {
          const data = uSnap.data() as any;
          email = (data.email as string | undefined)?.toLowerCase() ?? null;
        }
      } catch (err) {
        console.warn('No se pudo leer el documento de usuario antes de revocar:', err);
      }

      // Eliminar usuario
      await deleteDoc(doc(db, 'users', uid));

      // Intentar eliminar cualquier invitación asociada en allowed_users
      try {
        // Buscar por linked_uid
        const linkedQ = query(collection(db, 'allowed_users'), where('linked_uid', '==', uid));
        const linkedSnap = await getDocs(linkedQ);
        for (const d of linkedSnap.docs) {
          await deleteDoc(doc(db, 'allowed_users', d.id));
        }

        // Si tenemos email, buscar por email también
        if (email) {
          const emailQ = query(collection(db, 'allowed_users'), where('email', '==', email));
          const emailSnap = await getDocs(emailQ);
          for (const d of emailSnap.docs) {
            await deleteDoc(doc(db, 'allowed_users', d.id));
          }
        }
      } catch (err) {
        console.warn('Error eliminando entradas en allowed_users:', err);
      }
      if (user) {
        await logAction(
          { uid: user.uid, email: user.email, displayName: user.displayName, role: user.role },
          'USER_REVOKE',
          `Revocó el acceso al usuario "${userName}"`
        );
      }
    },
    onSuccess: () => {
      usersQuery.refetch();
      actionsQuery.refetch();
      invitedQuery.refetch();
      setNotification({ type: 'success', message: 'Acceso revocado' });
      setRevokePayload(null);
      setRevokeOpen(false);
    },
    onError: () => {
      setNotification({ type: 'error', message: 'Error al revocar acceso' });
    },
  });

  if (usersQuery.isLoading || actionsQuery.isLoading) {
    return (
      <Stack spacing={3}>
        <Box sx={{ display: 'flex', alignItems: 'center', gap: 2 }}>
          <ManageAccounts color="primary" />
          <Box>
            <Typography variant="h4">Administración</Typography>
            <Typography variant="body2" color="text.secondary">
              Controla roles de usuario y parámetros globales del sistema.
            </Typography>
          </Box>
        </Box>
        <Paper sx={{ p: 3 }}>
          <CircularProgress />
        </Paper>
      </Stack>
    );
  }

  const users = usersQuery.data ?? [];
  const actions = actionsQuery.data ?? [];

  return (
    <Stack spacing={3}>
      <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <Box sx={{ display: 'flex', alignItems: 'center', gap: 2 }}>
          <ManageAccounts color="primary" />
          <Box>
            <Typography variant="h4">Administración</Typography>
            <Typography variant="body2" color="text.secondary">
              Controla roles de usuario y parámetros globales del sistema.
            </Typography>
          </Box>
        </Box>
        <Box sx={{ display: 'flex', gap: 2 }}>
          <Button variant="contained" onClick={() => setInviteDialogOpen(true)}>
            Invitar usuario
          </Button>
          <Button variant="outlined" onClick={() => setInvitedDialogOpen(true)}>
            Ver invitados
          </Button>
          <Button variant="outlined" onClick={() => setReportPdfOpen(true)}>
            Generar informe
          </Button>
          {user?.role === 'admin' && (
            <>
              <ExportDatabaseButton />
              <ImportDatabaseButton />
            </>
          )}
        </Box>
      </Box>

      <Box sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr', md: '7fr 5fr' }, gap: 3 }}>
        <Box>
          <Paper sx={{ p: 2 }}>
            <Typography variant="h6" gutterBottom>
              Usuarios
            </Typography>
            <TableContainer>
              <Table size="small">
                <TableHead>
                  <TableRow>
                    <TableCell>Nombre</TableCell>
                    <TableCell>Email</TableCell>
                    <TableCell>Rol</TableCell>
                    <TableCell>Acciones</TableCell>
                    <TableCell>Revocar</TableCell>
                  </TableRow>
                </TableHead>
                <TableBody>
                  {users.map((u) => (
                    <TableRow key={u.uid} hover>
                      <TableCell>{u.displayName}</TableCell>
                      <TableCell>{u.email}</TableCell>
                      <TableCell>
                        <Select
                          value={pendingRoles[u.uid] ?? u.role}
                          size="small"
                          onChange={(e) => setPendingRoles((s) => ({ ...s, [u.uid]: e.target.value as string }))}
                          disabled={user?.role !== 'admin' && (u.role === 'admin' || u.role === 'teacher')}
                        >
                          {availableRoles.map((role) => (
                            <MenuItem key={role} value={role}>
                              {roleNames[role]}
                            </MenuItem>
                          ))}
                        </Select>
                      </TableCell>
                      <TableCell>
                        <Button
                          size="small"
                          disabled={!!(updateRoleMutation as any).isLoading || (pendingRoles[u.uid] ?? u.role) === u.role}
                          onClick={() => {
                            const newRole = pendingRoles[u.uid] ?? u.role;
                            if (newRole === u.role) return;
                            setConfirmPayload({ uid: u.uid, name: u.displayName, oldRole: u.role, newRole });
                            setConfirmOpen(true);
                          }}
                        >
                          Guardar
                        </Button>
                      </TableCell>
                      <TableCell>
                        {user?.role === 'admin' || (user?.role === 'teacher' && !['admin', 'teacher'].includes(u.role)) ? (
                          <Button
                            size="small"
                            color="error"
                            onClick={() => {
                              setRevokePayload({ uid: u.uid, name: u.displayName });
                              setRevokeOpen(true);
                            }}
                          >
                            Revocar
                          </Button>
                        ) : null}
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </TableContainer>
          </Paper>
        </Box>

        <Box>
          <Paper sx={{ p: 2 }}>
            <Typography variant="h6" gutterBottom>
              Acciones Administrativas
            </Typography>
            {actionsQuery.isError ? (
              <Typography variant="body2" color="error">Error al cargar las acciones.</Typography>
            ) : actions.length === 0 ? (
              <Typography variant="body2" color="text.secondary">No se encontraron acciones administrativas.</Typography>
            ) : (
              <Stack spacing={1}>
                {actions.map((a: any) => (
                  <Paper 
                    key={a.id} 
                    sx={{ 
                      p: 2, 
                      mb: 1,
                      borderLeft: '4px solid',
                      borderColor: 'primary.main',
                      bgcolor: 'background.paper',
                      '&:hover': {
                        bgcolor: 'action.hover',
                      }
                    }}
                  >
                    <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                      <Typography variant="body2">{a.details}</Typography>
                    </Box>
                    <Box sx={{ display: 'flex', gap: 1, mt: 1 }}>
                      <Typography variant="caption" color="text.secondary">
                        por {a.userEmail}
                      </Typography>
                      <Typography variant="caption" color="text.secondary">
                        • {new Date(a.timestamp).toLocaleString('es')}
                      </Typography>
                    </Box>
                  </Paper>
                ))}
              </Stack>
            )}
          </Paper>
        </Box>
      </Box>

      <Snackbar open={!!notification} autoHideDuration={4000} onClose={() => setNotification(null)}>
        <Alert severity={notification?.type ?? 'success'} onClose={() => setNotification(null)}>
          {notification?.message}
        </Alert>
      </Snackbar>

      <Dialog open={confirmOpen} onClose={() => setConfirmOpen(false)}>
        <DialogTitle>Confirmar cambio de rol</DialogTitle>
        <DialogContent>
          <Typography>Vas a cambiar el rol de <strong>{confirmPayload?.name}</strong> de <strong>{confirmPayload?.oldRole}</strong> a <strong>{confirmPayload?.newRole}</strong>. ¿Continuar?</Typography>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => {
            setConfirmOpen(false);
            setConfirmPayload(null);
          }}>Cancelar</Button>
          <Button
            variant="contained"
            onClick={() => {
              if (!confirmPayload) return;
              updateRoleMutation.mutate({ uid: confirmPayload.uid, role: confirmPayload.newRole as User['role'], userName: confirmPayload.name });
            }}
          >Aceptar</Button>
        </DialogActions>
      </Dialog>

      <Dialog open={revokeOpen} onClose={() => setRevokeOpen(false)}>
        <DialogTitle>Revocar acceso</DialogTitle>
        <DialogContent>
          <Typography>¿Seguro que quieres revocar el acceso a <strong>{revokePayload?.name}</strong>?</Typography>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setRevokeOpen(false)}>Cancelar</Button>
          <Button
            variant="contained"
            color="error"
            onClick={() => {
              if (!revokePayload) return;
              revokeMutation.mutate({ uid: revokePayload.uid, userName: revokePayload.name });
            }}
          >Revocar</Button>
        </DialogActions>
      </Dialog>

      <InviteUserDialog 
        open={inviteDialogOpen}
        onClose={() => setInviteDialogOpen(false)}
        onSuccess={() => {
          usersQuery.refetch();
          setNotification({ type: 'success', message: 'Usuario invitado correctamente' });
        }}
      />

      <Dialog open={invitedDialogOpen} onClose={() => setInvitedDialogOpen(false)} maxWidth="md" fullWidth>
        <DialogTitle>Usuarios Invitados</DialogTitle>
        <DialogContent>
          {invitedQuery.isLoading ? (
            <CircularProgress />
          ) : invitedQuery.isError ? (
            <Typography color="error">Error al cargar las invitaciones.</Typography>
          ) : (
            <Table size="small">
              <TableHead>
                <TableRow>
                  <TableCell>Email</TableCell>
                  <TableCell>Rol</TableCell>
                  <TableCell>Creado</TableCell>
                  <TableCell>Enlazado</TableCell>
                  <TableCell>Acciones</TableCell>
                </TableRow>
              </TableHead>
              <TableBody>
                {(invitedQuery.data ?? []).map((inv: any) => (
                  <TableRow key={inv.id} hover>
                    <TableCell>{inv.email}</TableCell>
                    <TableCell>{roleNames[inv.role] ?? inv.role}</TableCell>
                    <TableCell>{inv.createdAt ? new Date(inv.createdAt.seconds ? inv.createdAt.seconds * 1000 : inv.createdAt).toLocaleString() : '-'}</TableCell>
                    <TableCell>{inv.linked_uid ? 'Sí' : 'No'}</TableCell>
                    <TableCell>
                      <Button
                        size="small"
                        color="error"
                        onClick={() => {
                          if (!inv.id) return;
                          if (!confirm(`Eliminar invitación de ${inv.email}?`)) return;
                          invitedDeleteMutation.mutate({ id: inv.id, email: inv.email });
                        }}
                      >
                        Eliminar
                      </Button>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          )}
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setInvitedDialogOpen(false)}>Cerrar</Button>
        </DialogActions>
      </Dialog>

  <ReportPdfDialog open={reportPdfOpen} onClose={() => setReportPdfOpen(false)} />
    </Stack>
  );
};
