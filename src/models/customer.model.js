const mongoose = require("mongoose")

const customerSchema = new mongoose.Schema({
  name:{
    type:String,
    required:[true," Customer name is required"],
    trim:true
  },
  phone:{
    type:String,
    required:[true,"Phone number is required"],
    trim:true
  },
  whatsappConsent:{
    type:Boolean,
    default:false,
  },
  smsConsent: {
  type: Boolean,
  default: false,
},
smsConsentAt: {
  type: Date,
  default: null,
},
  consentAt:{
    type:Date,
    default:null
  }
},{timestamps:true})

module.exports = mongoose.model("Customer",customerSchema)