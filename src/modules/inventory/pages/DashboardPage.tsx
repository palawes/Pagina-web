import { Box, Paper, Skeleton, Stack, Typography } from '@mui/material';
import { format } from 'date-fns';
import { toDate } from '../../../utils/dates';
import { useStats } from '../api/useStats';
import { MaintenanceChart } from '../components/MaintenanceChart';
import { StatsCards } from '../components/StatsCards';
import { StatusChart } from '../components/StatusChart';

export const DashboardPage = () => {
  const { stats, isLoadingStats, actions = [] } = useStats();

  const statusData = stats ? [
    { name: 'Funcionando', value: stats.ok || 0, color: '#4caf50' },
    { name: 'En Mantenimiento', value: stats.maintenance || 0, color: '#ff9800' },
    { name: 'Fuera de Servicio', value: stats.down || 0, color: '#f44336' },
  ] : [
    { name: 'Sin datos', value: 1, color: '#9e9e9e' }
  ];

  // Procesamos las acciones para obtener la tendencia de mantenimiento
    const trendData = (() => {
      if (!actions?.length) {
        return Array.from({ length: 7 }, (_, i) => {
          const date = new Date();
          date.setDate(date.getDate() - i);
          return { date: format(date, 'dd/MM'), value: 0 };
        }).reverse();
      }

      const maintenanceActions = actions
        .filter(action => action.type === 'maintenance')
        .slice(0, 7);

      if (!maintenanceActions.length) {
        return Array.from({ length: 7 }, (_, i) => {
          const date = new Date();
          date.setDate(date.getDate() - i);
          return { date: format(date, 'dd/MM'), value: 0 };
        }).reverse();
      }

      return maintenanceActions
        .map(action => ({
          date: format(toDate(action.date as any), 'dd/MM'),
          value: 1
        }))
        .reverse();
    })();

  return (
    <Stack spacing={3}>
      <Box>
        <Typography variant="h4" gutterBottom>
          Dashboard
        </Typography>
        <Typography variant="body2" color="text.secondary">
          Panorama general del inventario y estado de los equipos.
        </Typography>
      </Box>

      <StatsCards />

      {/* Sección 'Últimas acciones' eliminada según petición del usuario */}

      <Box sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr', md: '1fr 1fr' }, gap: 3 }}>
        <Paper sx={{ p: 3, minHeight: 300, display: 'flex', flexDirection: 'column' }}>
          <Typography variant="h6" gutterBottom>
            Estado de equipos
          </Typography>
          <Box sx={{ flexGrow: 1, display: 'flex', alignItems: 'center' }}>
            {isLoadingStats ? (
              <Skeleton variant="circular" width={160} height={160} sx={{ mx: 'auto' }} />
            ) : (
              <StatusChart data={statusData} />
            )}
          </Box>
        </Paper>
        <Paper sx={{ p: 3, minHeight: 300, display: 'flex', flexDirection: 'column' }}>
          <Typography variant="h6" gutterBottom>
            Tendencia de mantenimiento
          </Typography>
          <Box sx={{ flexGrow: 1, display: 'flex', alignItems: 'center' }}>
            {isLoadingStats ? (
              <Skeleton variant="rectangular" height={180} sx={{ borderRadius: 2 }} />
            ) : (
              <MaintenanceChart data={trendData} />
            )}
          </Box>
        </Paper>
      </Box>
    </Stack>
  );
};
