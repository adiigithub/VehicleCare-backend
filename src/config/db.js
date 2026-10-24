const mongoose = require("mongoose")

const dbConnection = async()=>{
  try {
    await mongoose.connect(process.env.MONGODB);
    console.log("MongoDB connected Successfully")
  } catch (error) {
    console.error("MongoDB connection failed:",error.message);
    process.exit(1);
  }
}

module.exports = dbConnection