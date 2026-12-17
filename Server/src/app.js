const express = require("express");
const cors = require("cors");
const cp = require("cookie-parser")
const app = express();
const helmet = require('helmet')
const morgan = require('morgan')
const authrRoutes = require('./router/authRoutes')
const healthRoutes = require("./router/health.routes.js")




app.use(
  cors({
    origin: "http://localhost:5174",
    credentials: true,
  })
);

app.use(express.json());
app.use(cp());
app.use(morgan("dev"));

// api 
// app.use("/api/auth", authrRoutes);
app.use("/api/v1/auth", authrRoutes);
app.use("/api/v1/health", healthRoutes);

app.get("/", (req, res) => {
  res.json({
    success: true,
    message: "Node.js server is running",
  });
});

module.exports = app;
