import '../main.css';
import React, { useEffect, useState } from "react";
import { useRole } from '../roleContext';
import axios from "axios";
import {
  Container, Typography, Table, TableBody, TableCell, TableContainer,
  TableHead, TableRow, Paper, Collapse, IconButton, Select, MenuItem,
  TextField, Button, FormControl, InputLabel, ToggleButton, ToggleButtonGroup
} from '@mui/material';
import { ExpandMore, ExpandLess } from '@mui/icons-material';
import { jwtDecode } from 'jwt-decode';
import Chatbot from '../students/chatbot.js';


const API_BASE_URL = 'http://localhost:8000';

function Feedback() {
  const [pastFeedback, setUsersPastFeedback] = useState([]);
  const [openRows, setOpenRows] = useState({});
  const [appointments, setAppointments] = useState([]);
  const [selectedAppointment, setSelectedAppointment] = useState("");
  const [feedbackContent, setFeedbackContent] = useState("");
  const [viewMode, setViewMode] = useState("received");
  const token = localStorage.getItem('access_token');
  const { role } = useRole();


  const getCurrentUserId = () => {
    const token = localStorage.getItem('access_token'); // Get the JWT token from localStorage

    if (token) {
      try {
        const decoded = jwtDecode(token);  // Decode the JWT token
        return decoded.user_id;  // Assuming the token has a 'user_id' field
      } catch (error) {
        console.error("Error decoding token:", error);
        return null;
      }
    }
    return null; // Return null if there's no token in localStorage
  };

  // Now you can use the function to get the current user's ID
  const currentUserId = getCurrentUserId();
  console.log(currentUserId);

  const fetchFeedback = async () => {
    try {
      console.log("fetching feedback")
      const response = await axios.get(`${API_BASE_URL}/api/feedback/view/`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      console.log("Recieved feedback_list");
      setUsersPastFeedback(response.data.feedback_list);
    } catch (error) {
      console.error("Error fetching feedback:", error);
    }
  };

  useEffect(() => {
    if (!token) {
      console.error("No JWT token found. Redirecting to login...");
      window.location.href = "/";
      return;
    }

    const fetchAppointments = async () => {
      try {
        console.log("fetching users appointments...")
        const response = await axios.get(`${API_BASE_URL}/api/feedback/appts/`, {
          headers: { Authorization: `Bearer ${token}` },
        });
        setAppointments(response.data); // Set appointments from API response
        console.log("setting appts...")
      } catch (error) {
        console.error("Error fetching appointments:", error);
      }
    };

    fetchAppointments();
    fetchFeedback();
  }, [role]);


  const handleRowClick = (id) => {
    setOpenRows(prevState => ({ ...prevState, [id]: !prevState[id] }));
  };

  const handleSubmitFeedback = async () => {

    if (!selectedAppointment || !feedbackContent) {
      alert("Please select an appointment and enter feedback.");
      return;
    }
    try {

      await axios.post(`${API_BASE_URL}/api/feedback/`, {
        apid: selectedAppointment,
        content: feedbackContent,
      }, {
        headers: { Authorization: `Bearer ${token}` },
      });
      alert("Feedback submitted successfully!");
      setFeedbackContent("");
      setSelectedAppointment("");
      fetchFeedback();
    } catch (error) {
      const errorMessage = error.response?.data?.error || "An unexpected error occurred.";
      alert("Could not submit feedback, choose a different appointment: " + errorMessage);
      console.error("Error submitting feedback:", error);
    }
  };

  return (
    <div className="main_content">
      {role=="Student" &&(<Chatbot/>)}
      <Container>
        <div className="top-row">
          <p className='MainPageHeader'> Feedback Page</p>
        </div>

        {/* Give Feedback Section */}
        <Paper elevation={3} style={{ padding: 24, marginBottom: 24 }}>
          <Typography variant="h5" gutterBottom>
            Give Feedback
          </Typography>

          <FormControl fullWidth margin="normal">
            <InputLabel>Select an Appointment</InputLabel>
            <Select
              value={selectedAppointment}
              onChange={(e) => setSelectedAppointment(e.target.value)}
            >
              {appointments.map(app => (
                <MenuItem key={app.id} value={app.id}>{app.title} on {app.date}</MenuItem>
              ))}
            </Select>
          </FormControl>

          <TextField
            label="Write your feedback"
            multiline
            rows={3} // Adjusted from 4 to 3 for less space
            fullWidth
            variant="outlined"
            value={feedbackContent}
            onChange={(e) => setFeedbackContent(e.target.value)}
            margin="normal"
          />

          <Button variant="contained" color="primary" onClick={handleSubmitFeedback}>
            Submit Feedback
          </Button>
        </Paper>

        {/* My Feedback Section */}
        <Paper elevation={3} style={{ padding: 24 }}>
          <Typography variant="h5" gutterBottom>
            My Feedback
          </Typography>

          {/* Toggle View Mode */}
          <ToggleButtonGroup
            value={viewMode}
            exclusive
            onChange={(e, newMode) => newMode && setViewMode(newMode)}
            style={{ marginBottom: 16 }}
          >
            <ToggleButton value="received">Feedback Received</ToggleButton>
            <ToggleButton value="written">Feedback Written</ToggleButton>
          </ToggleButtonGroup>

          {/* Feedback Table */}
          <TableContainer>
            <Table>
              <TableHead>
                <TableRow>
                  {viewMode === "received" ? (
                    <>
                      <TableCell><strong>Writer</strong></TableCell>
                    </>
                  ) : (
                    <>
                      <TableCell><strong>Receiver</strong></TableCell>
                    </>
                  )}
                  <TableCell><strong>Date Given</strong></TableCell>
                  <TableCell align="center"><strong>Details</strong></TableCell>
                </TableRow>
              </TableHead>
              <TableBody>
                {pastFeedback.filter(fb =>
                  viewMode === "received" ? fb.receiver === currentUserId : fb.writer === currentUserId
                ).map(feedback => (
                  <React.Fragment key={feedback.id}>
                    <TableRow hover onClick={() => handleRowClick(feedback.id)}>
                      {viewMode === "received" ? (
                        <>
                          <TableCell>{feedback.writer_name}</TableCell>
                        </>
                      ) : (
                        <>
                          <TableCell>{feedback.receiver_name}</TableCell>
                        </>
                      )}
                      <TableCell>{new Date(feedback.created_at).toLocaleString()}</TableCell>
                      <TableCell align="center">
                        <IconButton>{openRows[feedback.id] ? <ExpandLess /> : <ExpandMore />}</IconButton>
                      </TableCell>
                    </TableRow>
                    <TableRow>
                      <TableCell colSpan={4} style={{ padding: 0 }}>
                        <Collapse in={openRows[feedback.id]} timeout="auto" unmountOnExit>
                          <div style={{ padding: '16px' }}>
                            <Typography variant="body3" sx={{ color: "gray" }}>
                              {feedback.content}
                            </Typography>
                          </div>
                        </Collapse>
                      </TableCell>
                    </TableRow>
                  </React.Fragment>
                ))}
              </TableBody>
            </Table>
          </TableContainer>
        </Paper>
      </Container>
    </div>
  );
}

export default Feedback;
