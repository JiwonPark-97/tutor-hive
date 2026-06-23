import React from "react";
import { Box, Button, Typography, Modal, Card, CardContent, Grid, Divider } from '@mui/material';
import axios from 'axios';
import NProgress from "nprogress";
import "nprogress/nprogress.css";

const API_BASE_URL = 'http://localhost:8000';

const modalStyle = {
  position: 'absolute',
  top: '50%',
  left: '50%',
  transform: 'translate(-50%, -50%)',
  width: 450,
  bgcolor: 'background.paper',
  borderRadius: 2,
};

export default function ApptModal({ open, handleClose, event, currentCourse }) {
  const startDate = new Date(event.start);
  const endDate = new Date(event.end);

  const formattedStartDate = startDate.toLocaleDateString('en-US', { timeZone: 'UTC', year: 'numeric', month: 'short', day: 'numeric' });
  const formattedStartTime = startDate.toLocaleTimeString('en-US', { timeZone: 'UTC', hour: '2-digit', minute: '2-digit', hour12: true });
  const formattedEndTime = endDate.toLocaleTimeString('en-US', { timeZone: 'UTC', hour: '2-digit', minute: '2-digit', hour12: true });

  const tutorName = event.extendedProps?.tutor || 'Unknown Tutor';
  const location = event.extendedProps?.location || 'Unknown Location';
  const token = localStorage.getItem('access_token');
  const parts = event.title.split(":");
  const courseDetails = parts[1].trim();

  const handleConfirm = async () =>
  {
    NProgress.start();
    const appointmentDate = event.start.toISOString().split('T')[0];
    const eventData = {
      status: "Scheduled",
      apDate: appointmentDate,
      start: event.start,
      end: event.end,
      courseID: currentCourse,
      tutorID: event.extendedProps.tutorID,
      location: location
      // TODO: check if this tutorID is the authid or the uid
    };
    console.log(eventData.location);

    try
    {
      await axios.post(`${ API_BASE_URL }/api/createAppointment/`, eventData, {
        headers: { Authorization: `Bearer ${ token }` },
      });
      NProgress.done();
      handleClose();
    } catch (error) {
      alert(error.response?.data?.error || 'Failed to create an appointment. Please try again.');
      console.error('Error making POST request:', error);
      NProgress.done();
      handleClose();
    }
  };

  return (
    <Modal open={open} onClose={handleClose}>
      <Box sx={modalStyle}>
        <Card>
          <CardContent>
            <Typography variant="h6" sx={{ fontWeight: 'bold', mb: 2, textAlign: 'center' }}>
              Appointment Details
            </Typography>
            <Divider sx={{ mb: 2 }} />

            {/* Grid Layout for Alignment */}
            <Grid container spacing={1}>
              <Grid item xs={4}>
                <Typography fontWeight="bold">Course:</Typography>
              </Grid>
              <Grid item xs={8}>
                <Typography>{courseDetails}</Typography>
              </Grid>

              <Grid item xs={4}>
                <Typography fontWeight="bold">Tutor:</Typography>
              </Grid>
              <Grid item xs={8}>
                <Typography>{tutorName}</Typography>
              </Grid>

              <Grid item xs={4}>
                <Typography fontWeight="bold">Date:</Typography>
              </Grid>
              <Grid item xs={8}>
                <Typography>{formattedStartDate}</Typography>
              </Grid>

              <Grid item xs={4}>
                <Typography fontWeight="bold">Start Time:</Typography>
              </Grid>
              <Grid item xs={8}>
                <Typography>{formattedStartTime}</Typography>
              </Grid>

              <Grid item xs={4}>
                <Typography fontWeight="bold">End Time:</Typography>
              </Grid>
              <Grid item xs={8}>
                <Typography>{formattedEndTime}</Typography>
              </Grid>

              <Grid item xs={4}>
                <Typography fontWeight="bold">Location:</Typography>
              </Grid>
              <Grid item xs={8}>
                <Typography>{location}</Typography>
              </Grid>
            </Grid>

            <Divider sx={{ mt: 2, mb: 2 }} />

            {/* Buttons */}
            <Box sx={{ display: 'flex', justifyContent: 'center', gap: 2 }}>
              <Button variant="contained" color="primary" onClick={handleConfirm}>
                Confirm
              </Button>
              <Button variant="outlined" color="black" onClick={handleClose}>
                Close
              </Button>
            </Box>
          </CardContent>
        </Card>
      </Box>
    </Modal>
  );
}
