import React, { useState, useEffect, useCallback } from 'react';
import axios from 'axios';
import '../main.css';
import { useNavigate } from 'react-router-dom';
import { useRole } from '../roleContext';
import Dropdown from '../components/courseDropdown.js';
import { Tooltip } from '@mui/material';
import { ThumbUp, ThumbDown, Close } from '@mui/icons-material';

import {
  Table, TableBody, TableCell, TableContainer, TableHead, TableRow,
  Collapse, IconButton, Paper, Typography, Box, Button, Dialog, DialogActions,
  DialogContent, DialogTitle, TextField, Grid
} from '@mui/material';
import { KeyboardArrowDown, KeyboardArrowUp } from '@mui/icons-material';

const API_BASE_URL = 'http://localhost:8000';

const DropIn = () => {
  const [courses, setCourses] = useState([]);
  const [selectedCourseId, setSelectedCourse] = useState('');
  const [locations, setLocations] = useState([]);
  const [selectedLocation, setSelectedLocation] = useState(null);
  const [students, setStudents] = useState([]); // Students in queue
  const [tutors, setTutors] = useState([]); // Tutors on duty
  const [queueOpen, setQueueOpen] = useState(false);
  const [question, setQuestion] = useState('');
  const [description, setDescription] = useState('');
  const [error, setError] = useState(null);
  const [isInQueue, setIsInQueue] = useState(false);
  const [isOnDuty, setIsOnDuty] = useState(false);
  const [leaveQueueDialogOpen, setLeaveQueueDialogOpen] = useState(false);

  const token = localStorage.getItem('access_token');
  const { role, userId } = useRole();
  const navigate = useNavigate();
  const [prevRole, setPrevRole] = useState(role);

  // Fetch Courses
  useEffect(() => {
    console.log("ROLEEEEE")
    console.log(role)
    if (role === 'Student') {
      const fetchCourses = async () => {
        try {
          const response = await axios.get(`${API_BASE_URL}/api/fetchDropInCourses/`, {
            headers: { Authorization: `Bearer ${token}` },
          });
          setCourses(response.data.courses);
        } catch (error) {
          console.error('Error fetching Courses:', error);
          if (error.response?.status === 401) {
            window.location.href = "/";
          }
        }
      };
      fetchCourses();
    }
    else if (role === 'Tutor') {
      const fetchLocations = async () => {
        console.log("INSIDE THE FETCH LOCATIONS")
        try {
          const response = await axios.get(`${API_BASE_URL}/api/fetchDropInLocations/`, {
            headers: { Authorization: `Bearer ${token}` },
          });
          setLocations(response.data.locations);
        } catch (error) {
          console.error('Error fetching Locations:', error);
          if (error.response?.status === 401) {
            window.location.href = "/";
          }
        }
      };
      fetchLocations();
    }

  }, [token, role]);
  // Gather queue data
  const fetchQueue = useCallback(async (courseId = selectedCourseId) => {
    console.log("INSIDE FETCH QUEUE")
    if (!courseId) return;

    try {
      console.log(courseId);
      const response = await axios.get(`${API_BASE_URL}/api/dropin/`, {
        headers: { Authorization: `Bearer ${token}` },
        params: { course_id: courseId },  // Pass course as a query parameter
      });
      console.log("STUDENTS: ");
      console.log("Tutors: ");
      setStudents(response.data.students || []);
      setTutors(response.data.tutors || []);

      setIsInQueue(response.data.inStudentQueue);

    } catch (error) {
      setError("Error fetching queue data.");
      if (error.response?.status === 401) {
        window.location.href = "/";
      }
    }

    console.log("ISINQUEUE:")
    console.log(isInQueue)
  });

  // Fetch Tutor Queue
  const fetchTutorQueue = useCallback(async (locationId) => {
    console.log("INSIDE FETCH TUTOR QUEUE")
    if (!locationId) return;
    try {
      // Fetch the students at the selected location
      const response = await axios.get(`${API_BASE_URL}/api/dropin/`, {
        headers: { Authorization: `Bearer ${token}` },
        params: { location_id: locationId },  // Pass location as a query parameter
      });
      console.log("Tutor Queue Data: ");
      setStudents(response.data.students || []); // Set students in queue for that location
      setTutors(response.data.tutors || []);

      setIsOnDuty(response.data.OnDuty);

    } catch (error) {
      setError("Error fetching tutor queue data.");
      if (error.response?.status === 401) {
        window.location.href = "/";
      }
    }
  }, [token]);



  // Re-fetch Drop-In Queue Data Upon Course Change
  useEffect(() => {
    if (selectedCourseId) {
      fetchQueue(selectedCourseId);
    }
  }, [token, selectedCourseId, selectedLocation]);

  // Re-fetch Tutor Queue Data Upon Location Change
  useEffect(() => {
    if (selectedLocation) {
      fetchTutorQueue(selectedLocation); // Fetch queue for the selected location
    }
  }, [selectedLocation, fetchTutorQueue]);

  // Setup automatic refresh every 10 seconds
  useEffect(() => {
    const intervalId = setInterval(() => {
      if (selectedCourseId) {
        fetchQueue(selectedCourseId);
      }
      if (selectedLocation) {
        fetchTutorQueue(selectedLocation);
      }
    }, 10000); // 10000 milliseconds = 10 seconds
    return () => clearInterval(intervalId);
  }, [selectedCourseId, selectedLocation, fetchQueue, fetchTutorQueue]);


  // Redirect if role changes
  useEffect(() => {
    if (prevRole !== role) {
      if (role === "Admin") {
        navigate('/admin/dashboard');
      }
      setPrevRole(role);
      if (isOnDuty) {
        // switching roles takes you off duty
        console.log("Going off duty");
        handleGoOffDuty();
      }
      if (isInQueue) {
        //switching roles removes from queue\
        console.log("leaving queue");
        handleLeaveQueue();
      }
      window.location.reload();
    }
  }, [role, prevRole, navigate]);


  // Handle Course Selection
  const handleCourseSelection = (selectedCourse) => {
    console.log("Selected Course:", selectedCourse);
    const id = selectedCourse.split(" ")[0]; // Assuming "16 Algorithms" => courseId is "16"
    console.log("Selected ID:", id);
    console.log("ISINQUEUE:")
    console.log(isInQueue)
    setSelectedCourse(id);
  };

  // Handle location selection (for tutors)
  const handleLocationSelection = (location) => {
    const id = location.split(" ")[0];
    console.log("Selected Locatino ID:", id);
    setSelectedLocation(id);
  };

  const handleJoinQueue = async () => {
    if (!description || !question || !selectedCourseId) {
      console.error("Course ID, description, and question are required.");
      return;
    }
    try {
      await axios.post(
        `${API_BASE_URL}/api/joinQueue/`,
        {
          selected_course_id: selectedCourseId,
          description: description,
          question: question
        },
        { headers: { Authorization: `Bearer ${token}` } } // Include the token in the headers
      );
      // Reset state after successfully adding to the queue
      setQueueOpen(false);
      setDescription('');
      setQuestion('');
      setIsInQueue(true);  // Mark student as in queue
      console.log("ISINQUEUE:");
      console.log(isInQueue);
      await fetchQueue(selectedCourseId);
    } catch (error) {
      console.error("Error joining queue:", error.response ? error.response.data : error);
    }
  };

  const handleLeaveQueue = async () => {
    if (!selectedCourseId) return;
    try {
      await axios.post(
        `${API_BASE_URL}/api/leaveQueue/`,
        { selected_course_id: selectedCourseId },
        { headers: { Authorization: `Bearer ${token}` } }
      );
      setIsInQueue(false);
      setLeaveQueueDialogOpen(false);
      await fetchQueue(selectedCourseId);
    } catch (error) {
      console.error("Error leaving queue:", error.response ? error.response.data : error);
    }
    console.log("ISINQUEUE:")
    console.log(isInQueue)
  };

  const handleRemoveStudent = async (queueId) => {
    // Removes the student with the given queue id, so basically removes queue row
    console.log("Remove student", queueId);
    try {
      await axios.post(
        `${API_BASE_URL}/api/removeStudentFromQueue/`,
        { selected_course_id: selectedCourseId, queue_id: queueId },
        { headers: { Authorization: `Bearer ${token}` } }
      );
      await fetchTutorQueue(selectedCourseId); // refresh queue
    } catch (error) {
      console.error("Error removing student from queue:", error.response?.data || error);
    }
  };

  // Handle Open Leave Queue Confirmation Dialog
  const handleOpenLeaveQueueDialog = () => {
    setLeaveQueueDialogOpen(true);
  };

  // Handle Close Leave Queue Confirmation Dialog
  const handleCloseLeaveQueueDialog = () => {
    setLeaveQueueDialogOpen(false);
  };

  const handleGoOnDuty = async () => {
    if (!selectedLocation) {
      console.error("Location is required to go on duty.");
      return;
    }

    try {
      // Make API call to join duty
      const response = await axios.post(
        `${API_BASE_URL}/api/joinDuty/`,
        {
          location: selectedLocation, // Send the location or any relevant data
        },
        { headers: { Authorization: `Bearer ${token}` } }
      );

      // Check for error
      if (response.data.error) {
        alert(response.data.error); // Will say: "Already on duty at Locatino. Leave duty there before going on duty here."
        return;
      }

      setIsOnDuty(true);
      setSelectedLocation(selectedLocation);
      await fetchTutorQueue(selectedLocation);

    } catch (error) {
      console.error("Error going on duty:", error.response ? error.response.data : error);

      // If the error response from the backend contains an error message
      if (error.response && error.response.data && error.response.data.error) {
        alert(error.response.data.error);
      }
    };
  }

  const handleGoOffDuty = async () => {
    if (!selectedLocation) {
      console.error("Location is required to go off duty.");
      return;
    }

    try {
      // Make API call to leave duty using axios
      const response = await axios.post(
        `${API_BASE_URL}/api/leaveDuty/`,
        {
          location: selectedLocation, // Send the location as part of the request body
        },
        { headers: { Authorization: `Bearer ${token}` } }
      );

      if (response.status === 200) {
        setIsOnDuty(false);
        setSelectedLocation(selectedLocation);
        await fetchTutorQueue(selectedLocation);
      } else {
        console.error("Failed to leave duty", response.data);
      }
    } catch (error) {
      console.error("Error going off duty:", error.response ? error.response.data : error);
    }
  };

  const handleHelpStudent = async (queueId) => {
    console.log("Help student", queueId);
    try {
      await axios.post(`${API_BASE_URL}/api/startHelpingStudent/`, {
        queue_id: queueId,
      }, {
        headers: { Authorization: `Bearer ${token}` },
      });

      if (selectedLocation) {
        await fetchTutorQueue(selectedLocation);
      }
    } catch (error) {
      console.error("Error assigning tutor to student:", error.response?.data || error);
    }
  };

  const handleStopHelping = async (queueId) => {
    console.log("Stop helping student", queueId);
    try {
      await axios.post(`${API_BASE_URL}/api/stopHelpingStudent/`, {
        queue_id: queueId,
      }, {
        headers: { Authorization: `Bearer ${token}` },
      });

      if (selectedLocation) {
        await fetchTutorQueue(selectedLocation);
      }
    } catch (error) {
      console.error("Error unassigning tutor:", error.response?.data || error);
    }
  };


  // if (loading) return <Typography>Loading...</Typography>;
  if (error) return <Typography color="error">{error}</Typography>;

  return (
    <div className="main_content">
      {role !== "Tutor" && role !== "Student" ? (
        <Typography color="error">You do not have permission to view this page.</Typography>
      ) : (
        <>
          <div className="top-row">
            <p className='MainPageHeader'>Drop In Queue</p>
          </div>


          {!selectedCourseId && !selectedLocation && (
            <Typography color="blue" sx={{ marginTop: 'rem', fontWeight: 'bold', fontSize: '1.25rem' }}>
              You must choose a course or location to view the queue.
            </Typography>
          )}

          {role === 'Student' ? (
            <Dropdown className="new_app_button" courses={courses} onCourseSelect={handleCourseSelection} ></Dropdown>
          ) : role === 'Tutor' ? (
            // Course dropin expects prop courses so have to name it that
            <Dropdown className="new_app_button" courses={locations} onCourseSelect={handleLocationSelection} > </Dropdown>
          ) : (
            <p>Please log in as a tutor or student to view the options.</p>
          )}

          {(selectedCourseId || selectedLocation) && (
            <>

              {/* Left Panel - Tutors on Duty & Enter Queue Button */}
              <Paper sx={{ width: '30%', padding: '1rem', height: 'fit-content' }}>
                <Typography variant="h6" gutterBottom> Tutors on Duty </Typography>
                <TableContainer>
                  <Table size="small">
                    <TableBody>
                      {tutors.length > 0 ? (
                        tutors.map((tutor) => (
                          <TableRow key={tutor.id}>
                            <TableCell>{tutor.tutor__firstname}</TableCell>
                            <TableCell>{tutor.helping ? "Helping Student" : "Free to Help"}</TableCell>
                          </TableRow>
                        ))
                      ) : (
                        <TableRow>
                          <TableCell align="center">No Tutors available</TableCell>
                        </TableRow>
                      )}
                    </TableBody>
                  </Table>
                </TableContainer>
                {role === 'Tutor' ? (
                  <Button
                    variant="contained"
                    fullWidth
                    sx={{ marginTop: '1rem', backgroundColor: isOnDuty ? 'red' : 'green' }}
                    onClick={isOnDuty ? handleGoOffDuty : handleGoOnDuty}
                  >
                    {isOnDuty ? "Go Off Duty" : "Go On Duty"}
                  </Button>
                ) : (
                  <Button
                    variant="contained"
                    fullWidth
                    sx={{ marginTop: '1rem', backgroundColor: isInQueue ? 'red' : 'green' }}
                    onClick={isInQueue ? handleOpenLeaveQueueDialog : () => setQueueOpen(true)}
                  >
                    {isInQueue ? "Leave Queue" : "Enter Queue"}
                  </Button>
                )}
              </Paper>

              {/* Right Panel - Student Queue Table */}
              <Paper sx={{ width: '100%', padding: '1rem' }}>
                <Typography variant="h6" gutterBottom> Student Queue </Typography>
                <TableContainer>
                  <Table>
                    <TableHead>
                      <TableRow>
                        <TableCell />
                        <TableCell>Position</TableCell>
                        <TableCell>Student</TableCell>
                        <TableCell>Self Description</TableCell>
                        <TableCell>Tutor</TableCell>
                      </TableRow>
                    </TableHead>
                    <TableBody>
                      {students.length > 0 ? (
                        students.map((student) => (
                          <CollapsibleRow
                            key={student.id}
                            position={student.position}
                            student={student.student__firstname}  // Assuming `student__firstname` contains the student's name
                            question={student.question || 'No question provided'}
                            description={student.description || 'No description provided'}
                            tutor={student.tutor__firstname || 'Not assigned'}  // Display tutor's name if assigned
                            queueId={student.id}
                            role={role}
                            handleRemoveStudent={handleRemoveStudent}
                            handleHelpStudent={handleHelpStudent}
                            handleStopHelping={handleStopHelping}
                          />
                        ))
                      ) : (
                        <TableRow>
                          <TableCell colSpan={6} align="center">No students in queue.</TableCell>
                        </TableRow>
                      )}
                    </TableBody>
                  </Table>
                </TableContainer>

              </Paper>
            </>
          )}

          {/* Dialog for Entering Queue */}
          <Dialog open={queueOpen} onClose={() => setQueueOpen(false)}>
            <DialogTitle>Enter Queue</DialogTitle>
            <DialogContent>
              <TextField
                fullWidth
                label="Describe your Location (eg: Blue shirt in back corner)"
                value={description}
                onChange={(e) => setDescription(e.target.value.slice(0, 50))}
                margin="dense"
              />
              <TextField
                fullWidth
                label="Question"
                value={question}
                onChange={(e) => setQuestion(e.target.value.slice(0, 50))}
                margin="dense"
              />
            </DialogContent>
            <DialogActions>
              <Button onClick={() => setQueueOpen(false)}>Cancel</Button>
              <Button
                variant="contained"
                fullWidth
                sx={{ marginTop: '1rem' }}
                onClick={handleJoinQueue}
                disabled={isInQueue} //disable button if already in queue
              >
                {isInQueue ? "You are already in the queue" : "Join Queue"}
              </Button>
            </DialogActions>
          </Dialog>

          {/* Confirmation Dialog for Leaving Queue */}
          <Dialog open={leaveQueueDialogOpen} onClose={handleCloseLeaveQueueDialog}>
            <DialogTitle>Are you sure you want to leave the queue?</DialogTitle>
            <DialogActions>
              <Button onClick={handleCloseLeaveQueueDialog}>No</Button>
              <Button onClick={handleLeaveQueue} color="error">Yes</Button>
            </DialogActions>
          </Dialog>
        </>
      )}
    </div>
  );
};

