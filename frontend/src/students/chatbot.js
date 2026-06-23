import React, { useState, useRef, useEffect } from "react";
import { Box, Paper, TextField, Button, Typography, IconButton, Stack } from "@mui/material";
import SendIcon from "@mui/icons-material/Send";
import ChatIcon from "@mui/icons-material/Chat";
import CloseIcon from "@mui/icons-material/Close";
import RefreshIcon from '@mui/icons-material/Refresh';
import axios from 'axios';
import BouncyDots from "./bouncy_dots";
import dayjs from 'dayjs';

function Chatbot() {
    const [message, setMessage] = useState("");
    const [conversation, setConversation] = useState([
        { sender: "bot", text: "Hello, I'm Grace! How can I help you today?" }
    ]);
    const [isOpen, setIsOpen] = useState(false);
    const API_BASE_URL = "http://localhost:8000";
    const [step, setStep] = useState(0);
    const [selectedCourse, setSelectedCourse] = useState("");
    const [courseID, setCourseID] = useState("");
    const token = localStorage.getItem('access_token');
    const [isLoading, setIsLoading] = useState(false);
    const [locations, setLocations] = useState([]);
    const [selectedLocation, setSelectedLocation] = useState("Any");
    const messagesEndRef = useRef(null);

    useEffect(() => {
        messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
    }, [conversation]);

    const sendMessageWithText = async (text) => {
        if (!text.trim()) return;
        const userMessage = { sender: "user", text };
        setConversation((prev) => [...prev, userMessage]);
        setIsLoading(true);

        if (text.toLowerCase().includes("tutorhive")) {
            const botMessage = {
                sender: "bot",
                text: "TutorHive is an online tutoring platform where students can find tutors for personalized learning sessions. You can schedule an appointment with a tutor based on your needs. You can even join a queue for a specific course and get help from a tutor in real time!"
            };
            setConversation((prev) => [...prev, botMessage]);
            setIsLoading(false);
            return;
        }

        if (step === 0 || (text.toLowerCase().includes("appointment scheduling"))  ) {
            if (text.toLowerCase().includes("appointment scheduling")) {
                setStep(0.5);
                try {
                    const response = await axios.get(`${API_BASE_URL}/api/fetchCourses/`, {
                        headers: { Authorization: `Bearer ${token}` }
                    });

                    const fetchedLocations = response.data.locations || ["Online"];
                    setLocations(fetchedLocations);

                    const locationOptions = (
                        <Stack spacing={1}>
                            {["Any", ...fetchedLocations].map((loc, index) => (
                                <Button
                                    key={index}
                                    variant="outlined"
                                    fullWidth
                                    onClick={() => handleLocationSelection(loc)}
                                >
                                    {loc}
                                </Button>
                            ))}
                        </Stack>
                    );

                    setConversation((prev) => [
                        ...prev,
                        { sender: "bot", text: "I can help you schedule an appointment. First, choose a location:" },
                        { sender: "bot", text: locationOptions }
                    ]);
                } catch (error) {
                    console.error("Error fetching Courses:", error);
                }
                setIsLoading(false);
                return;
            } else {
                console.log("AI CHAT")
                try {
                    setMessage("");
                    setIsLoading(true);
                    const res = await fetch(`${API_BASE_URL}/api/chatbot/`, {
                        method: "POST",
                        headers: { "Content-Type": "application/json" },
                        body: JSON.stringify({ message: text })
                    });
                    const data = await res.json();
                    const botMessage = { sender: "bot", text: data.response };
                    setConversation((prev) => [...prev, botMessage]);
                } catch (error) {
                    console.error("Error contacting chatbot API:", error);
                    const botMessage = { sender: "bot", text: "Sorry, I couldn't process that. Please try again." };
                    setConversation((prev) => [...prev, botMessage]);
                }
                setIsLoading(false);
            }
        }
        else {
            console.log("AI CHAT")
            try {
                setMessage("");
                setIsLoading(true);
                const res = await fetch(`${API_BASE_URL}/api/chatbot/`, {
                    method: "POST",
                    headers: { "Content-Type": "application/json" },
                    body: JSON.stringify({ message: text })
                });
                const data = await res.json();
                const botMessage = { sender: "bot", text: data.response };
                setConversation((prev) => [...prev, botMessage]);
            } catch (error) {
                console.error("Error contacting chatbot API:", error);
                const botMessage = { sender: "bot", text: "Sorry, I couldn't process that. Please try again." };
                setConversation((prev) => [...prev, botMessage]);
            }
            setIsLoading(false);
        }
        setIsLoading(false);
    };

    const handleLocationSelection = (location) => {
        setSelectedLocation(location);
        setConversation((prev) => [
            ...prev,
            { sender: "bot", text: `You've selected ${location} location. Now choose a course:` },
        ]);
        fetchCourses();
    };

    const fetchCourses = async () => {
        setStep(1);
        try {
            const response = await axios.get(`${API_BASE_URL}/api/fetchCourses/`, {
                headers: { Authorization: `Bearer ${token}` }
            });
            const courseOptions = Object.entries(response.data.courses).map(([id, courseName]) => (
                <Button
                    key={id}
                    variant="outlined"
                    fullWidth
                    onClick={() => handleCourseSelection(id, courseName)}
                    sx={{ marginBottom: 1 }}
                >
                    {courseName}
                </Button>
            ));
            setConversation((prev) => [
                ...prev,
                { sender: "bot", text: "Here are the available courses:" },
                { sender: "bot", text: <Stack spacing={1} direction="column">{courseOptions}</Stack> }
            ]);
        } catch (error) {
            console.error("Error fetching courses:", error);
        }
    };

    const handleCourseSelection = async (id, name) => {
        setCourseID(id);
        setSelectedCourse(name);
        setStep(2);
        setConversation((prev) => [...prev, { sender: "bot", text: `You've selected ${name}. Fetching available times...` }]);

        const startDate = dayjs().startOf('week').format('YYYY-MM-DD');
        const endDate = dayjs().add(14, 'day').format('YYYY-MM-DD');

        try {
            const response = await axios.post(`${API_BASE_URL}/api/fetchCourses/`, {
                start_date: startDate,
                end_date: endDate,
                course_id: id,
                coursename: name
            }, {
                headers: {
                    Authorization: `Bearer ${token}`,
                    'Content-Type': 'application/json'
                }
            });

            let availableSlots = response.data.availibilities || [];
            if (selectedLocation !== "Any") {
                availableSlots = availableSlots.filter(slot => slot.location === selectedLocation);
            }

            // If no available slots, show a message
        if (availableSlots.length === 0) {
            const noSlotsMessage = `Sorry, there are no appointments available for ${name} at the location you selected for the next two weeks. Please try a different location or course.`;
            setConversation((prev) => [...prev, { sender: "bot", text: noSlotsMessage }]);
            setStep(0);
            return;
        }

            const slotOptions = (
                <Stack spacing={1} direction="column">
                    {availableSlots.map((slot, index) => (
                        <Button
                            key={index}
                            variant="outlined"
                            fullWidth
                            onClick={() => handleSlotSelection(slot, id)}
                        >
                            {`${slot.tutor} - ${new Date(slot.start).toLocaleString()} to ${new Date(slot.end).toLocaleTimeString()} @ ${slot.location}`}
                        </Button>
                    ))}
                </Stack>
            );

            setConversation((prev) => [...prev, { sender: "bot", text: slotOptions }]);
        } catch (error) {
            console.error("Error fetching available slots:", error);
        }
    };

    const handleSlotSelection = async (slot, id) => {
        const startDate = new Date(slot.start);
        const endDate = new Date(slot.end);
        const startTime = startDate.toLocaleTimeString('en-US', { hour12: false });
        const endTime = endDate.toLocaleTimeString('en-US', { hour12: false });
        const apDate = startDate.toISOString().split('T')[0];
        console.log(selectedCourse);
        const eventData = {
            status: "Scheduled",
            apDate,
            start: startTime,
            end: endTime,
            courseID: id,
            tutorID: slot.tutorID,
            location: slot.location
        };
console.log(eventData);
        try {
            await axios.post(`${API_BASE_URL}/api/createAppointment/`, eventData, {
                headers: { Authorization: `Bearer ${token}` }
            });

            const botResponse = {
                sender: "bot",
                text: `Your appointment is confirmed for ${selectedCourse} at ${startDate} to ${endDate} with ${slot.tutor}.`,
            };
            setConversation((prev) => [...prev, botResponse]);
            setMessage("");
            setStep(0);
        } catch (error) {
            const botResponse = {
                sender: "bot",
                text: `Failed to make an appointment. Please try again and check your calendar for overlaps.`,
            };
            setConversation((prev) => [...prev, botResponse]);
            setMessage("");
            setStep(0);
        }
    };

    const clearChat = () => {
        setConversation([{ sender: "bot", text: "Hello, I'm Grace! How can I help you today?" }]);
        setMessage("");
        setStep(0);
    };

    return (
        <>
            {!isOpen && (
                <IconButton
                    onClick={() => setIsOpen(true)}
                    sx={{ position: "fixed", bottom: 20, right: 20, backgroundColor: "orange", color: "white", '&:hover': { backgroundColor: "#C76E00" }, boxShadow: 3, zIndex: 1000 }}
                >
                    <ChatIcon fontSize='large' />
                </IconButton>
            )}

            {isOpen && (
                <Paper sx={{ position: "fixed", bottom: 20, right: 20, width: 350, height: 450, display: "flex", flexDirection: "column", boxShadow: 5, borderRadius: 2, zIndex: 1000, overflow: "hidden" }}>
                    <Box sx={{ display: "flex", justifyContent: "space-between", alignItems: "center", backgroundColor: "orange", color: "white", padding: 1 }}>
                        <Typography sx={{ ml: 2 }}>Chat with Grace!</Typography>
                        <Box>
                            <IconButton onClick={clearChat} sx={{ color: "white" }}><RefreshIcon /></IconButton>
                            <IconButton onClick={() => setIsOpen(false)} sx={{ color: "white" }}><CloseIcon /></IconButton>
                        </Box>
                    </Box>

                    <Box sx={{ flex: 1, padding: 2, overflowY: "auto", display: "flex", flexDirection: "column" }}>
                        {conversation.map((msg, index) => (
                            <Box key={index} sx={{ display: "flex", justifyContent: msg.sender === "user" ? "flex-end" : "flex-start", marginBottom: 1 }}>
                                <Paper sx={{ padding: 1.5, maxWidth: "75%", backgroundColor: msg.sender === "user" ? "#d1ecf1" : "#f8d7da", borderRadius: 2 }}>
                                    <Typography variant="body2" sx={{ fontSize: "0.875rem" }}>{msg.text}</Typography>
                                </Paper>
                            </Box>
                        ))}
                        {isLoading && (
                            <Box sx={{ display: "flex", justifyContent: "center", marginBottom: 1 }}><BouncyDots /></Box>
                        )}
                        <div ref={messagesEndRef} />
                    </Box>

                    <Box sx={{ padding: 1 }}>
                        <Button variant="outlined" fullWidth onClick={() => sendMessageWithText("Appointment Scheduling")} sx={{ marginBottom: 1 }}>Appointment Scheduling</Button>
                    </Box>

                    <Box sx={{ display: "flex", padding: 1, borderTop: "1px solid #ddd" }}>
                        <TextField
                            fullWidth
                            variant="outlined"
                            size="small"
                            value={message}
                            onChange={(e) => setMessage(e.target.value)}
                            onKeyPress={(e) => e.key === "Enter" && sendMessageWithText(message)}
                            placeholder="Type your message..."
                        />
                        <IconButton onClick={() => sendMessageWithText(message)} color="primary">
                            <SendIcon />
                        </IconButton>
                    </Box>
                </Paper>
            )}
        </>
    );
}

export default Chatbot;
