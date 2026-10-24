const Customer = require("../models/customer.model")
const Vehicle = require("../models/vehicle.model")
const Document = require("../models/Document.model")
const {
  syncDocumentStatuses,
} = require("../services/documentStatus.service");


const getDashboardSummary = async(req,res)=>{
  try {

       await syncDocumentStatuses();
    const now = new Date();

    const today = new Date(Date.UTC(
      now.getUTCFullYear(),
      now.getUTCMonth(),
      now.getUTCDate()
    ));

    const nextDay = (days)=>{
      const date = new Date(today);
      date.setUTCDate(date.getUTCDate()+days);
      return date;
    };

    const [
      totalCustomers,
      totalVehicles,
      totalDocuments,
      expiredDocuments,
      expiringIn7Days,
      expiringIn15Days,
      expiringIn30Days,
    ] = await Promise.all([
      Customer.countDocuments(),
      Vehicle.countDocuments(),
      Document.countDocuments(),

      Document.countDocuments({
        expiryDate:{$lt:today},
      }),

      Document.countDocuments({
        expiryDate:{
          $gte:today,
          $lt:nextDay(7)
        }
      }),
        Document.countDocuments({
        expiryDate:{
          $gte:today,
          $lt:nextDay(15)
        }
      }),
        Document.countDocuments({
        expiryDate:{
          $gte:today,
          $lt:nextDay(30)
        }
      })
    ])
      return res.status(200).json({
      success: true,
      data: {
        totalCustomers,
        totalVehicles,
        totalDocuments,
        expiredDocuments,
        expiringIn7Days,
        expiringIn15Days,
        expiringIn30Days,
      },
    });
  } catch (error) {
     console.error("Dashboard summary error:", error.message);

    return res.status(500).json({
      success: false,
      message: "Unable to retrieve dashboard summary",
    });
  }
}

module.exports = { getDashboardSummary };
