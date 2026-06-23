import { Link, useLocation } from 'react-router-dom';
import '../main.css';
import { useRole } from '../roleContext';
import * as React from 'react';
import Box from '@mui/material/Box';
import Drawer from '@mui/material/Drawer';
import CssBaseline from '@mui/material/CssBaseline';
import List from '@mui/material/List';
import ListItem from '@mui/material/ListItem';
import ListItemButton from '@mui/material/ListItemButton';
import ListItemText from '@mui/material/ListItemText';
import ListItemIcon from '@mui/material/ListItemIcon';
import InboxIcon from '@mui/icons-material/MoveToInbox';
import EditCalendarIcon from '@mui/icons-material/EditCalendar';
import CalendarMonthIcon from '@mui/icons-material/CalendarMonth';
import EventIcon from '@mui/icons-material/Event';
import ScheduleIcon from '@mui/icons-material/Schedule';
import DashboardIcon from '@mui/icons-material/Dashboard';
import GroupsIcon from '@mui/icons-material/Groups';
import MenuBookIcon from '@mui/icons-material/MenuBook';
import ManageAccountsIcon from '@mui/icons-material/ManageAccounts';
import MapIcon from '@mui/icons-material/Map';

const drawerWidth = 240;

function SideBar({ user_role }) {
  const { session } = useRole();
  const location = useLocation();

  const isActiveRoute = (path) => location.pathname === path;
  const navLinkClass = (path) => `sidebar-link ${isActiveRoute(path) ? 'active' : ''}`;

  return (
    <Box sx={{ display: 'flex', justifyContent: 'flex-start', alignItems: 'flex-start' }}>
      <CssBaseline />
      <Drawer
        variant="permanent"
        sx={{
          width: drawerWidth,
          flexShrink: 0,
          [`& .MuiDrawer-paper`]: { width: drawerWidth, boxSizing: 'border-box', display: 'contents !important' },
          marginTop: '0px',
        }}
      >
        <Box sx={{ overflow: 'auto' }}>
          <List sx={{ paddingTop: "0px" }}>
            {user_role === "Admin" ? (
              <>
                <ListItem disablePadding>
                  <ListItemButton component={Link} to="/admin/dashboard" className={navLinkClass('/admin/dashboard')}>
                    <ListItemIcon><DashboardIcon /></ListItemIcon>
                    <ListItemText primary="Data Dashboard" />
                  </ListItemButton>
                </ListItem>

                <ListItem disablePadding>
                  <ListItemButton component={Link} to="/admin/appointments" className={navLinkClass('/admin/appointments')}>
                    <ListItemIcon><EventIcon /></ListItemIcon>
                    <ListItemText primary="Appointments" />
                  </ListItemButton>
                </ListItem>

                <ListItem disablePadding>
                  <ListItemButton component={Link} to="/courses" className={navLinkClass('/courses')}>
                    <ListItemIcon><MenuBookIcon /></ListItemIcon>
                    <ListItemText primary="Courses" />
                  </ListItemButton>
                </ListItem>

                <ListItem disablePadding>
                  <ListItemButton component={Link} to="/admin/tutors" className={navLinkClass('/admin/tutors')}>
                    <ListItemIcon><GroupsIcon /></ListItemIcon>
                    <ListItemText primary="Tutors" />
                  </ListItemButton>
                </ListItem>

                <ListItem disablePadding>
                  <ListItemButton component={Link} to="/admin/users" className={navLinkClass('/admin/users')}>
                    <ListItemIcon><ManageAccountsIcon /></ListItemIcon>
                    <ListItemText primary="Users" />
                  </ListItemButton>
                </ListItem>

                <ListItem disablePadding>
                  <ListItemButton component={ Link } to="/admin/locations" className={navLinkClass('/admin/locations')}>
                    <ListItemIcon><MapIcon /></ListItemIcon>
                    <ListItemText primary="Locations" />
                  </ListItemButton>
                </ListItem>

              </>
            ) : (
              <>
                <ListItem disablePadding>
                  <ListItemButton component={Link} to="/dashboard" className={navLinkClass('/dashboard')}>
                    <ListItemIcon><DashboardIcon /></ListItemIcon>
                    <ListItemText primary="Dashboard" />
                  </ListItemButton>
                </ListItem>

                <ListItem disablePadding>
                  <ListItemButton component={Link} to="/appointments" className={navLinkClass('/appointments')}>
                    <ListItemIcon><EventIcon /></ListItemIcon>
                    <ListItemText primary="My Appointments" />
                  </ListItemButton>
                </ListItem>

                <ListItem disablePadding>
                  <ListItemButton component={Link} to="/dropin" className={navLinkClass('/dropin')}>
                    <ListItemIcon><ScheduleIcon /></ListItemIcon>
                    <ListItemText primary="Drop In" />
                  </ListItemButton>
                </ListItem>

                {session ? (
                  <>
                    <ListItem disablePadding>
                      <ListItemButton component={Link} to="/appointments/new" className={navLinkClass('/appointments/new')}>
                        <ListItemIcon><EditCalendarIcon /></ListItemIcon>
                        <ListItemText primary="New Appointment" />
                      </ListItemButton>
                    </ListItem>

                    <ListItem disablePadding>
                      <ListItemButton component={Link} to="/courses" className={navLinkClass('/courses')}>
                        <ListItemIcon><MenuBookIcon /></ListItemIcon>
                        <ListItemText primary="Courses" />
                      </ListItemButton>
                    </ListItem>

                    <ListItem disablePadding>
                      <ListItemButton component={Link} to="/tutorCalendar" className={navLinkClass('/tutorCalendar')}>
                        <ListItemIcon><CalendarMonthIcon /></ListItemIcon>
                        <ListItemText primary="Tutor Calendar" />
                      </ListItemButton>
                    </ListItem>
                  </>
                ) : (
                  <>
                    <ListItem disablePadding>
                      <ListItemButton component={Link} to="/courses" className={navLinkClass('/courses')}>
                        <ListItemIcon><MenuBookIcon /></ListItemIcon>
                        <ListItemText primary="Courses" />
                      </ListItemButton>
                    </ListItem>

                    <ListItem disablePadding>
                      <ListItemButton component={Link} to="/schedule" className={navLinkClass('/schedule')}>
                        <ListItemIcon><EditCalendarIcon /></ListItemIcon>
                        <ListItemText primary="Schedule Availability" />
                      </ListItemButton>
                    </ListItem>
                  </>
                )}

                <ListItem disablePadding>
                  <ListItemButton component={Link} to="/feedback" className={navLinkClass('/feedback')}>
                    <ListItemIcon><InboxIcon /></ListItemIcon>
                    <ListItemText primary="Feedback" />
                  </ListItemButton>
                </ListItem>
              </>
            )}
          </List>
        </Box>
      </Drawer>
    </Box>
  );
}

export default SideBar;
