import React, { useEffect, useState, useRef } from 'react';
import { Link } from 'react-router-dom';
import
{
  Button,
  ClickAwayListener,
  Grow,
  Paper,
  Popper,
  MenuItem,
  MenuList,
  Typography,
  Menu,
} from '@mui/material';
import axios from 'axios';
import { useNavigate } from 'react-router-dom';
import AccountBoxIcon from '@mui/icons-material/AccountBox';
import '../main.css';
import NProgress from "nprogress";
import { useRole } from '../roleContext';
import { useLocation } from 'react-router-dom'; // Import useLocation
import HomeIcon from '@mui/icons-material/Home';

function Header({ user_First_Name, isStudentTutor, session_data, is_admin, is_tutor_admin, potential_role }) {
  const { role, setRole, session, setSession, avatar, setAvatar } = useRole();
  const { userFirstName, setUserFirstName } = useRole();
  const [open, setOpen] = useState(false);
  // const [avatar, setAvatar] = useState(localStorage.getItem("user_avatar")); // Get cached avatar
  const anchorRef = useRef(null);
  const history = useNavigate();
  const location = useLocation(); // Get current route
  const [cachedAvatar, setCachedAvatar] = useState(localStorage.getItem("user_avatar"));
  const [cachedFirstName, setCachedFirstName] = useState(localStorage.getItem("user_first_name"));
  const allowedRoles = [];
  const API_BASE_URL = 'http://localhost:8000';
  const [anchorEl, setAnchorEl] = useState(null);
  const isOpen = Boolean(anchorEl);

  const handleClick = (event) => {
    setAnchorEl(event.currentTarget);
  };

  const handleCloseProfile = () => {
    setAnchorEl(null);
  };

  const handleLogout = () => {
    localStorage.removeItem("access_token");
    localStorage.removeItem("refresh_token");
    localStorage.removeItem("user_role");
    localStorage.removeItem("potential_role");
    localStorage.removeItem("user_avatar")
    localStorage.removeItem("user_first_name")
    localStorage.removeItem("user_last_name");
    window.location.href = "/";
  };

  useEffect(() => {
    const fetchAvatar = async () => {
      try {
        const token = localStorage.getItem("access_token");
        const response = await axios.get(`${API_BASE_URL}/api/profile/`, {
          headers: { Authorization: `Bearer ${token}` },
        });
  
        if (response.status === 200) {
          const newAvatarUrl = `/static/avatars/avatar${response.data.avatar}.png`;
          const newFirstName = response.data.user_first_name || "";
          // Only update state and local storage if the avatar has changed
          if (cachedAvatar !== newAvatarUrl) {
            localStorage.setItem("user_avatar", newAvatarUrl);
            setAvatar(newAvatarUrl);
          }
            if (newFirstName !== cachedFirstName) {
              localStorage.setItem("user_first_name", newFirstName);
              setUserFirstName(newFirstName);
              setCachedFirstName(newFirstName);
            }
        }
      } catch (error) {
        console.error("Error fetching profile data:", error);
      }
    };
  
    fetchAvatar(); // Pass the current avatar to compare
  }, [setAvatar, setUserFirstName]); // Dependency ensures re-fetching when `avatar` changes
  

  useEffect(() => {
    // Load cached role and potential role
    const cachedRole = localStorage.getItem("user_role");
    const cachedPotentialRole = localStorage.getItem("potential_role");

    if (cachedRole) setRole(cachedRole);
    if (cachedPotentialRole) allowedRoles.push(cachedPotentialRole);
  }, []);

  const handleToggle = () =>
  {
    setOpen((prevOpen) => !prevOpen);
  };

  const handleClose = (event) =>
  {
    if (anchorRef.current && anchorRef.current.contains(event.target))
    {
      return;
    }
    setOpen(false);
  };

  const handleRoleChange = async (newRole) =>
  {
    try
    {
      NProgress.start();
      const token = localStorage.getItem('access_token');
      if (localStorage.getItem("user_role")!== newRole) {
      const response = await axios.post(
        `${ API_BASE_URL }/api/setRole/`,
        { role: newRole },
        {
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${ token }`,
          },
        }
      );

      if (response.status === 200)
      {
        localStorage.setItem('user_role', newRole);
        localStorage.setItem('potential_role', response.data.potential_role);

        setRole(newRole);
        setSession(response.data.session);

        if (response.data.is_tutor_admin) allowedRoles.push(response.data.potential_role);
        if (response.data.isStudentTutor) allowedRoles.push(response.data.potential_role);
      }
    }
    } catch (error) {
      console.error('Error updating role:', error);
    }
    setOpen(false);
    NProgress.done();
  };

  function handleListKeyDown(event)
  {
    if (event.key === 'Tab' || event.key === 'Escape')
    {
      setOpen(false);
    }
  }

  const prevOpen = useRef(open);
  useEffect(() =>
  {
    if (prevOpen.current === true && open === false)
    {
      anchorRef.current.focus();
    }
    prevOpen.current = open;
  }, [open]);

  useEffect(() => {
    localStorage.setItem("allowed_roles", JSON.stringify(allowedRoles));
  }, [allowedRoles]);

  useEffect(() => {
    const cachedRoles = JSON.parse(localStorage.getItem("allowed_roles")) || [];
    if (cachedRoles.length > 0) {
      allowedRoles.push(...cachedRoles);
    }
  }, []);
  
  if (is_tutor_admin) allowedRoles.push(potential_role);
  if (isStudentTutor) allowedRoles.push(potential_role);
  const isLoginPage = location.pathname === '/'
  const isSignUpPage = location.pathname === '/signup'

  if(isLoginPage | isSignUpPage){
    return (<header>
      <nav>
        <div className="nav_leftside">
            <img src="/static/TH_oval.png" alt="TutorHive" width="55" height="45" />
        </div>
              {/* <Button className="profile_button" variant="contained" color="primary"> */}
                  <AccountBoxIcon style={{ fontSize: '40px', color: 'black' }} />
              {/* </Button> */}
      </nav>
    </header>)
  }

  return (
    <header>
      <nav>
        <div className="nav_leftside">
          {role === "Admin" ? (
            <Link to="/admin/dashboard/">
              <img src="/static/TH_oval.png" alt="TutorHive" width="55" height="45" />
            </Link>
          ) : (
            <Link to="/dashboard/">
              <img src="/static/TH_oval.png" alt="TutorHive" width="55" height="45" />
            </Link>
          )}
        </div>
        {userFirstName? (
          <div className="nav_rightside">
            <Typography variant="h6" className="greeting">
            {userFirstName ? `Hi ${userFirstName}!` : ""}
            </Typography>
            {allowedRoles.length > 0 && (
              <div>
                <Button
                  className='role_button'
                  ref={ anchorRef }
                  aria-controls={ open ? 'role-menu' : undefined }
                  aria-expanded={ open ? 'true' : undefined }
                  aria-haspopup="true"
                  onClick={ handleToggle }
                  variant="outlined"
                  sx={ { marginRight: 2 } }
                >
                  Role: { role }
                </Button>
                <Popper
                  open={ open }
                  anchorEl={ anchorRef.current }
                  role={ undefined }
                  placement="bottom-end"
                  transition
                  disablePortal
                >
                  { ({ TransitionProps, placement }) => (
                    <Grow
                      {...TransitionProps}
                      style={{
                        transformOrigin: placement === 'bottom-end' ? 'right top' : 'right bottom',
                      }}
                    >
                      <Paper>
                        <ClickAwayListener onClickAway={ handleClose }>
                          <MenuList
                            sx={{ paddingTop: "0px", paddingBottom: "0px" }}
                            autoFocusItem={open}
                            id="role-menu"
                            aria-labelledby="role-button"
                            onKeyDown={ handleListKeyDown }
                          >
                            {allowedRoles.map((allowedRole) => (
                              <MenuItem key={allowedRole} onClick={() => handleRoleChange(allowedRole)}>
                                {allowedRole}
                              </MenuItem>
                            )) }
                          </MenuList>
                        </ClickAwayListener>
                      </Paper>
                    </Grow>
                  ) }
                </Popper>
              </div>
            ) }
             {/* Profile Button (without wrapping it in <Link> to prevent issues) */}
             <Button className="profile_button" variant="contained" color="primary" onClick={handleClick} sx={{width: "0px !important"}}>
              {avatar ? (
                <img src={avatar} alt="User Avatar" style={{ width: 40, height: 40, borderRadius: "50%" }} />
              ) : (
                <AccountBoxIcon style={{ fontSize: '40px', color: 'black' }} />
              )}
            </Button>

            {/* Dropdown Menu */}
            <Menu anchorEl={anchorEl} open={isOpen} onClose={handleCloseProfile}>
              <MenuItem onClick={handleCloseProfile}>
                <Link to="/profile/" style={{ textDecoration: "none", color: "inherit" }}>
                  My Profile
                </Link>
              </MenuItem>
              <MenuItem onClick={() => { handleCloseProfile(); handleLogout(); }}>
                Logout
              </MenuItem>
            </Menu>
          </div>
        ) : (
          <>
           <Button className="profile_button" variant="contained" color="primary" onClick={handleClick} sx={{width: "0px !important"}}>
           {avatar ? (
             <img src={avatar} alt="User Avatar" style={{ width: 40, height: 40, borderRadius: "50%" }} />
           ) : (
             <AccountBoxIcon style={{ fontSize: '40px', color: 'black' }} />
           )}
         </Button>

         <Menu anchorEl={anchorEl} open={isOpen} onClose={handleCloseProfile}>
           <MenuItem onClick={handleCloseProfile}>
             <Link to="/profile" style={{ textDecoration: "none", color: "inherit" }}>
               My Profile
             </Link>
           </MenuItem>
           <MenuItem onClick={() => { handleCloseProfile(); handleLogout(); }}>
             Logout
           </MenuItem>
         </Menu>
         </>
        ) }
      </nav>
    </header>
  );
}

export default Header;
