import React from 'react';
import { BrowserRouter as Router, Routes, Route } from 'react-router-dom';
// TEMPLATE INFORMATION
import Template from './PAGETEMPLATE.js';
import Login from './login/login';  // Login page
import MyAppointments from './shared/view_appointment.js';  // Appointments page
import SingleAppointment from './shared/single_appointment.js';  // Appointment detail page
import NewAppointment from './students/new_appointment.js';
import Profile from "./shared/profile.js";
import Dashboard from "./shared/dashboard.js";
import DropIn from "./drop_in/drop_in.js";
import { RoleProvider } from './roleContext';
import TutorCalendar from './students/tutor_calendar';
import SignUp from './login/signup.js'
import ConfirmSignup from './login/confirm_signup.js'
import ConfirmEmail from './login/confirm_email'
import ScheduleAvailability from './tutors/schedule_availability.js'
// For Admin Side View
import DataDashboard from './admin/data_dashboard.js';
import Appointments from './admin/appointments.js';
import AdminTutors from './admin/admin_tutors.js';
import TutorDetails from './admin/tutor_details.js';
import ManageUsers from './admin/manage_users.js';
import AdminAddCourse from './admin/admin_add_course.js';
import Courses from './shared/view_courses.js';
import Layout from './layout.js';
import Feedback from './shared/feedback.js'
import Locations from './admin/view_locations.js';
import AdminAddLocation from './admin/admin_add_location.js';
import Chatbot from './students/chatbot.js'

function App() {
  return (
    <RoleProvider>
      <Router>
        <Routes>
          <Route path="/" element={ <Layout /> }>
            <Route path="/" element={ <Login /> } />
            <Route path="/appointments/" element={ <MyAppointments /> } />
            <Route path="/tutorCalendar/" element={ <TutorCalendar /> } />
            <Route path="/appointments/new" element={ <NewAppointment /> } />
            <Route path="/appointments/:aptid" element={ <SingleAppointment /> } />
            <Route path="/profile/" element={ <Profile /> } />
            <Route path="/dashboard/" element={ <Dashboard /> } />
            <Route path="/dropin/" element={ <DropIn /> } />
            <Route path="/schedule/" element={ <ScheduleAvailability /> } />
            <Route path="/admin/dashboard/" element={ <DataDashboard /> } />
            <Route path="/admin/appointments/" element={ <Appointments /> } />
            <Route path="/admin/users/" element={ <ManageUsers /> } />
            <Route path="/courses/" element={ <Courses /> } />
            <Route path="/admin/tutors/" element={ <AdminTutors /> } />
            <Route path="/admin/locations/" element={ <Locations /> } />
            <Route path="/admin/locations/new/" element={ <AdminAddLocation /> } />
            <Route path="/admin/tutors/:tutorid" element={ <TutorDetails /> } />
            <Route path="/signup/" element={ <SignUp /> } />
            <Route path="/signupconfirmed/" element={ <ConfirmSignup /> } />
            <Route path="/confirmemail/:username" element={ <ConfirmEmail /> } />
            <Route path="/courses/" element={ <Courses /> } />
            <Route path="/feedback/" element={ <Feedback /> } />
            <Route path="/admin/courses/new" element={ <AdminAddCourse /> } />
          {/* <Route path="/chatbot/" element={ <Chatbot /> } /> */}

            {/* 404 Not Found Route */ }
            <Route path="*" element={ <div>Page Not Found</div> } />
            <Route path="/template/" element={ <Template /> } />
          </Route>
        </Routes>
      </Router>
    </RoleProvider>
  );
}

export default App;
