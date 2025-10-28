import { useMemo, useState } from 'react';
import {
  AppBar,
  Box,
  CssBaseline,
  Drawer,
  IconButton,
  List,
  ListItemButton,
  ListItemIcon,
  ListItemText,
  Toolbar,
  Typography,
  useMediaQuery,
  useTheme,
  Chip,
  Tooltip,
} from '@mui/material';
import {
  AdminPanelSettings,
  Analytics,
  Build,
  Computer,
  Dashboard,
  Menu as MenuIcon,
  Person,
  BugReport,
} from '@mui/icons-material';
import { Outlet, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../../modules/auth/useAuth';
import { LogoutButton } from '../../modules/auth/LogoutButton';

const drawerWidth = 256;

export const Layout = () => {
  const [mobileOpen, setMobileOpen] = useState(false);
  const { user } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const theme = useTheme();
  const isMobile = useMediaQuery(theme.breakpoints.down('sm'));

  const handleDrawerToggle = () => {
    setMobileOpen((prev) => !prev);
  };

  const menuItems = useMemo(
    () => [
      { text: 'Dashboard', icon: <Dashboard />, path: '/', roles: ['student', 'teacher', 'admin', 'intern'] },
      { text: 'PCs', icon: <Computer />, path: '/pcs', roles: ['student', 'teacher', 'admin', 'intern'] },
  { text: 'Accesorios', icon: <Build />, path: '/accesorios', roles: ['teacher', 'admin', 'intern'] },
      { text: 'Analitica', icon: <Analytics />, path: '/analytics', roles: ['admin', 'teacher'] },
      { text: 'Administracion', icon: <AdminPanelSettings />, path: '/admin', roles: ['admin', 'teacher'] },
      // Nueva vista para ver todas las incidencias (solo para profesores y admins)
      { text: 'Todas las Incidencias', icon: <BugReport />, path: '/incidents', roles: ['admin', 'teacher'] },
      { text: 'Perfil', icon: <Person />, path: '/profile', roles: ['student', 'teacher', 'admin', 'intern'] },
    ],
    []
  );

  const isActivePath = (path: string) => {
    if (path === '/') {
      return location.pathname === '/';
    }
    return location.pathname === path || location.pathname.startsWith(`${path}/`);
  };

  const drawerContent = (
    <Box sx={{ height: '100%', display: 'flex', flexDirection: 'column' }}>
      <Toolbar
        sx={{
          minHeight: 64,
          px: 3,
          display: 'flex',
          alignItems: 'center',
        }}
      >
        <Typography variant="h6" component="div" noWrap>
          La Ferreria Inventari
        </Typography>
      </Toolbar>
      <List sx={{ px: 1 }}>
        {menuItems
          .filter((item) => item.roles.includes(user?.role ?? 'student'))
          .map((item) => {
            const active = isActivePath(item.path);
            return (
              <ListItemButton
                key={item.text}
                selected={active}
                onClick={() => {
                  navigate(item.path);
                  if (isMobile) {
                    handleDrawerToggle();
                  }
                }}
                sx={{
                  borderRadius: 2,
                  mb: 0.5,
                }}
              >
                <ListItemIcon
                  sx={{
                    color: active ? 'primary.main' : 'inherit',
                    minWidth: 40,
                  }}
                >
                  {item.icon}
                </ListItemIcon>
                <ListItemText
                  primary={item.text}
                  primaryTypographyProps={{ fontWeight: active ? 600 : 500 }}
                />
              </ListItemButton>
            );
          })}
      </List>
      <Box sx={{ flexGrow: 1 }} />
    </Box>
  );

  return (
    <Box sx={{ display: 'flex' }}>
      <CssBaseline />
      <AppBar
        position="fixed"
        color="default"
        elevation={0}
        sx={{
          borderBottom: '1px solid',
          borderColor: 'divider',
          backgroundColor: 'background.paper',
          color: 'text.primary',
          zIndex: (muiTheme) => muiTheme.zIndex.drawer + 1,
        }}
      >
        <Toolbar>
          <IconButton
            color="inherit"
            aria-label="Abrir menu"
            edge="start"
            onClick={handleDrawerToggle}
            sx={{ mr: 2, display: { sm: 'none' } }}
          >
            <MenuIcon />
          </IconButton>
          <Typography variant="h6" noWrap component="div" sx={{ flexGrow: 1 }}>
            Inventario IES
          </Typography>
          {/* Banner discreto de desarrollo - chip elegante con tooltip y link configurable */}
          {(import.meta.env.MODE !== 'production' || import.meta.env.VITE_SHOW_DEV_BANNER === '1') && (
            <Box sx={{ mr: 2, display: 'flex', alignItems: 'center' }}>
              <Tooltip
                title={
                  "Aplicación en desarrollo (beta). Algunas funciones pueden cambiar o comportarse de forma inesperada. Pulsa para notificar un fallo al equipo técnico."
                }
                arrow
                placement="bottom"
              >
                <Chip
                  component="a"
                  href={import.meta.env.VITE_BUG_REPORT_URL || 'mailto:asmx24galvear1@inslaferreria.cat?subject=Reporte%20de%20bug'}
                  target="_blank"
                  rel="noreferrer"
                  clickable
                  icon={<BugReport sx={{ color: 'warning.dark' }} />}
                  label={
                    <Box component="span" sx={{ display: 'inline-flex', alignItems: 'center', gap: 0.5 }}>
                      <Box component="span" sx={{ fontWeight: 800 }}>Beta</Box>
                      <Box component="span" sx={{ fontSize: 11, opacity: 0.9 }}>Funciones en desarrollo • reporta bugs</Box>
                    </Box>
                  }
                  size="small"
                  sx={{
                    bgcolor: 'warning.light',
                    color: 'warning.contrastText',
                    boxShadow: 1,
                    '&:hover': { transform: 'translateY(-1px)', boxShadow: 3 },
                    transition: 'transform 200ms ease, box-shadow 200ms ease',
                    fontSize: { xs: 10, sm: 12 },
                    animation: 'pulse 3000ms ease-in-out infinite',
                    '@keyframes pulse': {
                      '0%': { transform: 'scale(1)' },
                      '50%': { transform: 'scale(1.02)' },
                      '100%': { transform: 'scale(1)' },
                    },
                    cursor: 'pointer'
                  }}
                />
              </Tooltip>
            </Box>
          )}
          <LogoutButton />
        </Toolbar>
      </AppBar>
      <Box component="nav" sx={{ width: { sm: drawerWidth }, flexShrink: { sm: 0 } }} aria-label="Secciones">
        <Drawer
          variant={isMobile ? 'temporary' : 'permanent'}
          open={isMobile ? mobileOpen : true}
          onClose={handleDrawerToggle}
          ModalProps={{
            keepMounted: true,
          }}
          sx={{
            '& .MuiDrawer-paper': {
              boxSizing: 'border-box',
              width: drawerWidth,
            },
          }}
        >
          {drawerContent}
        </Drawer>
      </Box>
      <Box
        component="main"
        sx={{
          flexGrow: 1,
          width: { sm: `calc(100% - ${drawerWidth}px)` },
          bgcolor: 'background.default',
          minHeight: '100vh',
          display: 'flex',
          flexDirection: 'column',
        }}
      >
        <Toolbar sx={{ minHeight: 64 }} />
        <Box
          sx={{
            flexGrow: 1,
            px: { xs: 2, sm: 4 },
            py: { xs: 2, sm: 4 },
          }}
        >
          <Outlet />
        </Box>
      </Box>
    </Box>
  );
};
