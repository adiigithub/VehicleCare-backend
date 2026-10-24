const mongoose = require("mongoose")

const documentSchema = new mongoose.Schema({
  vehicleId:{
    type:mongoose.Schema.Types.ObjectId,
    ref:"Vehicle",
    required:[true,"Vehicle ID is required"],
    index: true,
  },

  documentType:{
    type:String,
    enum:["insurance","puc"],
    required:[true,"Document type is required"],
  },

  expiryDate:{
    type: Date,
    required:[true,"Expiry date is required"]
  },

  status:{
    type:String,
    enum:["active","expired","renewal-pending","renewed"],
    default:"active",
  }
},{timestamps:true})

documentSchema.index({vehicleId:1,documentType:1});

module.exports = mongoose.model("Document", documentSchema)