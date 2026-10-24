const Customer = require("../models/customer.model")
const Vehicle = require("../models/vehicle.model")

const createVehicle = async (req,res)=>{
  try {
    const {customerId, registrationNumber , vehicleType} = req.body

    if(!customerId || !registrationNumber?.trim() || !vehicleType){
      return res.status(400).json({
        success:false,
        message:"Customer ID , registration number and vehicle type are required",
      })
    }

    const validTypes = [
      "two-wheeler",
      "three-wheeler",
      "four-wheeler",
      "commercial",
      "other"
    ];

    if(!validTypes.includes(vehicleType)){
      return res.status(400).json({
        success:false,
        message:"Invalid vehicle type"
      })
    }

    const customer = await Customer.findById(customerId)

    if(!customer){
      return res.status(404).json({
        success:false,
        message:"Customer not found",
      })
    }

    const vehicle = await Vehicle.create({
      customerId,
      registrationNumber: registrationNumber.trim().toUpperCase(),
      vehicleType
    })

    return res.status(201).json({
      success:true,
      message:"Vehicle created successfully",
      data: vehicle
    })

  } catch (error) {
    if(error.name === "ValidationError" || error.name === "CastError"){
      return res.status(400).json({
        success:false,
        message:"Invalid vehicle data"
      })
    }
    console.error("Create vehicle error:",error.message);

    return res.status(500).json({
      success:false,
      message:"Unable to create vehicle"
    })
  }
}

const getVehicles = async (req,res)=>{
  try {
    const vehicles = await Vehicle.find()
    .populate("customerId","name phone")
    .sort({createdAt:-1})
    .lean()

    return res.status(200).json({
      success:true,
      count:vehicles.length,
      data:vehicles,
    });
  } catch (error) {
    console.error("Get vehicles error:", error.message);

    return res.status(500).json({
      success:false,
      message:"Unable to retrieve vehicles"
    })
  }
}


const updateVehicle = async (req, res) => {
  try {
    const { id } = req.params;
    const { customerId, registrationNumber, vehicleType } = req.body;

    const vehicle = await Vehicle.findById(id);

    if (!vehicle) {
      return res.status(404).json({
        success: false,
        message: "Vehicle not found",
      });
    }

    const validTypes = [
      "two-wheeler",
      "three-wheeler",
      "four-wheeler",
      "commercial",
      "other",
    ];

    // Update owner only when supplied.
    if (customerId !== undefined) {
      if (
        typeof customerId !== "string" ||
        !customerId.trim()
      ) {
        return res.status(400).json({
          success: false,
          message: "Valid customer ID is required",
        });
      }

      const customer = await Customer.findById(customerId);

      if (!customer) {
        return res.status(404).json({
          success: false,
          message: "Customer not found",
        });
      }

      vehicle.customerId = customer._id;
    }

    if (registrationNumber !== undefined) {
      if (
        typeof registrationNumber !== "string" ||
        !registrationNumber.trim()
      ) {
        return res.status(400).json({
          success: false,
          message: "Registration number is required",
        });
      }

      vehicle.registrationNumber = registrationNumber.trim().toUpperCase();
    }

    if (vehicleType !== undefined) {
      if (!validTypes.includes(vehicleType)) {
        return res.status(400).json({
          success: false,
          message: "Invalid vehicle type",
        });
      }

      vehicle.vehicleType = vehicleType;
    }

    await vehicle.save();

    return res.status(200).json({
      success: true,
      message: "Vehicle updated successfully",
      data: vehicle,
    });
  } catch (error) {
    if (
      error.name === "ValidationError" ||
      error.name === "CastError"
    ) {
      return res.status(400).json({
        success: false,
        message: "Invalid vehicle data or ID",
      });
    }

    console.error("Update vehicle error:", error.message);

    return res.status(500).json({
      success: false,
      message: "Unable to update vehicle",
    });
  }
};


const deleteVehicle = async (req, res) => {
  try {
    const { id } = req.params;

    const vehicle = await Vehicle.findById(id);

    if (!vehicle) {
      return res.status(404).json({
        success: false,
        message: "Vehicle not found",
      });
    }

    await vehicle.deleteOne();

    return res.status(200).json({
      success: true,
      message: "Vehicle deleted successfully",
      data: {
        id: vehicle._id,
      },
    });
  } catch (error) {
    if (error.name === "CastError") {
      return res.status(400).json({
        success: false,
        message: "Invalid vehicle ID",
      });
    }

    console.error("Delete vehicle error:", error);

    return res.status(500).json({
      success: false,
      message: "Unable to delete vehicle",
    });
  }
};



module.exports = {
  createVehicle,
  getVehicles,
  updateVehicle,
  deleteVehicle
}