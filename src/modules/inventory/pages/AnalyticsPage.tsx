import { Insights, ErrorOutline, Search } from '@mui/icons-material';
import { Box, CircularProgress, Paper, Typography, Alert, useTheme, TextField, InputAdornment } from '@mui/material';
import { useAnalytics } from '../api/useAnalytics';
import { BarChart } from '../components/BarChart';
import { LineChart } from '../components/LineChart';
import { StatusChart } from '../components/StatusChart';
import { useState } from 'react';
import { useAuth } from '../../auth/useAuth';

export const AnalyticsPage = () => {
  const theme = useTheme();
  const { user } = useAuth();
  const [searchTerm, setSearchTerm] = useState('');
  const {
    pcStats,
    isLoadingPcStats,
    maintenanceHistory,
    isLoadingMaintenanceHistory,
    actionsStats,
    isLoadingActionsStats,
  } = useAnalytics({ userFilter: user?.role === 'teacher' ? ['student', 'intern'] : undefined, searchTerm });

  const statusData = pcStats ? [
    { name: 'Funcionando', value: pcStats.byStatus.ok, color: theme.palette.success.main },
    { name: 'En Mantenimiento', value: pcStats.byStatus.maintenance, color: theme.palette.warning.main },
    { name: 'Fuera de Servicio', value: pcStats.byStatus.down, color: theme.palette.error.main },
  ] : [];

  const modelData = pcStats?.byModel || [];
  const actionTypeData = actionsStats?.byType || [];

  if (!pcStats && !isLoadingPcStats) {
    return (
      <Box sx={{ display: 'flex', flexDirection: 'column', gap: 3, alignItems: 'center', pt: 8 }}>
        <ErrorOutline sx={{ fontSize: 64, color: 'error.main' }} />
        <Typography variant="h5" color="error">Error al cargar los datos</Typography>
        <Typography variant="body1" color="text.secondary">
          No se pudieron cargar las estadísticas. Por favor, intenta de nuevo más tarde.
        </Typography>
      </Box>
    );
  }

  return (
    <Box sx={{ display: 'flex', flexDirection: 'column', gap: 3 }}>
      <Box sx={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
        <Box sx={{ display: 'flex', alignItems: 'center', gap: 2 }}>
          <Insights color="primary" />
          <Box>
            <Typography variant="h4">Analítica</Typography>
            <Typography variant="body2" color="text.secondary">
              Visualiza métricas avanzadas del inventario en tiempo real.
            </Typography>
          </Box>
        </Box>
        <TextField
          fullWidth
          placeholder="Buscar por nombre de usuario..."
          value={searchTerm}
          onChange={(e) => setSearchTerm(e.target.value)}
          InputProps={{
            startAdornment: (
              <InputAdornment position="start">
                <Search />
              </InputAdornment>
            ),
          }}
          sx={{ maxWidth: 400 }}
        />
      </Box>

      <Box
        display="grid"
        gap={3}
        sx={{
          gridTemplateColumns: {
            xs: '1fr',
            md: 'repeat(2, 1fr)',
          },
        }}
      >
        <Paper sx={{ p: 3, minHeight: 400, gridColumn: { xs: '1', md: 'span 1' } }}>
          <Typography variant="h6" gutterBottom>Estado de Equipos</Typography>
          {isLoadingPcStats ? (
            <Box sx={{ display: 'flex', justifyContent: 'center', alignItems: 'center', height: 300 }}>
              <CircularProgress />
            </Box>
          ) : !statusData.length ? (
            <Alert severity="info" sx={{ mt: 2 }}>
              No hay datos de equipos para mostrar
            </Alert>
          ) : (
            <StatusChart data={statusData} />
          )}
        </Paper>

        <Paper sx={{ p: 3, minHeight: 400, gridColumn: { xs: '1', md: 'span 1' } }}>
          <Typography variant="h6" gutterBottom>Distribución por Modelo</Typography>
          {isLoadingPcStats ? (
            <Box sx={{ display: 'flex', justifyContent: 'center', alignItems: 'center', height: 300 }}>
              <CircularProgress />
            </Box>
          ) : !modelData.length ? (
            <Alert severity="info" sx={{ mt: 2 }}>
              No hay datos de modelos para mostrar
            </Alert>
          ) : (
            <BarChart data={modelData} />
          )}
        </Paper>

        <Paper sx={{ p: 3, minHeight: 400, gridColumn: { xs: '1', md: '1 / -1' } }}>
          <Typography variant="h6" gutterBottom>Tendencia de Mantenimiento</Typography>
          {isLoadingMaintenanceHistory ? (
            <Box sx={{ display: 'flex', justifyContent: 'center', alignItems: 'center', height: 300 }}>
              <CircularProgress />
            </Box>
          ) : !maintenanceHistory?.length ? (
            <Alert severity="info" sx={{ mt: 2 }}>
              No hay datos de mantenimiento para mostrar en este período
            </Alert>
          ) : (
            <LineChart data={maintenanceHistory} />
          )}
        </Paper>

        <Paper sx={{ p: 3, minHeight: 400, gridColumn: { xs: '1', md: 'span 1' } }}>
          <Typography variant="h6" gutterBottom>Tipos de Acciones</Typography>
          {isLoadingActionsStats ? (
            <Box sx={{ display: 'flex', justifyContent: 'center', alignItems: 'center', height: 300 }}>
              <CircularProgress />
            </Box>
          ) : !actionTypeData.length ? (
            <Alert severity="info" sx={{ mt: 2 }}>
              No hay acciones registradas todavía
            </Alert>
          ) : (
            <BarChart data={actionTypeData} color={theme.palette.primary.main} />
          )}
        </Paper>

        <Paper 
          sx={{ 
            p: 3, 
            gridColumn: { xs: '1', md: 'span 1' },
            maxHeight: 500,
            overflow: 'auto'
          }}
        >
          <Typography variant="h6" gutterBottom>Actividad Reciente</Typography>
          {isLoadingActionsStats ? (
            <Box sx={{ display: 'flex', justifyContent: 'center', alignItems: 'center', py: 4 }}>
              <CircularProgress />
            </Box>
          ) : !actionsStats?.recentActivity.length ? (
            <Alert severity="info">No hay actividad reciente para mostrar</Alert>
          ) : (
            <Box sx={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
              {actionsStats.recentActivity.map((action) => (
                <Paper 
                  key={action.id}
                  sx={{ 
                    p: 2,
                    bgcolor: 'background.default',
                    borderLeft: '4px solid',
                    borderColor: 'primary.main',
                    '&:hover': { 
                      bgcolor: 'action.hover',
                      transform: 'translateX(4px)',
                      transition: 'transform 0.2s'
                    }
                  }}
                >
                  <Typography variant="body1">{action.description}</Typography>
                  <Typography variant="body2" color="text.secondary" sx={{ mt: 1 }}>
                    {action.performedBy} • PC {action.pcTag} • {action.formattedDate}
                  </Typography>
                </Paper>
              ))}
            </Box>
          )}
        </Paper>
      </Box>
    </Box>
  );
};
