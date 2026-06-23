import React, { useState, useEffect, useRef } from 'react';
import axios from 'axios';
import Calendar from '@fullcalendar/react';
import timeGridPlugin from '@fullcalendar/timegrid';
import bootstrapPlugin from '@fullcalendar/bootstrap';
import Header from '../shared/header';
import SideBar from '../shared/sidebar.js';
import Dropdown from '../components/courseDropdown.js';
import '../main.css';
import NProgress from "nprogress";
import "nprogress/nprogress.css";
import { useNavigate } from 'react-router-dom';
import { useRole } from '../roleContext.js';
import ApptModal from '../components/modal.js';
import {
TextField, Button, Container, Typography, Box, Alert,
Select,
MenuItem,
FormControl,
OutlinedInput,
InputLabel, Tooltip
} from '@mui/material';
import Chatbot from './chatbot.js';

const API_BASE_URL = 'http://localhost:8000';

function NewAppointment() {
  const [courses, setCourses] = useState([]);
  const [locations, setLocations] = useState([]);
  const [selectedCourse, setSelectedCourse] = useState(null);
  const [selectedLocation, setSelectedLocation] = useState(null);
  const [appointments, setAppointments] = useState([]); // State for availabilities
  const [filteredAppointments, setFilteredAppointments] = useState([]); // State for availabilities
  const [modalOpen, setModalOpen] = useState(false); // State for controlling modal visibility
  const [selectedEvent, setSelectedEvent] = useState(null); // Store selected event data
  const [userData, setUserData] = useState([]);
  const token = localStorage.getItem('access_token');
  const history = useNavigate();
  const { role } = useRole();
  const calendarRef = useRef(null);
  const [currentCourse, setCurrentCourse] = useState([]);
  const [tutorResources, setTutorResources] = useState([]);

  const fetchCourses = async () => {
    NProgress.start();
    try {
      const response = await axios.get(`${API_BASE_URL}/api/fetchCourses/`, {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });
      setUserData(response.data);
      setCourses(response.data.courses);
      setLocations(response.data.locations);
      console.log(courses);
      NProgress.done();
    } catch (error) {
      console.error('Error fetching Courses:', error);
      if (error.response && error.response.status === 401) {
        // If token is invalid/expired, redirect to login
        window.location.href = "/";
      }
      NProgress.done();
    }
  };
  const { user_firstName, is_student_tutor, session, user_role, is_admin, is_tutor_admin } = userData;

  const fetchAvailabilities = async (coursename) => {
    NProgress.start();
    try {
      // Extract course ID and name
      const id = coursename.substring(0, coursename.indexOf(' ')); // "72"
      const name = coursename.substring(coursename.indexOf(' ') + 1);
      console.log("Fetching availabilities for course:", name);

      // Get current week start and end dates from FullCalendar
      const calendarApi = calendarRef.current.getApi();
      const startDate = calendarApi.view.currentStart.toISOString().split('T')[0];
      const endDate = calendarApi.view.currentEnd.toISOString().split('T')[0];

      console.log("Fetching weekly appointments for:", startDate, "to", endDate);

      // Single POST request with course ID, name, and week range
      const response = await axios.post(`${API_BASE_URL}/api/fetchCourses/`, {
        start_date: startDate,
        end_date: endDate,
        course_id: id,  // Include course ID
        coursename: name  // Include course name
      }, {
        headers: {
          Authorization: `Bearer ${token}`,
          'Content-Type': 'application/json'
        }
      });

      setCurrentCourse(id);  // Store the course ID
      setAppointments(response.data.availibilities);  // Update calendar events
      updateFilteredAppointments();
      const formattedTutorResources = Object.keys(response.data.tutor_names).map(key => ({
        id: key,          // Key (tutor ID) becomes 'id'
        title: response.data.tutor_names[key],  // Value (tutor name) becomes 'title'
      }));
      console.log(formattedTutorResources);
      setTutorResources(formattedTutorResources);

    } catch (error) {
      console.error("Error fetching course availabilities:", error);
      if (error.response && error.response.status === 401) {
        window.location.href = "/"; // Redirect to login if unauthorized
      }
    } finally {
      NProgress.done();
    }
  };

  const updateFilteredAppointments = () => {
    console.log("Selected location:" + selectedLocation);
    if (selectedLocation == null || selectedLocation == "Any") {
      console.log("Any appointments work");
      setFilteredAppointments(appointments);
    }
    else {
      let filtered = appointments.filter(
        (appointment) => appointment.location == selectedLocation
      );
      setFilteredAppointments(filtered);
    }
    console.log("Apppointments:" + appointments)
    console.log("Filtered Apppointments:" + filteredAppointments)
  }



  useEffect(() => {
    // if (role === "Tutor")
    // {
    //   history("/dashboard/");
    // }
    // else if (role === "Admin") {
    //   history("/admin/dashboard/");
    // } else {
    fetchCourses();
    // }
  }, [role]);

  useEffect(() => {
    updateFilteredAppointments();
  }, [selectedLocation, appointments]);

  useEffect(() => {
    if (selectedCourse) {
      fetchAvailabilities(selectedCourse);
    }
  }, [selectedCourse]);

  const handleCourseSelection = (course) => {
    setSelectedCourse(course);
  };

  const handleLocationSelection = (location) => {
    console.log("Location:" + location);
    setSelectedLocation(location);
    updateFilteredAppointments();
  };

  const closeModal = () => {
    setSelectedEvent(null);  // Reset selected event data when closing modal
    setModalOpen(false);  // Close the modal
    fetchAvailabilities(selectedCourse); // Make sure if an appt was booked to remove it from availability
  };

  const handleEventClick = async (info) => {
    // Open page with appt block details and button to make new appointment
    console.log(info.event);
    setSelectedEvent(info.event);  // Set selected event data
    setModalOpen(true);
  }

  const renderEventContent = (eventInfo) => {
    return (
      <Tooltip title={[eventInfo.timeText, ", ", eventInfo.event.title]}>
        <div>{eventInfo.timeText}</div>
        <div>{eventInfo.event.title}</div>
      </Tooltip>
    );
  };

  return (
    <div className="main_content">
      {role !== "Student" ? (
        <Typography color="error">You do not have permission to view this page.</Typography>
      ) : (
        <>
        <div className="top-row">
          <p className='MainPageHeader'> New Appointment </p>
        </div>
        
          {role == "Student" && (<Chatbot />)}
          <Box sx={{ display: 'flex', gap: 2, alignItems: 'center' }}>
          <Dropdown className="new_app_button" courses={courses} onCourseSelect={handleCourseSelection} ></Dropdown>
          <FormControl sx={{ width: "300px" }} label="Location">
            <InputLabel id="demo-multiple-name-label">Location</InputLabel>
            <Select
              value={selectedLocation}
              input={<OutlinedInput label="Location" />}
              onChange={(e) => { handleLocationSelection(e.target.value); }}
            >
              <MenuItem value={"Any"}>{"Any"}</MenuItem>
              {locations.map((item, index) => (
                <MenuItem value={item}>{item}</MenuItem>
              ))}
            </Select>
          </FormControl>
          </Box>

          <Calendar
            ref={calendarRef}
            plugins={[timeGridPlugin, bootstrapPlugin]}
            initialView="timeGridWeek"
            events={filteredAppointments}
            timeZone="UTC"
            themeSystem="bootstrap5"
            allDaySlot={false}
            eventOverlap={false} // Ensures events do not stack
            slotDuration="00:20:00" // Breaks time slots into 15-minute segments
            // slotLabelInterval="01:00" // Shows labels every hour
            // slotMinTime="07:00:00" // Adjusts to start early
            // slotMaxTime="22:00:00" // Extends schedule for better spacing
            slotEventOverlap={false} // Prevents direct stacking
            aspectRatio={5} // Controls overall calendar width
            // Improves event layout
            eventDisplay="block" // Forces events to take full width if possible
            eventContent={renderEventContent}
            headerToolbar={{
              left: 'prev,next today',
              center: 'title',
              right: '',
            }}
            eventClick={handleEventClick}
            datesSet={(info) => {
              if (selectedCourse) {
                fetchAvailabilities(selectedCourse);
              }
            }}
          />


          {/* Modal component */}
          {modalOpen && selectedEvent && (
            <ApptModal
              open={modalOpen}
              handleClose={closeModal}
              event={selectedEvent} // pass appt deails as a prop
              currentCourse={currentCourse}
            />
          )}
        </>
      )}
    </div>
  );

}

export default NewAppointment;
