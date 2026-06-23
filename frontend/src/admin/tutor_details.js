import React, { useEffect, useState } from "react";
import { useParams, useNavigate } from "react-router-dom";
import axios from "axios";
import {
  Box,
  CircularProgress,
  Typography,
  Paper,
  Button,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  Collapse,
} from "@mui/material";
import Header from "../shared/header";
import SideBar from "../shared/sidebar";
import { useRole } from "../roleContext";

const API_BASE_URL = "http://localhost:8000";

function TutorDetails() {
  const { tutorid } = useParams(); // Get tutor ID from URL
  // console.log("Tutor ID from URL: ", tutorid)
  // console.log("Current Path: ", window.location.pathname)

  const [tutor, setTutor] = useState(null);
  const [userData, setUserData] = useState({});
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const token = localStorage.getItem("access_token");
  // console.log("tutor_details.js")
  const { role } = useRole();
  const [prevRole, setPrevRole] = useState(role);
  const navigate = useNavigate();

  useEffect(() => {
    const fetchTutorDetails = async () => {
      try {
        const response = await axios.get(
          `${API_BASE_URL}/api/tutors/${tutorid}`,
          {
            headers: { Authorization: `Bearer ${token}` },
          }
        );
        setTutor(response.data.content);
        setUserData(response.data);

      } catch (error) {
        if (error.response && error.response.status === 403) {
          setError(
            "Permission Denied: You do not have the necessary permissions."
          );
        } else {
          setError("Error fetching users:", error.response || error);
        }
        console.error("Error fetching tutors:", error.response || error);
        // setError(error);
      } finally {
        setLoading(false);
      }
    };

    fetchTutorDetails();
  }, [tutorid]);

  if (loading) {
    return (
      <Box
        sx={{
          display: "flex",
          justifyContent: "center",
          alignItems: "center",
          minHeight: "100vh",
        }}
      >
        <CircularProgress size="3rem" />
      </Box>
    );
  }

  if (error) {
    return <Typography color="error">{error}</Typography>;
  }

  const {
    user_firstName,
    is_student_tutor,
    session,
    user_role,
    is_admin,
    is_tutor_admin,
  } = userData;

  return (
    <div className="main_content">
      <Box sx={{ padding: "20px", margin: "auto" }}>
        <Paper
          sx={{
            padding: "20px",
            textAlign: "center",
            boxShadow: "none",
            backgroundColor: "transparent",
          }}
        >
          {/* name */}
          <Typography
            variant="h3"
            gutterBottom
            sx={{ mb: 8, fontWeight: "bold" }}
          >
            {tutor.first_name} {tutor.last_name}
          </Typography>

          <Box sx={{ mb: 10 }}>
            <TableContainer
              component={Paper}
              sx={{ mb: 6, borderRadius: 2, boxShadow: 2 }}
            >
              <Table>
                <TableBody>
                  <TableRow>
                    <TableCell sx={{ width: 200, fontWeight: "bold" }}>
                      Tutor ID
                    </TableCell>
                    <TableCell>{tutor.id}</TableCell>
                  </TableRow>
                  <TableRow>
                    <TableCell sx={{ width: 200, fontWeight: "bold" }}>
                      Status
                    </TableCell>
                    <TableCell>
                      {tutor.active ? "Active" : "Inactive"}
                    </TableCell>
                  </TableRow>
                  <TableRow>
                    <TableCell sx={{ width: 200, fontWeight: "bold" }}>
                      Subjects
                    </TableCell>
                    <TableCell>{tutor.subjects?.join(", ") || "N/A"}</TableCell>
                  </TableRow>
                  <TableRow>
                    <TableCell sx={{ width: 200, fontWeight: "bold" }}>
                      Appointments Today
                    </TableCell>
                    <TableCell>{tutor.appointments_today}</TableCell>
                  </TableRow>
                  <TableRow>
                    <TableCell sx={{ width: 200, fontWeight: "bold" }}>
                      Appointments This Week
                    </TableCell>
                    <TableCell>{tutor.appointments_week}</TableCell>
                  </TableRow>
                  <TableRow>
                    <TableCell sx={{ width: 200, fontWeight: "bold" }}>
                      Appointments This Month
                    </TableCell>
                    <TableCell>{tutor.appointments_month}</TableCell>
                  </TableRow>
                </TableBody>
              </Table>
            </TableContainer>
          </Box>

          <Box sx={{ mb: 10 }}>
            {/* Feedback Table*/}
            <Typography
              variant="h5"
              sx={{
                marginTop: "40px",
                marginBottom: "20px",
                fontWeight: "bold",
              }}
            >
              Feedback Received
            </Typography>

            <TableContainer
              component={Paper}
              sx={{ maxHeight: "400px", overflowY: "auto" }}
            >
              <Table>
                <TableHead>
                  <TableRow>
                    <TableCell>Writer</TableCell>
                    <TableCell>Date</TableCell>
                    <TableCell>Feedback</TableCell>
                  </TableRow>
                </TableHead>
                <TableBody>
                  {tutor.feedback && tutor.feedback.length > 0 ? (
                    tutor.feedback.map((fb) => (
                      <TableRow key={fb.id}>
                        <TableCell>{fb.writer_name}</TableCell>
                        <TableCell>
                          {new Date(fb.created_at).toLocaleDateString()}
                        </TableCell>
                        <TableCell>{fb.content}</TableCell>
                      </TableRow>
                    ))
                  ) : (
                    <TableRow>
                      <TableCell colSpan={3} align="center">
                        No feedback found.
                      </TableCell>
                    </TableRow>
                  )}
                </TableBody>
              </Table>
            </TableContainer>
          </Box>

          {/* Appointments Table */}
          <Typography
            variant="h5"
            sx={{ marginTop: "20px", marginBottom: "20px", fontWeight: "bold" }}
          >
            Appointments
          </Typography>
          <TableContainer
            component={Paper}
            sx={{ maxHeight: "400px", overflowY: "auto", marginBottom: "20px" }}
          >
            <Table>
              <TableHead>
                <TableRow>
                  <TableCell>ID</TableCell>
                  <TableCell>Course</TableCell>
                  <TableCell>Student</TableCell>
                  <TableCell>Start</TableCell>
                  <TableCell>End</TableCell>
                  <TableCell>Status</TableCell>
                </TableRow>
              </TableHead>
              <TableBody>
                {tutor.appointments.map((appt) => (
                  <TableRow key={appt.id}>
                    <TableCell>{appt.id}</TableCell>
                    <TableCell>{appt.course}</TableCell>
                    <TableCell>{appt.student}</TableCell>
                    <TableCell>
                      {new Date(appt.start).toLocaleString()}
                    </TableCell>
                    <TableCell>{new Date(appt.end).toLocaleString()}</TableCell>
                    <TableCell>{appt.status}</TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </TableContainer>

          <Button
            sx={{ mt: 2 }}
            variant="contained"
            onClick={() => navigate(-1)}
          >
            Go Back
          </Button>
        </Paper>
      </Box>
    </div>
  );
}

export default TutorDetails;
