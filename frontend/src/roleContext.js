import React, { createContext, useState, useContext, useEffect } from "react";

const RoleContext = createContext();

export const RoleProvider = ({ children }) => {
  const [role, setRole] = useState(() => localStorage.getItem("user_role") || "Student"); // Default role
  const [session, setSession] = useState(() => {
    const userRole = localStorage.getItem("user_role");
    return !(userRole === "Admin" || userRole === "Tutor");
  });

  // NEW: Add avatar state
  const [avatar, setAvatar] = useState(() => localStorage.getItem("user_avatar") || "/static/default.png");
  const [userFirstName, setUserFirstName] = useState(() => localStorage.getItem("user_first_name") || "");

  // Sync role with localStorage
  useEffect(() => {
    localStorage.setItem("user_role", role);
    const userRole = localStorage.getItem("user_role");
    setSession(!(userRole === "Admin" || userRole === "Tutor"));
  }, [role]);

  useEffect(() => {
    if (avatar) {
      localStorage.setItem("user_avatar", avatar);
    } else {
      localStorage.removeItem("user_avatar"); // Remove if it's null/undefined
    }
  }, [avatar]);
  // Sync avatar with localStorage when updated
  useEffect(() => {
    localStorage.setItem("user_avatar", avatar);
  }, [avatar]);

  useEffect(() => {
    localStorage.setItem("user_first_name", userFirstName);
  }, [userFirstName]);
  return (
    <RoleContext.Provider value={{ role, setRole, session, setSession, avatar, setAvatar, userFirstName, setUserFirstName }}>
      {children}
    </RoleContext.Provider>
  );
};

export const useRole = () => useContext(RoleContext);
