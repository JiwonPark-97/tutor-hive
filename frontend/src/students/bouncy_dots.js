import React from "react";
import { Box, Typography } from "@mui/material";

function BouncyDots() {
  return (
    <Box sx={{ display: "flex", alignItems: "center" }}>
      <Typography
        sx={{
          animation: "bounce 1.4s infinite",
          fontSize: "2rem",
          margin: "0 4px",
        }}
      >
        .
      </Typography>
      <Typography
        sx={{
          animation: "bounce 1.4s infinite 0.2s",
          fontSize: "2rem",
          margin: "0 4px",
        }}
      >
        .
      </Typography>
      <Typography
        sx={{
          animation: "bounce 1.4s infinite 0.4s",
          fontSize: "2rem",
          margin: "0 4px",
        }}
      >
        .
      </Typography>

      {/* Define the bounce animation */}
      <style jsx>{`
        @keyframes bounce {
          0% {
            transform: translateY(0);
          }
          50% {
            transform: translateY(-10px);
          }
          100% {
            transform: translateY(0);
          }
        }
      `}</style>
    </Box>
  );
}

export default BouncyDots;
