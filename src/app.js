const express = require("express")
const cors = require("cors")
const customerRoutes = require("./routes/customer.routes")
const vehicleRoutes = require("./routes/vehicle.routes")
const documentRoutes = require("./routes/document.route")
const dashboardRoutes = require("./routes/dashboard.routes")
const portalRoutes = require("./routes/portal.route");
const authRoutes = require("./routes/auth.routes");
const { requireAdmin } = require("./middleware/auth.middleware");
const exportRoutes = require("./routes/export.routes");
const connectDB = require("./config/db");

const app = express()



app.use(express.json())
app.use(cors({
  origin:["http://localhost:5173",
   "https://vehicle-care-frontend.vercel.app"]
}))

app.use(async (req, res, next) => {
  try {
    await connectDB();
    next();
  } catch (error) {
    return res.status(503).json({
      success: false,
      message: "Database connection unavailable",
    });
  }
});

app.use("/api/auth", authRoutes);
app.use("/api/export", exportRoutes);
app.use("/api/customers",requireAdmin,customerRoutes);
app.use("/api/vehicles",requireAdmin,vehicleRoutes)
app.use("/api/documents",requireAdmin,documentRoutes)
app.use("/api/dashboard",requireAdmin,dashboardRoutes)


app.use("/api/portal" ,portalRoutes);

app.get("/",(req,res)=>{
  res.json({
    success:true,
    message:"Vehicle Care Api is running"
  })
})

app.get("/api/health",(req,res)=>{
  res.status(200).json({
    success:true,
    message:"Server is healthy"
  })
})


module.exports = app;