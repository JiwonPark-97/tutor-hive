import React, { useState, useEffect } from 'react';
import axios from 'axios';
import Calendar from '@fullcalendar/react';
import dayGridPlugin from '@fullcalendar/daygrid';
import timeGridPlugin from '@fullcalendar/timegrid'; // Import the timeGrid plugin
import listPlugin from '@fullcalendar/list';
import bootstrapPlugin from '@fullcalendar/bootstrap';
import Header from '../shared/header';
import SideBar from '../shared/sidebar';
import '../main.css';
import NProgress from "nprogress";
import "nprogress/nprogress.css"; // Import the default styling
import { useNavigate } from 'react-router-dom';
import { useRole } from '../roleContext';
import { TextField, Button, Container, Typography, Box, Alert } from '@mui/material';
import Appointments from '../admin/appointments';
import Chatbot from '../students/chatbot.js';

const API_BASE_URL = 'http://localhost:8000';

function MyAppointments()
{
  const [appointments, setAppointments] = useState([]);
  const [userData, setUserData] = useState([]);
  const [loading, setLoading] = useState(true); // prevent rendering wrong content
  const token = localStorage.getItem('access_token');
  // const [role, setRole] = useState("Student"); // Initial role
  const history = useNavigate();
  const { role } = useRole();
  const [prevRole, setPrevRole] = useState(role); // Track previous role


  useEffect(() =>
  {
    const fetchAppointments = async () =>
    {
      NProgress.start();
      try
      {
        const token = localStorage.getItem('access_token');
        const response = await axios.get(`${ API_BASE_URL }/api/appointments/`, {
          headers: {
            Authorization: `Bearer ${ token }`,
          },
        });
        setUserData(response.data)
        setAppointments(response.data.appointments);
        setLoading(false); // stop loading when data is ready
        // console.log(role)
        NProgress.done()
        // if (response.data.user_role == "Admin"){
        //   history('/admin/dashboard');
        // } else {
        //   history('/appointments/');
        // }
        // setLoading(false);
      } catch (error)
      {
        console.error('Error fetching appointments:', error);
        if (error.response && error.response.status === 401)
        {
          // If token is invalid/expired, redirect to login
          window.location.href = "/";
        }
        // if (userData) {
        //   if (userData.user_role === "Tutor" || userData.user_role === "Admin") {
        //     history("/dashboard/")
        //   }
        // }
        NProgress.done()
      }

    }
    //   if (role === "Admin") {
    //     history("/dashboard/");
    // } else {
    fetchAppointments();
    // } 
  }, [role]);
  useEffect(() =>
  {
    // Redirect ONLY when role changes explicitly
    if (prevRole !== role)
    {
      if (role === "Admin")
      {
        history('/admin/appointments');
      }
      setPrevRole(role); // Update previous role after handling
    }
  }, [role, prevRole, history]);
  console.log(userData)
  // if (loading) {
  //   return <p>Loading...</p>;
  // }


  return (
        <div className="main_content">
            {role !== "Tutor" && role !== "Student" ?  (
              <Typography color="error">You do not have permission to view this page.</Typography>
            ) : (
              <>
              {role=="Student" &&(<Chatbot/>)}
          <div className="top-row">
            <p className='MainPageHeader'>My Appointments</p>
            {role === "Student" &&(
            <Button className='new_app_button' variant="contained" color="primary" fullWidth>
              <a href="/appointments/new">New Appointment</a>
            </Button>
            )}
          </div>
          <Calendar
            plugins={[dayGridPlugin, timeGridPlugin, listPlugin, bootstrapPlugin]}
            initialView="dayGridMonth"
            events={appointments}
            timeZone="UTC"
            themeSystem="bootstrap5"
            views={{
              timeGridMonth: { buttonText: 'month' },
              timeGridWeek: { buttonText: 'week' },
              dayGridDay: { buttonText: 'day' },
            }}
            headerToolbar={{
              left: 'prev,next today',
              center: 'title',
              right: 'dayGridMonth,timeGridWeek,timeGridDay',
            }}
          /></>)}
        </div>
  );
}

export default MyAppointments;