export default DropIn;

const CollapsibleRow = ({ position, student, question, description, tutor, role, queueId, handleRemoveStudent, handleHelpStudent, handleStopHelping }) => {
  const [open, setOpen] = useState(false);
  const isBeingHelped = tutor !== 'Not assigned';

  return (
    <>
      <TableRow style={{ backgroundColor: isBeingHelped ? '#f0f0f0' : 'inherit' }}>
        <TableCell>
          <IconButton size="small" onClick={() => setOpen(!open)}>
            {open ? <KeyboardArrowUp /> : <KeyboardArrowDown />}
          </IconButton>
        </TableCell>
        <TableCell>{position}</TableCell>
        <TableCell>{student}</TableCell>
        <TableCell>{description}</TableCell>
        <TableCell>{tutor}</TableCell>
        {role === 'Tutor' && (
          <TableCell>
            <Tooltip title="Help Student">
              <IconButton onClick={() => handleHelpStudent(queueId)}><ThumbUp /></IconButton>
            </Tooltip>
            <Tooltip title="Stop Helping Student">
              <IconButton onClick={() => handleStopHelping(queueId)}><ThumbDown /></IconButton>
            </Tooltip>
            <Tooltip title="Remove Student From Queue">
              <IconButton onClick={() => handleRemoveStudent(queueId)}>
                <Close />
              </IconButton>
            </Tooltip>
          </TableCell>
        )}
      </TableRow>
      <TableRow>
        <TableCell style={{ paddingBottom: 0, paddingTop: 0 }} colSpan={role === 'Tutor' ? 6 : 5}>
          <Collapse in={open} timeout="auto" unmountOnExit>
            <Box sx={{ margin: 2 }}>
              <Typography variant="subtitle1" gutterBottom>Question:</Typography>
              {question}
            </Box>
          </Collapse>
        </TableCell>
      </TableRow>
    </>
  );
};

