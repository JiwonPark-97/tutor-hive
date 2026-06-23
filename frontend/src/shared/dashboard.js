import React, { useState, useEffect } from 'react';
import axios from 'axios';
import Calendar from '@fullcalendar/react';
import listPlugin from '@fullcalendar/list';
import bootstrapPlugin from '@fullcalendar/bootstrap';
import Header from './header';
import SideBar from './sidebar';
import '../main.css';
import { useNavigate } from 'react-router-dom';
import { useRole } from '../roleContext';
import { Typography, Box } from '@mui/material';
import CircularProgress from '@mui/material/CircularProgress';
import DataDashboard from '../admin/data_dashboard';
import Chatbot from '../students/chatbot.js';

const API_BASE_URL = 'http://localhost:8000';

function Dashboard()
{
  const [appointments, setAppointments] = useState([]);
  const [userData, setUserData] = useState([]); // Start as null
  const [error, setError] = useState(null);
  const [loading, setLoading] = useState(true);
  const token = localStorage.getItem('access_token');
  const { role } = useRole();
  const navigate = useNavigate()
  const [prevRole, setPrevRole] = useState(role); // Track previous role

  useEffect(() =>
  {
    const fetchDashboard = async () =>
    {
      try
      {
        const response = await axios.get(`${ API_BASE_URL }/api/dashboard/`, {
          headers: { Authorization: `Bearer ${ token }` },
        });
        setUserData(response.data);
        setAppointments(response.data.content);
      } catch (error)
      {
        if (error.response && error.response.status === 403) {
          setError("Permission Denied: You do not have the necessary permissions.");
        } else {
          setError("Error fetching users:", error.response || error);
        }
        console.error('Error fetching appointments:', error);
        if (error.response?.status === 401)
        {
          window.location.href = "/";
        }
      } finally
      {
        setLoading(false);
      }
    };

    // if (token) {
    //   fetchDashboard();
    // } else {
    //   console.error("No JWT token found. Redirecting to login...");
    //   window.location.href = "/";
    // }
    // if (role == "Admin"){
    //   navigate('/admin/dashboard');
    // } else {
    //   navigate('/dashboard/');
    // }
    fetchDashboard();

  }, [role]);
  useEffect(() =>
  {
    // Redirect ONLY when role changes explicitly
    if (prevRole !== role)
    {
      if (role === "Admin")
      {
        navigate('/admin/dashboard');
      }
      setPrevRole(role); // Update previous role after handling
    }
  }, [role, prevRole, navigate]);
  if (error)
    {
      return <Typography color="error">{error}</Typography>;
    }
  // if (!userData) {
  //   return (
  //     <Box sx={{ display: 'flex', justifyContent: 'center', alignItems: 'center', minHeight: '300px' }}>
  //       <CircularProgress size="3rem" />
  //     </Box>
  //   );
  // }

  const { user_firstName, is_student_tutor, session, user_role, is_admin, is_tutor_admin } = userData;

  return (
    <div className="main_content">
    {role !== "Tutor" && role !== "Student" ? (
      <Typography color="error">You do not have permission to view this page.</Typography>
    ) : (
      <>
      {role=="Student" &&(<Chatbot/>)}
        <div className="top-row">
          <p className='MainPageHeader'>Upcoming Appointments</p>
        </div>
        {loading ? (
          <Box sx={{ display: 'flex', justifyContent: 'center', alignItems: 'center', minHeight: '300px' }}>
            <CircularProgress size="3rem" />
          </Box>
        ) : (
          <Calendar
            plugins={[listPlugin, bootstrapPlugin]}
            initialView="listMonth"
            events={appointments}
            timeZone="UTC"
            themeSystem="bootstrap5"
            views={{
              listDay: { buttonText: 'Day' },
              listWeek: { buttonText: 'Week' },
              listMonth: { buttonText: 'Month' },
            }}
            headerToolbar={{ right: 'listDay,listWeek,listMonth' }}
          />
        )}
      </>
    )}
  </div>
   );
}

export default Dashboard;
