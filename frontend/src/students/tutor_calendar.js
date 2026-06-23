import React, { useState, useEffect } from 'react';
import axios from 'axios';
import Calendar from '@fullcalendar/react';
import timeGridPlugin from '@fullcalendar/timegrid'; // Import the timeGrid plugin
import bootstrapPlugin from '@fullcalendar/bootstrap';
import Header from '../shared/header';
import SideBar from '../shared/sidebar';
import Dropdown from '../components/courseDropdown.js';
import '../main.css';
import NProgress from "nprogress";
import "nprogress/nprogress.css"; // Import the default styling
import { useNavigate } from 'react-router-dom';
import { useRole } from '../roleContext.js';
import { TextField, Button, Container, Typography, Box, Alert } from '@mui/material';
import Chatbot from './chatbot.js';
const API_BASE_URL = 'http://localhost:8000';

function TutorCalendar()
{
    // const [appointments, setAppointments] = useState([]);
    const [courses, setCourses] = useState([]);
    const [selectedCourse, setSelectedCourse] = useState(null);
    const [availabilities, setAvailabilities] = useState([]); // State for availabilities
    const [userData, setUserData] = useState([]);
    const token = localStorage.getItem('access_token');
    const history = useNavigate();
    const { role } = useRole();

    const fetchCourses = async () =>
    {
        NProgress.start();
        try
        {
            const response = await axios.get(`${ API_BASE_URL }/api/tutorCalendar/`, {
                headers: {
                    Authorization: `Bearer ${ token }`,
                },
            });
            setUserData(response.data);
            // setAppointments(response.data.appointments);
            setCourses(response.data.courses);
            console.log(courses);
            NProgress.done();
        } catch (error)
        {
            console.error('Error fetching Courses:', error);
            if (error.response && error.response.status === 401)
            {
                // If token is invalid/expired, redirect to login
                window.location.href = "/";
            }
            NProgress.done();
        }
    };

    const fetchAvailabilities = async (coursename) =>
    {
        NProgress.start();
        try
        {

            const courseNames = coursename.map(course => course.substring(course.indexOf(' ') + 1));
            console.log(courseNames)
            const response = await axios.get(`${ API_BASE_URL }/api/tutorCalendar/?coursename=${ courseNames }`, {
                headers: { Authorization: `Bearer ${ token }` },
            });
            setAvailabilities(response.data.availibilities);
            NProgress.done();
        } catch (error)
        {
            console.error('Error fetching availabilities:', error);
            if (error.response && error.response.status === 401)
            {
                // If token is invalid/expired, redirect to login
                window.location.href = "/";
            }
        }
    };

    useEffect(() =>
    {
        // if (role === "Tutor")
        // {
        //     history("/dashboard/");
        // }
        // else if (role === "Admin")
        // {
        //     history("/admin/dashboard/");
        // }
        // else
        // {
            fetchCourses();
        // }
    }, [role]);

    useEffect(() =>
    {
        if (selectedCourse)
        {
            fetchAvailabilities(selectedCourse);
        }
    }, [selectedCourse]);

    const handleCourseSelection = (course) =>
    {
        setSelectedCourse(course);
    };

    const { user_firstName, is_student_tutor, session, user_role, is_admin, is_tutor_admin } = userData;

    return (

                <div className="main_content">
                    {role !== "Student" ? (
                      <Typography color="error">You do not have permission to view this page.</Typography>
                    ) : (
                        <>
                        {role=="Student" &&(<Chatbot/>)}
                    <div className="top-row">
                        <p className='MainPageHeader'>Tutor Calendar</p>
                        <Dropdown className="new_app_button" courses={courses} onCourseSelect={handleCourseSelection} choice={"multiple"} >

                        </Dropdown>

                    </div>
                    <Calendar
                        plugins={ [timeGridPlugin, bootstrapPlugin] }
                        initialView="timeGridWeek"
                        events={ availabilities }
                        headerToolbar={ {
                            left: 'title',
                            center: '',
                            right: 'prev,next today',  // Empty string means no right navigation button
                        } }
                        timeZone="UTC"
                        themeSystem="bootstrap5"
                    />
                    </>)}
                </div>
    );
}

export default TutorCalendar;
