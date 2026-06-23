import React, { useState, useEffect } from "react";
import axios from "axios";
import {
  Box,
  CircularProgress,
  Typography,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  Paper,
  TableSortLabel,
  Radio,
  RadioGroup,
  FormControlLabel,
  TextField,
  Collapse,
  Chip,
  IconButton,
} from "@mui/material";
import { ExpandMore, ExpandLess } from "@mui/icons-material";

import { Bar } from "react-chartjs-2";
import {
  Chart as ChartJS,
  CategoryScale,
  LinearScale,
  BarElement,
  Tooltip,
  Legend,
} from "chart.js";
// import { Heatmap } from '@mui/x-charts-pro/Heatmap';
import { HeatMapGrid } from "react-grid-heatmap";

import { useNavigate } from "react-router-dom";
import { useRole } from "../roleContext";
import Header from "../shared/header";
import SideBar from "../shared/sidebar";

ChartJS.register(CategoryScale, LinearScale, BarElement, Tooltip, Legend);

const API_BASE_URL = "http://localhost:8000";

function AdminTutors() {
  const [tutors, setTutors] = useState([]);
  const [userData, setUserData] = useState({});
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [sortConfig, setSortConfig] = useState({ key: "id", direction: "asc" });
  const [chartView, setChartView] = useState("day");
  const [searchQuery, setSearchQuery] = useState("");
  const [expandedIndex, setExpandedIndex] = useState(null);

  const token = localStorage.getItem("access_token");

  const { role } = useRole();
  const [prevRole, setPrevRole] = useState(role); // Track previous role
  const navigate = useNavigate();

  const toggleExpand = (index) => {
    setExpandedIndex(expandedIndex === index ? null : index);
  };

  useEffect(() => {
    const fetchTutors = async () => {
      try {
        const response = await axios.get(`${API_BASE_URL}/api/tutors/`, {
          headers: { Authorization: `Bearer ${token}` },
        });


        setUserData(response.data);
        setTutors(response.data.content || []);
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

    fetchTutors();
  }, [role]);

  useEffect(() => {
    // Redirect ONLY when role changes explicitly
    if (prevRole !== role) {
      if (role === "Tutor" || role === "Student") {
        navigate("/dashboard");
      }
      setPrevRole(role); // Update previous role after handling
    }
  }, [role, prevRole, navigate]);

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
    recommendations = [],
  } = userData;

  const tutorData = tutors.map((tutor) => ({
    name: tutor.name,
    appointments:
      chartView === "day"
        ? tutor.appointments_today
        : chartView === "week"
        ? tutor.appointments_week
        : tutor.appointments_month,
  }));

  const xLabels = ["Mon", "Tue", "Wed", "Thur", "Fri", "Sat", "Sun"];

  // Extract unique time slots from all tutors
  const timeSlots = new Set();
  tutors.forEach((tutor) => {
    Object.entries(tutor.availability).forEach(([day, slots]) => {
      slots.forEach((timeRange) => timeSlots.add(timeRange));
    });
  });

  // Convert to sorted array for Y-axis
  const yLabels = Array.from(timeSlots).sort();

  // Transform the data for HeatMapGrid
  const data = yLabels.map((timeSlot) => {
    return xLabels.map((day) => {
      return tutors.reduce((count, tutor) => {
        return count + (tutor.availability[day]?.includes(timeSlot) ? 1 : 0);
      }, 0);
    });
  });

  const interpolateColor = (ratio) => {
    if (ratio === 0) return "rgba(255, 255, 255, 0)"; // Transparent (or white)

    const startColor = [255, 200, 104]; // #ffc868 (light yellow)
    const endColor = [255, 164, 4]; // #ffa404 (orange)

    // Apply stronger interpolation for better distinction
    const r = Math.round(
      startColor[0] + (endColor[0] - startColor[0]) * Math.pow(ratio, 1.2)
    );
    const g = Math.round(
      startColor[1] + (endColor[1] - startColor[1]) * Math.pow(ratio, 1.2)
    );
    const b = Math.round(
      startColor[2] + (endColor[2] - startColor[2]) * Math.pow(ratio, 1.2)
    );

    return `rgb(${r}, ${g}, ${b})`;
  };

  const chartData = {
    labels: tutorData.map((tutor) => tutor.name),
    datasets: [
      {
        label: `Appointments (${chartView})`,
        data: tutorData.map((tutor) => tutor.appointments),
        borderColor: "rgb(255, 164, 4)",
        backgroundColor: "rgb(255, 210, 130)",
        borderWidth: 1,
      },
    ],
  };

  // Sorting and filtering tutors list
  const filteredTutors = tutors.filter((tutor) =>
    (tutor.name || "").toLowerCase().includes(searchQuery.toLowerCase())
  );

  return (
    <div className="main_content">
      <Box sx={{ height: "auto", paddingBottom: "40px" }}>
        {/* Bar chart & Heatmap */}
        <Box
          sx={{
            display: "flex",
            justifyContent: "center",
            alignItems: "start",
            width: "100%",
            gap: "20px",
            height: "550px",
          }}
        >
          <Box
            sx={{
              width: "50%",
              minWidth: "400px",
              py: "20px",
              height: "500px",
            }}
          >
            {/* Chart View Selector */}
            <Box sx={{ mb: 0 }}>
              <Typography
                variant="h5"
                sx={{
                  // textAlign: "center",
                  mb: "10px",
                  fontWeight: "bold",
                }}
              >
                Most Popular Tutors
              </Typography>
              <RadioGroup
                row
                value={chartView}
                onChange={(e) => setChartView(e.target.value)}
              >
                <FormControlLabel
                  value="day"
                  control={
                    <Radio sx={{ "&.Mui-checked": { color: "#ffa404" } }} />
                  }
                  label="Daily"
                />
                <FormControlLabel
                  value="week"
                  control={
                    <Radio sx={{ "&.Mui-checked": { color: "#ffa404" } }} />
                  }
                  label="Weekly"
                />
                <FormControlLabel
                  value="month"
                  control={
                    <Radio sx={{ "&.Mui-checked": { color: "#ffa404" } }} />
                  }
                  label="Monthly"
                />
              </RadioGroup>
            </Box>

            {/* Bar Chart */}
            <Box sx={{ width: "50%", minWidth: "400px", height: "410px" }}>
              {" "}
              <Bar
                data={chartData}
                options={{ responsive: true, maintainAspectRatio: false }}
              />
            </Box>
          </Box>
          {/* HeatMapGrid */}
          <Box
            sx={{
              width: "50%",
              minWidth: "400px",
              height: "500px",
              // overflowX: "hidden",
              py: "20px",
              ml: "40px",
              display: "flex",
              flexDirection: "column",
              justifyContent: "space-between",
            }}
          >
            <Typography
              variant="h5"
              sx={{
                // textAlign: "center",
                mb: 2,
                paddingtop: "15px",
                paddingBottom: "10px",
                fontWeight: "bold",
              }}
            >
              Tutor Availability
            </Typography>

            <Box sx={{ flexGrow: 1, height: "400px" }}>
              <HeatMapGrid
                data={data}
                xLabels={xLabels}
                yLabels={yLabels}
                style={{ height: "100%", width: "100%" }}
                cellRender={(x, y, value) => (
                  <div
                    title={`Time: ${yLabels[y]}, Day: ${xLabels[x]}, Available Tutors: ${value}`}
                  />
                )}
                xLabelsStyle={() => ({
                  color: "#777",
                  fontSize: ".8rem",
                  transform: "rotate(-45deg)", // Tilt labels 45 degrees
                  textAlign: "right", // Align text to the right so it doesn't overlap
                  whiteSpace: "nowrap", // Prevents text from wrapping
                  marginTop: "20px",
                  // minWidth: "30px", // Ensures enough space for each label
                })}
                yLabelsStyle={() => ({
                  fontSize: ".7rem",
                  textTransform: "uppercase",
                  color: "#777",
                })}
                cellStyle={(_x, _y, ratio) => ({
                  background: interpolateColor(ratio),
                  color: `rgb(0, 0, 0, ${ratio / 2 + 0.4})`,
                })}
                // cellHeight="1.78rem" // Reduce height of each cell
                cellHeight={`${380 / Math.max(yLabels.length, 1)}px`}
                cellWidth="2.5rem" // Reduce width of each cell
                xLabelsPos="bottom"
                borderColor="#e0e0e0"
                // onClick={(x, y) =>
                //   alert(`Clicked ${yLabels[y]} on ${xLabels[x]}`)
                // }
                yLabelsPos="right"
                square={false}
              />
            </Box>
          </Box>
        </Box>

        {/* Hiring Recommendation */}
        <Box sx={{ mt: 1, mb: 5 }}>
          <Typography variant="h5" sx={{ mb: 2, fontWeight: "bold" }}>
            Staffing Coverage
          </Typography>

          {recommendations.length === 0 ? (
            <Typography>
              No courses currently flagged for hiring needs.
            </Typography>
          ) : (
            recommendations.map((rec, idx) => {
              const urgencyColor =
                rec.urgency_level === "Urgent"
                  ? "#e53935"
                  : rec.urgency_level === "Understaffed"
                  ? "#fb8c00"
                  : rec.urgency_level === "Monitor"
                  ? "#fdd835"
                  : "#66bb6a";

              return (
                <Paper
                  key={idx}
                  sx={{
                    mb: 1,
                    borderLeft: `6px solid ${urgencyColor}`,
                    px: 2,
                    py: 1,
                    // backgroundColor: "#fffef8",
                    transition: "all 0.3s ease",
                  }}
                >
                  <Box
                    sx={{
                      display: "flex",
                      justifyContent: "space-between",
                      alignItems: "center",
                      cursor: "pointer",
                    }}
                    onClick={() => toggleExpand(idx)}
                  >
                    <Typography variant="subtitle1" sx={{ fontWeight: 600 }}>
                      <strong>
                        {rec.course_abbr} {rec.course_num}
                      </strong>
                      {rec.course_name ? ` – ${rec.course_name}` : ""}
                    </Typography>
                    <Box sx={{ display: "flex", alignItems: "center", gap: 1 }}>
                      <Chip
                        label={rec.urgency_level}
                        sx={{
                          backgroundColor: urgencyColor,
                          color: "#fff",
                          fontWeight: "bold",
                        }}
                      />
                      <IconButton size="small">
                        {expandedIndex === idx ? (
                          <ExpandLess />
                        ) : (
                          <ExpandMore />
                        )}
                      </IconButton>
                    </Box>
                  </Box>

                  <Collapse in={expandedIndex === idx}>
                    <Box sx={{ mt: 1, ml: 1.5 }}>
                      <Typography variant="body2">
                        Enrolled Students:{" "}
                        <strong>{rec.enrolled_students}</strong>
                      </Typography>
                      <Typography variant="body2">
                        Available Tutors: <strong>{rec.active_tutors}</strong>
                      </Typography>
                      <Typography variant="body2">
                        Appointments (Last Month):{" "}
                        <strong>{rec.appointments_last_month}</strong>
                      </Typography>
                      {/* <Typography variant="body2">
                        Urgency Score: <strong>{rec.urgency_score}</strong>
                      </Typography> */}
                    </Box>
                  </Collapse>
                </Paper>
              );
            })
          )}
        </Box>

        {/* Search Box */}
        <Box
          sx={{
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
            mb: 2,
            mt: 10
          }}
        >
          <Typography variant="h5" sx={{ mb: 0, fontWeight: "bold" }}>All Tutors</Typography>
          <TextField
            label="Search Tutors"
            variant="outlined"
            size="small"
            sx={{
              "& label.Mui-focused": { color: "#666666" }, // Label color when focused
              "& .MuiOutlinedInput-root": {
                // "& fieldset": { borderColor: "#ff5733" }, // Default border color
                // "&:hover fieldset": { borderColor: "#ff784e" }, // Hover border color
                "&.Mui-focused fieldset": { borderColor: "#ffd282" }, // Focus border color
              },
              // input: { color: "#ff5733" }, // Text color inside the input
            }}
            onChange={(e) => setSearchQuery(e.target.value)}
          />{" "}
        </Box>

        {/* Tutors Table */}
        <TableContainer
          component={Paper}
          sx={{ maxHeight: "500px", overflowY: "auto" }}
        >
          <Table size="small">
            <TableHead>
              <TableRow>
                <TableCell>id</TableCell>
                <TableCell>Name</TableCell>
                <TableCell>Appointments</TableCell>
                <TableCell>Is Active</TableCell>
              </TableRow>
            </TableHead>
            <TableBody>
              {filteredTutors.map((tutor) => (
                <TableRow
                  key={tutor.id}
                  onClick={() => {
                    console.log("Navigating to tutor details: ", tutor);
                    console.log("Tutor ID: ", tutor.id);
                    navigate(`/admin/tutors/${tutor.id}`);
                    // navigate(`/admin/tutors/${encodeURIComponent(tutor.id)}`)
                  }}
                  style={{ cursor: "pointer" }}
                >
                  <TableCell
                    sx={{
                      // color: "#1976d2", // Base color (blue)
                      // fontWeight: "bold",
                      // textDecoration: "underline",
                      // cursor: "pointer",
                      "&:hover": { color: "rgb(255, 164, 4)" },
                    }}
                  >
                    {tutor.id}
                  </TableCell>
                  <TableCell
                    sx={{
                      // color: "#1976d2", // Base color (blue)
                      // fontWeight: "bold",
                      // textDecoration: "underline",
                      // cursor: "pointer",
                      "&:hover": { color: "rgb(255, 164, 4)" },
                    }}
                  >
                    {tutor.name}
                  </TableCell>
                  <TableCell
                    sx={{
                      // color: "#1976d2", // Base color (blue)
                      // fontWeight: "bold",
                      // textDecoration: "underline",
                      // cursor: "pointer",
                      "&:hover": { color: "rgb(255, 164, 4)" },
                    }}
                  >
                    {tutor.appointments_month}
                  </TableCell>
                  <TableCell
                    sx={{
                      // color: "#1976d2", // Base color (blue)
                      // fontWeight: "bold",
                      // textDecoration: "underline",
                      // cursor: "pointer",
                      "&:hover": { color: "rgb(255, 164, 4)" },
                      color: tutor.active === "True" ? "green" : "red",
                    }}
                  >
                    {tutor.active == "True" ? "Active" : "Inactive"}
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </TableContainer>
      </Box>
    </div>
  );
}

export default AdminTutors;
