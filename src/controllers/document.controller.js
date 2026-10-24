const Document = require("../models/Document.model")
const Vehicle = require("../models/vehicle.model")
const {
  syncDocumentStatuses,
} = require("../services/documentStatus.service"); 


const createDocument = async(req,res)=>{
  try {
    const {vehicleId,documentType,expiryDate} = req.body

    if(!vehicleId || !documentType || !expiryDate){
      return res.status(400).json({
        success:false,
        message:"Vehicle ID, document type and expiry date are required",
      })
    }

    const validTypes = ["insurance","puc"];

    if(!validTypes.includes(documentType)){
      return res.status(400).json({
        success:false,
        message:"Document type must be insurance or puc",
      })
    }

    const parseDate = new Date(expiryDate);

    if(
      Number.isNaN(parseDate.getTime())|| 
      !/^\d{4}-\d{2}-\d{2}$/.test(expiryDate)||
      parseDate.toISOString().slice(0,10)!==expiryDate
    ){
      return res.status(400).json({
        success:false,
        message:"Expiry date must be a valid YYYY-MM-DD date",
      })
    }

    const vehicle = await Vehicle.findById(vehicleId);

    if(!vehicle){
      return res.status(404).json({
        success:false,
        message:"Vehicle not found"
      });
    }

    const document = await  Document.create({
      vehicleId,
      documentType,
      expiryDate: parseDate,
    })

    return res.status(201).json({
      success: true,
      message:"Document created successfully",
      data: document,
    });

  } catch (error) {
    if(
      error.name === "ValidationError" || 
      error.name === "CastError"
    ){
      return res.status(400).json({
        success:false,
        message:"Invalid document data"
      });
    }

    console.error("Create document error:" ,error.message);

    return res.status(500).json({
      success:false,
      message:"Unable to create document"
    })
  }
};

const getDocuments = async (req, res) => {
  try {
    await syncDocumentStatuses();

    const documents = await Document.find()
      .populate({
        path: "vehicleId",
        select: "registrationNumber vehicleType customerId",
        populate: {
          path: "customerId",
          select: "name phone",
        },
      })
      .sort({ expiryDate: 1 })
      .lean();

    return res.status(200).json({
      success: true,
      count: documents.length,
      data: documents,
    });
  } catch (error) {
    console.error("Get documents error:", error.message);

    return res.status(500).json({
      success: false,
      message: "Unable to retrieve documents",
    });
  }
};

const updateDocumentStatus = async (req, res) => {
  try {
    const { id } = req.params;
    const { status, expiryDate } = req.body;

    const allowedStatuses = [
      "active",
      "expired",
      "renewal-pending",
      "renewed",
    ];

    if (!allowedStatuses.includes(status)) {
      return res.status(400).json({
        success: false,
        message: "Invalid document status",
      });
    }

    const document = await Document.findById(id);

    if (!document) {
      return res.status(404).json({
        success: false,
        message: "Document not found",
      });
    }

    // A completed renewal must include the new expiry date.
    if (status === "renewed") {
      if (!expiryDate) {
        return res.status(400).json({
          success: false,
          message: "Enter the new expiry date",
        });
      }

      const parsedDate = new Date(expiryDate);

      if (
        Number.isNaN(parsedDate.getTime()) ||
        !/^\d{4}-\d{2}-\d{2}$/.test(expiryDate) ||
        parsedDate.toISOString().slice(0, 10) !== expiryDate
      ) {
        return res.status(400).json({
          success: false,
          message: "Expiry date must be a valid YYYY-MM-DD date",
        });
      }

      document.expiryDate = parsedDate;
      // New expiry date is saved; renewal is recorded as completed.
      document.status = "renewed";
    } else {
      document.status = status;
    }

    await document.save();

    return res.status(200).json({
      success: true,
      message: "Document status updated successfully",
      data: document,
    });
  } catch (error) {
    console.error("Update document status error:", error.message);

    return res.status(500).json({
      success: false,
      message: "Unable to update document status",
    });
  }
};


const updateDocument = async (req, res) => {
  try {
    const { id } = req.params;
    const { vehicleId, documentType, expiryDate } = req.body;

    const document = await Document.findById(id);

    if (!document) {
      return res.status(404).json({
        success: false,
        message: "Document not found",
      });
    }

    if (vehicleId !== undefined) {
      const vehicle = await Vehicle.findById(vehicleId);

      if (!vehicle) {
        return res.status(404).json({
          success: false,
          message: "Vehicle not found",
        });
      }

      document.vehicleId = vehicleId;
    }

    if (documentType !== undefined) {
      const validTypes = ["insurance", "puc"];

      if (!validTypes.includes(documentType)) {
        return res.status(400).json({
          success: false,
          message: "Document type must be insurance or puc",
        });
      }

      document.documentType = documentType;
    }

    if (expiryDate !== undefined) {
      const parsedDate = new Date(expiryDate);

      if (
        Number.isNaN(parsedDate.getTime()) ||
        !/^\d{4}-\d{2}-\d{2}$/.test(expiryDate) ||
        parsedDate.toISOString().slice(0, 10) !== expiryDate
      ) {
        return res.status(400).json({
          success: false,
          message: "Expiry date must be a valid YYYY-MM-DD date",
        });
      }

      document.expiryDate = parsedDate;

      // Recalculate status based on the new expiry date.
      document.status = "active";
    }

    await document.save();

    return res.status(200).json({
      success: true,
      message: "Document updated successfully",
      data: document,
    });
  } catch (error) {
    if (error.name === "ValidationError" || error.name === "CastError") {
      return res.status(400).json({
        success: false,
        message: "Invalid document data",
      });
    }

    console.error("Update document error:", error.message);

    return res.status(500).json({
      success: false,
      message: "Unable to update document",
    });
  }
};

const deleteDocument = async (req, res) => {
  try {
    const { id } = req.params;

    const document = await Document.findById(id);

    if (!document) {
      return res.status(404).json({
        success: false,
        message: "Document not found",
      });
    }

    await document.deleteOne();

    return res.status(200).json({
      success: true,
      message: "Document deleted successfully",
    });
  } catch (error) {
    if (error.name === "CastError") {
      return res.status(400).json({
        success: false,
        message: "Invalid document ID",
      });
    }

    console.error("Delete document error:", error.message);

    return res.status(500).json({
      success: false,
      message: "Unable to delete document",
    });
  }
};



module.exports = {
  createDocument,
  getDocuments,
  updateDocumentStatus,
  updateDocument,
  deleteDocument,
};