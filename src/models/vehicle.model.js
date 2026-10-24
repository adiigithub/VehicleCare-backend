const mongoose = require("mongoose");

const vehicleSchema = new mongoose.Schema({
  customerId:{
    type:mongoose.Schema.Types.ObjectId,
    ref:"Customer",
    required:[true,"Customer ID is required"],
    index:true,
  },
  registrationNumber:{
    type:String,
    required:[true, "Registration number is required"],
    uppercase:true,
    trim:true,
  },

  vehicleType:{
    type:String,
    enum : [
      "two-wheeler",
      "three-wheeler",
      "four-wheeler",
      "commercial",
      "other",
    ],
    required:[true,"Vehicle type is required"]
  },

},{timestamps:true})

vehicleSchema.index({registrationNumber:1})

module.exports = mongoose.model("Vehicle", vehicleSchema)