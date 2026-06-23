import React, { useEffect, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import axios from 'axios';
import
{
  Button,
  Typography,
  Box,
  Container,
  Paper,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogContentText,
  DialogActions,
  IconButton,
  CircularProgress,
  Grid2
} from '@mui/material';
import ArrowBackIcon from '@mui/icons-material/ArrowBack';
import { useTheme, styled } from '@mui/material/styles';
// import Grid2 from '@mui/material/Unstable_Grid2/Grid2';
import { useRole } from '../roleContext';
import '../main.css';
import Chatbot from '../students/chatbot.js';

function SingleAppointment()
{
  const [appointment, setAppointment] = useState({});
  const { aptid } = useParams();
  const token = localStorage.getItem('access_token');
  const [userData, setUserData] = useState([]);
  const navigate = useNavigate();
  const [loading, setLoading] = useState(true);
  const API_BASE_URL = 'http://localhost:8000';
  const { role } = useRole();
  const [confirmOpen, setConfirmOpen] = useState(false);

  useEffect(() =>
  {
    async function fetchAppointment()
    {
      try
      {
        const url = `${ API_BASE_URL }/api/appointments/${ aptid }`;
        console.log(url);
        const response = await axios.get(url, {
          headers: { Authorization: `Bearer ${ token }` },
        });
        setAppointment(response.data.appointment);
        setUserData(response.data);
        setLoading(false);
      } catch (error)
      {
        console.error('Error fetching appointment details:', error);
        if (error.response && error.response.status === 401)
        {
          window.location.href = "/";
        }
      }
    }
    fetchAppointment();
  }, [aptid, role, token]);

  // Handle cancel confirmation popup open
  const handleCancelClick = () =>
  {
    setConfirmOpen(true);
  };

  // Handle closing the confirmation popup
  const handleConfirmClose = () =>
  {
    setConfirmOpen(false);
  };

  const changeAppointmentStatus = async (new_status) =>
  {
    console.log("Confirming appointment...");
    if (window.confirm(`Are you sure you want to mark this appointment as ${ new_status }? This cannot be undone.`))
    {
      try
      {
        const response = await axios.get(`${ API_BASE_URL }/api/setstatus/${ aptid }/${ new_status }`, {
          headers: { Authorization: `Bearer ${ token }` },
        });
        window.location.reload();
      } catch (error)
      {
        console.error('Error fetching appointment details:', error);
        if (error.response && error.response.status === 401)
        {
          window.location.href = "/";
        }
      }
    }
  }

  // Actual cancellation logic triggered after confirmation
  const handleConfirmCancel = async () =>
  {
    setConfirmOpen(false);
    try
    {
      const response = await axios.post(
        `http://localhost:8000/api/appointments/${aptid}/cancel/`,
        {},
        {
          headers: { Authorization: `Bearer ${ token }` },
        }
      );
      if (response.status === 200)
      {
        alert('Appointment successfully canceled');
        navigate("/appointments/");
      }
    } catch (error)
    {
      console.error('Error canceling appointment:', error);
      // if (error.response && error.response.status === 401) {
      //   window.location.href = "/";
      // }
      alert('Failed to cancel the appointment');
    }
  };

  const isPastAppointment = () =>
  {
    const now = new Date();
    const appointmentDate = new Date(appointment.date + 'T' + appointment.start);
    return appointmentDate < now;
  };
  const theme = useTheme();

  const StyledPaper = styled(Paper)(({ theme }) => ({
    padding: theme.spacing(4),
    marginTop: theme.spacing(8),
    borderRadius: theme.shape.borderRadius * 2,
    boxShadow: theme.shadows[4],
    backgroundColor: "#fafafa",
  }));

  const Label = styled(Typography)(({ theme }) => ({
    fontWeight: 600,
    color: theme.palette.text.secondary,
    fontSize: "1rem",
  }));

  const Value = styled(Typography)(({ theme }) => ({
    fontWeight: 700,
    fontSize: "1.1rem",
    color: theme.palette.text.primary,
  }));

  function formatTime(time)
  {
    const [hours, minutes] = time.split(":");
    const hour = parseInt(hours, 10);
    const formattedTime = `${ hour % 12 || 12 }:${ minutes } ${ hour >= 12 ? "PM" : "AM" }`;
    return formattedTime;
  }


  return (
    <div className="main_content">
      { role !== "Tutor" && role !== "Student" ? (
        <Typography color="error">You do not have permission to view this page.</Typography>
      ) : (
        <>
          { role == "Student" && (<Chatbot />) }
          <Container maxWidth="md">
            <StyledPaper>
              <Box display="flex" alignItems="center" justifyContent="space-between" mb={ 3 }>
                <IconButton href="/appointments" aria-label="Back">
                  <ArrowBackIcon />
                </IconButton>
                <Typography variant="h5" fontWeight="bold">
                  Appointment Details
                </Typography>
                <Box width={ 40 } />
              </Box>

              { loading ? (
                <Box display="flex" justifyContent="center" alignItems="center" minHeight="150px">
                  <CircularProgress size="2rem" />
                </Box>
              ) : (
                <>
                  <Grid2 container spacing={ 3 }>
                    <Grid2 item xs={ 12 } sm={ 4 }>
                      <Label>Status:</Label>
                      <Value>{ appointment.status }</Value>
                    </Grid2>
                    <Grid2 item xs={ 12 } sm={ 4 }>
                      <Label>Course:</Label>
                      <Value>{ appointment.course }</Value>
                    </Grid2>
                    <Grid2 item xs={ 12 } sm={ 4 }>
                      <Label>Date:</Label>
                      <Value>{ appointment.date }</Value>
                    </Grid2>
                    <Grid2 item xs={ 12 } sm={ 4 }>
                      <Label>Start Time:</Label>
                      <Value>{ formatTime(appointment.start) }</Value>
                    </Grid2>
                    <Grid2 item xs={ 12 } sm={ 4 }>
                      <Label>End Time:</Label>
                      <Value>{ formatTime(appointment.end) }</Value>
                    </Grid2>
                    { role == "Student" &&
                      <Grid2 item xs={ 12 } sm={ 4 }>
                        <Label>Tutor:</Label>
                        <Value>{ appointment.tutor }</Value>
                      </Grid2> }
                    { role == "Tutor" &&
                      <Grid2 item xs={ 12 } sm={ 4 }>
                        <Label>Student:</Label>
                        <Value>{ appointment.student }</Value>
                      </Grid2> }
                    { appointment.location != "Zoom" &&
                      <Grid2 item xs={ 12 } sm={ 4 }>
                        <Label>Location:</Label>
                        <Value>{ appointment.location }</Value>
                      </Grid2> }
                    { appointment.location == "Zoom" &&
                      <Grid2 item xs={ 12 } sm={ 4 }>
                        <Label>Location:</Label>
                        { appointment.link &&
                          <Value><a href={ appointment.link } target="_blank" rel="noopener noreferrer">
                            { appointment.link }
                          </a></Value> }
                        { !appointment.link &&
                          <Value>{ "Zoom - Link will be available 5 minutes before the appointment." }</Value> }
                      </Grid2> }
                  </Grid2>

                  <Box mt={ 4 } display="flex" justifyContent="center">
                    { !isPastAppointment() && (
                      <Button
                        variant="contained"
                        color="secondary"
                        onClick={ handleCancelClick }
                        sx={ { padding: '10px 20px', fontWeight: 'bold' } }
                      >
                        Cancel Appointment
                      </Button>
                    ) }
                    { (role == "Tutor" && isPastAppointment() && appointment.status == "Scheduled") && (
                      <>
                        <Button
                          variant="contained"
                          onClick={ (e) => changeAppointmentStatus("Completed") }
                          sx={ { padding: '10px 20px', fontWeight: 'bold', backgroundColor: 'green !important' } }
                        >
                          Student Came In
                        </Button>
                        <Button
                          variant="contained"
                          color="secondary"
                          onClick={ (e) => changeAppointmentStatus("No Show") }
                          sx={ { padding: '10px 20px', fontWeight: 'bold', backgroundColor: 'darkred !important' } }
                        >
                          Student Did Not Come In
                        </Button>
                      </>
                    ) }
                  </Box>
                </>) }
            </StyledPaper>

            {/* Confirmation Dialog */ }
            <Dialog
              open={ confirmOpen }
              onClose={ handleConfirmClose }
              aria-labelledby="confirm-dialog-title"
              aria-describedby="confirm-dialog-description"
            >
              <DialogTitle id="confirm-dialog-title">
                Confirm Cancellation
              </DialogTitle>
              <DialogContent>
                <DialogContentText id="confirm-dialog-description">
                  Are you sure you want to cancel this appointment? This action cannot be undone.
                </DialogContentText>
              </DialogContent>
              <DialogActions>
                <Button onClick={ handleConfirmCancel } color="error" variant="outlined">
                  Yes, Cancel
                </Button>
                <Button onClick={ handleConfirmClose } color="success" variant="outlined" autoFocus>
                  Keep Appointment
                </Button>
              </DialogActions>
            </Dialog>
          </Container>
        </>
      )
      }
    </div>
  );
}

export default SingleAppointment;
