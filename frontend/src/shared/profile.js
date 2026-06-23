import Header from "../shared/header";
import '../main.css';
import CircularProgress from '@mui/material/CircularProgress';
import React, { useEffect, useState } from "react";
import { useRole } from '../roleContext';
import axios from "axios";
import
{
  Box, Button, TextField, Dialog, DialogTitle, DialogContent, DialogActions,
  Select,
  MenuItem,
  FormControl,
} from '@mui/material';
import
{
  MDBCol, MDBContainer, MDBRow, MDBCard, MDBCardText, MDBCardBody, MDBCardImage
} from 'mdb-react-ui-kit';
import SaveIcon from '@mui/icons-material/Save'; // Import Save Icon
import AccountBoxIcon from '@mui/icons-material/AccountBox';
import Chatbot from '../students/chatbot.js';

const API_BASE_URL = 'http://localhost:8000';

const Profile = () =>
{
  const [userData, setUserData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [editMode, setEditMode] = useState(false);
  const [editedData, setEditedData] = useState({});
  const [selectedAvatar, setSelectedAvatar] = useState("");
  const [avatars, setAvatars] = useState([]);
  const [avatarDialogOpen, setAvatarDialogOpen] = useState(false);
  const [avatarChanged, setAvatarChanged] = useState(false); // Track avatar change
  const { role, avatar, setAvatar, userFirstName, setUserFirstName } = useRole();
  const [errorMessage, setErrorMessage] = useState("");



  useEffect(() =>
  {
    const token = localStorage.getItem("access_token");

    if (!token)
    {
      console.error("No JWT token found. Redirecting to login...");
      window.location.href = "/";
      return;
    }

    axios.get(`${ API_BASE_URL }/api/profile/`, {
      headers: { Authorization: `Bearer ${ token }` }
    })
      .then((response) =>
      {
        setUserData(response.data);
        setEditedData(response.data);
        setSelectedAvatar(`/static/avatars/avatar${ response.data.avatar }.png`); // Update avatar from backend
        setLoading(false);
      })
      .catch((error) =>
      {
        console.error("Error fetching profile data:", error);
        if (error.response?.status === 401) window.location.href = "/";
        setLoading(false);
      });

    // Load available avatars
    const avatarList = Array.from({ length: 12 }, (_, i) => `/static/avatars/avatar${ i + 1 }.png`);
    setAvatars(avatarList);
  }, [role]);

  const handleAvatarChange = (avatar) =>
  {
    setSelectedAvatar(avatar);
    setAvatarChanged(true); // Show "Save Avatar" button
    setAvatarDialogOpen(false);
  };

  const handleSaveAvatar = () =>
  {
    const token = localStorage.getItem("access_token");

    axios.put(`${ API_BASE_URL }/api/profile/update/`, { profile_picture: selectedAvatar }, {
      headers: {
        Authorization: `Bearer ${ token }`,
        "Content-Type": "application/json"
      }
    })
      .then(response =>
      {
        setUserData(response.data);
        setAvatar(selectedAvatar);
        setAvatarChanged(false); // Hide "Save Avatar" button after saving
      })
      .catch(error => console.error("Error updating avatar:", error));
  };

  const handleSaveProfile = () =>
  {
    const token = localStorage.getItem("access_token");

    axios.put(`${ API_BASE_URL }/api/profile/update/`, editedData, {
      headers: {
        Authorization: `Bearer ${ token }`,
        "Content-Type": "application/json",
      }
    })
      .then(response =>
      {
        if (response.data.error)
        {
          setErrorMessage(response.data.error);  // Store error in state
        } else
        {
          setUserData(response.data);
          setEditMode(false);
          setErrorMessage("");  // Clear any previous errors
          setUserFirstName(response.data.user_first_name);
          localStorage.setItem("user_first_name", response.data.user_first_name);
        }
      })
      .catch(error =>
      {
        console.error("Error updating profile:", error);
        setErrorMessage("An error occurred while updating your profile.");
      });
  };

  if (loading)
  {
    return (
      <Box sx={ { display: 'flex', justifyContent: 'center', alignItems: 'center', minHeight: '100vh' } }>
        <CircularProgress size="3rem" />
      </Box>
    );
  }
  if (!userData)
  {
    return <p>Error loading user data</p>;
  }

  const handleLogout = () =>
  {
    localStorage.removeItem("access_token");
    localStorage.removeItem("refresh_token");
    localStorage.removeItem("user_role");
    localStorage.removeItem("potential_role");
    localStorage.removeItem("user_avatar")
    localStorage.removeItem("user_first_name")
    localStorage.removeItem("user_last_name");
    window.location.href = "/";
  };

  return (
    <>
    {role=="Student" &&(<Chatbot/>)}
    <section style={{ backgroundColor: '#eee' }}>
      <MDBContainer className="py-5">
        <MDBRow>
          <MDBCol lg="4">
            <MDBCard className="mb-4 text-center">
              <MDBCardBody>
                <MDBCardImage
                  src={ selectedAvatar || <AccountBoxIcon style={ { fontSize: '40px', color: 'black' } } /> }
                  alt="Profile Avatar"
                  className="rounded-circle"
                  style={ { width: '150px', cursor: "pointer" } }
                  fluid
                  onClick={ () => setAvatarDialogOpen(true) }
                />
                <p className="text-muted mb-1">{ userData.user_role }</p>
                <p className="text-muted mb-4">User Dashboard</p>
                <hr />
                { userData.is_student_tutor && (
                  <p className="text-success">You are both a Student and a Tutor!</p>
                ) }
                { userData.is_tutor_admin && (
                  <p className="text-warning">You are both a Tutor and an Admin!</p>
                ) }
                { userData.is_admin && (
                  <p className="text-danger">You have Administrator Privileges!</p>
                ) }
                <div style={ { display: "flex", gap: "1rem", justifyContent: "flex-end" } }>
                  <Button variant="outlined" color="primary" onClick={ () => setAvatarDialogOpen(true) }>
                    Change Avatar
                  </Button>
                  { avatarChanged && (
                    <Button
                      variant="contained"
                      color="success"
                      startIcon={ <SaveIcon /> }
                      onClick={ handleSaveAvatar }
                    >
                      Save
                    </Button>
                  ) }
                </div>
              </MDBCardBody>
            </MDBCard>
          </MDBCol>

          <MDBCol lg="8">
            <MDBCard className="mb-4">
              <MDBCardBody>
                <MDBRow>
                  <MDBCol sm="3"><MDBCardText>Full Name</MDBCardText></MDBCol>
                  <MDBCol sm="9">
                    { editMode ? (
                      <TextField fullWidth name="user_full_name" label="Full Name" value={ editedData.user_full_name } onChange={ (e) => setEditedData({ ...editedData, user_full_name: e.target.value }) } margin="dense" />
                    ) : (
                      <MDBCardText className="text-muted">{ userData.user_full_name }</MDBCardText>
                    ) }
                  </MDBCol>
                </MDBRow>
                <hr />
                <MDBRow>
                  { errorMessage && <p style={ { color: "red" } }>{ errorMessage }</p> }

                  <MDBCol sm="3"><MDBCardText>Email</MDBCardText></MDBCol>
                  <MDBCol sm="9">
                    { editMode ? (
                      <TextField fullWidth name="email" label="Email" value={ editedData.email } onChange={ (e) => setEditedData({ ...editedData, email: e.target.value }) } margin="dense" />
                    ) : (
                      <MDBCardText className="text-muted">{ userData.email }</MDBCardText>
                    ) }
                  </MDBCol>
                </MDBRow>
                <hr />
                <MDBRow>
                  <MDBCol sm="3"><MDBCardText>Role</MDBCardText></MDBCol>
                  <MDBCol sm="9"><MDBCardText className="text-muted">{ userData.user_role }</MDBCardText></MDBCol>
                </MDBRow>
                <hr />
                { (userData.user_role == "Tutor" || userData.is_student_tutor || userData.is_tutor_admin) && (
                  <MDBRow>
                    { errorMessage && <p style={ { color: "red" } }>{ errorMessage }</p> }

                    <MDBCol sm="3"><MDBCardText>Default Location</MDBCardText></MDBCol>
                    <MDBCol sm="9">
                      { editMode ? (
                        <FormControl size="small" fullWidth>
                          <Select
                            value={ editedData.default_location }
                            onChange={ (e) => setEditedData({ ...editedData, default_location: e.target.value }) }
                          >
                            <MenuItem value={ userData.default_location }>{ userData.default_location }</MenuItem>
                            { userData.locations.map((item, index) => (
                              <MenuItem value={ item }>{ item }</MenuItem>
                            )) }
                            { (userData.default_location != "No Default Location") &&
                              (<MenuItem value="No Default Location">No Default Location</MenuItem>)
                            }
                          </Select>
                        </FormControl>
                      ) : (
                        <MDBCardText className="text-muted">{ userData.default_location }</MDBCardText>
                      ) }
                    </MDBCol>
                  </MDBRow>
                ) }
                { (userData.user_role == "Tutor" || userData.is_student_tutor || userData.is_tutor_admin) && (
                  <hr />
                ) }
                { (userData.user_role == "Tutor" || userData.is_student_tutor || userData.is_tutor_admin) && (
                  <MDBRow>
                    { errorMessage && <p style={ { color: "red" } }>{ errorMessage }</p> }

                    <MDBCol sm="3"><MDBCardText>Zoom Link</MDBCardText></MDBCol>
                    <MDBCol sm="9">
                      { editMode ? (
                        <TextField fullWidth name="zoom_link" label="Zoom Link" value={ editedData.zoom_link } onChange={ (e) => setEditedData({ ...editedData, zoom_link: e.target.value }) } margin="dense" />
                      ) : (
                        <MDBCardText className="text-muted">{ <a href={ userData.zoom_link }>{ userData.zoom_link }</a> }</MDBCardText>
                      ) }
                    </MDBCol>
                  </MDBRow>
                ) }
                <div className="d-flex justify-content-end">
                  { editMode ? (
                    <>
                      <Button variant="contained" color="primary" onClick={ handleSaveProfile } sx={ { mr: 1 } }>Save</Button>
                      <Button variant="outlined" color="secondary" onClick={ () => setEditMode(false) }>Cancel</Button>
                    </>
                  ) : (
                    <Button variant="contained" color="warning" onClick={ () => setEditMode(true) }>Edit Profile</Button>
                  ) }
                </div>
              </MDBCardBody>
            </MDBCard>
            <Button
              variant="contained"
              color="error"
              fullWidth
              onClick={ handleLogout }
            >
              Log Out
            </Button>
          </MDBCol>
        </MDBRow>
      </MDBContainer>
      {/* Avatar Selection Dialog */ }
      <Dialog open={ avatarDialogOpen } onClose={ () => setAvatarDialogOpen(false) }>
        <DialogTitle>Choose an Avatar</DialogTitle>
        <DialogContent sx={ { display: "flex", flexWrap: "wrap", justifyContent: "center" } }>
          { avatars.map((avatar, index) => (
            <img key={ index } src={ avatar } alt={ `Avatar ${ index + 1 }` }
              style={ {
                width: "80px", height: "80px", margin: "10px", borderRadius: "50%", cursor: "pointer",
                border: selectedAvatar === avatar ? "3px solid blue" : "none"
              } }
              onClick={ () => handleAvatarChange(avatar) }
            />
          )) }
        </DialogContent>
        <DialogActions>
          <Button onClick={ () => setAvatarDialogOpen(false) }>Cancel</Button>
        </DialogActions>
      </Dialog>
    </section>
    </>
  );
};

// const handleLogout = () => {
//   localStorage.removeItem("access_token");
//   localStorage.removeItem("refresh_token");
//   localStorage.removeItem("user_role");
//   localStorage.removeItem("potential_role");
//   localStorage.removeItem("user_avatar")
//   setAvatar(null);
//   window.location.href = "/";
// };

export default Profile;
