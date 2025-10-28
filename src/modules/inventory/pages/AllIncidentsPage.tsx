import { useEffect, useState } from 'react';
import { Box, Typography, Card, CardContent, CardActions, Button, Dialog, DialogTitle, DialogContent, DialogActions } from '@mui/material';
import { collectionGroup, query, orderBy, onSnapshot } from 'firebase/firestore';
import { db } from '../../../app/firebase';
import type { Incident } from '../../../shared/types';
import { toDate } from '../../../utils/dates';
import { format } from 'date-fns';
import { es } from 'date-fns/locale';
import { IncidentComments } from '../components/IncidentComments';
import { IncidentActions } from '../components/IncidentActions';
import { addIncidentComment, updateIncident, toggleMeToo } from '../../../services/incidents';
import { useAuth } from '../../auth/useAuth';

export const AllIncidentsPage = () => {
  const [incidents, setIncidents] = useState<Incident[]>([]);
  const [loading, setLoading] = useState(true);
  const [selected, setSelected] = useState<Incident | null>(null);
  const { user } = useAuth();

  useEffect(() => {
    setLoading(true);
    const q = query(collectionGroup(db, 'incidents'), orderBy('createdAt', 'desc'));
    const unsubscribe = onSnapshot(q, {
      next: (snapshot) => {
        const items = snapshot.docs.map((doc) => {
          const data = doc.data();
          return {
            ...data,
            id: doc.id,
            pcId: (data as any).pcId || null,
            title: (data as any).title || 'Sin título',
            description: (data as any).description || '',
            status: (data as any).status || 'pending',
            priority: (data as any).priority || 'medium',
            createdAt: toDate((data as any).createdAt),
            updatedAt: toDate((data as any).updatedAt),
            resolvedAt: (data as any).resolvedAt ? toDate((data as any).resolvedAt) : null,
            comments: Array.isArray((data as any).comments) ? (data as any).comments : [],
            tags: Array.isArray((data as any).tags) ? (data as any).tags : [],
            meToo: Array.isArray((data as any).meToo) ? (data as any).meToo : [],
            attachments: Array.isArray((data as any).attachments) ? (data as any).attachments : [],
          } as Incident;
        });
        setIncidents(items);
        setLoading(false);
      },
      error: (err) => {
        console.error('Error suscribiendo a todas las incidencias:', err);
        setLoading(false);
      }
    });

    return () => unsubscribe();
  }, []);

  if (loading) return <Typography>Cargando incidencias...</Typography>;

  return (
    <Box>
      <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 2 }}>
        <Typography variant="h5">Todas las Incidencias</Typography>
        <Typography color="textSecondary">Mostrando {incidents.length} incidencias</Typography>
      </Box>

      {incidents.length === 0 ? (
        <Typography color="textSecondary">No hay incidencias registradas.</Typography>
      ) : (
        incidents.map((inc) => (
          <Card key={inc.id} sx={{ mb: 2 }}>
            <CardContent>
              <Typography variant="h6">{inc.title}</Typography>
              <Typography color="textSecondary">
                Creada el {format(toDate(inc.createdAt), "d 'de' MMMM 'de' yyyy", { locale: es })}
                {inc.pcId ? ` — PC: ${inc.pcId}` : ''}
              </Typography>
              <Typography sx={{ mt: 1 }}>{inc.description}</Typography>
            </CardContent>
            <CardActions>
              <Button onClick={() => setSelected(inc)}>Ver detalle</Button>
            </CardActions>
          </Card>
        ))
      )}

      <Dialog open={!!selected} onClose={() => setSelected(null)} maxWidth="md" fullWidth scroll="paper">
        <DialogTitle>Detalle de la incidencia</DialogTitle>
        <DialogContent>
          {selected && (
            <Box sx={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
              <Typography variant="h6">{selected.title}</Typography>
              <Typography color="textSecondary">Creada el {format(toDate(selected.createdAt), "d 'de' MMMM 'de' yyyy", { locale: es })}</Typography>
              <Typography>{selected.description}</Typography>

              <Box sx={{ my: 2 }}>
                <IncidentActions
                  incident={selected}
                  onToggleTag={async (tag) => {
                    const newTags = selected.tags?.includes(tag)
                      ? selected.tags.filter((t) => t !== tag)
                      : [...(selected.tags || []), tag];
                    await updateIncident(selected.pcId || '', selected.id, { tags: newTags });
                  }}
                  onToggleMeToo={async () => {
                    if (!user) return;
                    await toggleMeToo(selected.pcId || '', selected.id, user.uid);
                  }}
                  userHasMarkedMeToo={selected.meToo?.includes(user?.uid || '') || false}
                />
              </Box>

              <IncidentComments
                comments={selected.comments || []}
                onAddComment={async (content) => {
                  if (!user) return;
                  await addIncidentComment(selected.pcId || '', selected.id, content, {
                    uid: user.uid,
                    displayName: user.displayName || user.email || undefined,
                  });
                }}
              />
            </Box>
          )}
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setSelected(null)}>Cerrar</Button>
        </DialogActions>
      </Dialog>
    </Box>
  );
};

export default AllIncidentsPage;
