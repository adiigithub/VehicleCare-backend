const Customer = require("../models/customer.model");
const Vehicle = require("../models/vehicle.model");
const Document = require("../models/Document.model");
const PortalToken = require("../models/PortalToken");

const {
  hashToken,
  createPortalToken,
} = require("../services/portalToken.service");

// Create a customer portal link.
// This endpoint must be protected by admin authentication before production.
const createCustomerPortalLink = async (req, res) => {
  try {
    const { customerId } = req.params;

    const customer = await Customer.findById(customerId).select("_id");

    if (!customer) {
      return res.status(404).json({
        success: false,
        message: "Customer not found",
      });
    }

    const { token, expiresAt } = await createPortalToken(customerId);

    const baseUrl = process.env.CLIENT_URL || "http://localhost:5173";
    const portalUrl = `${baseUrl}/portal/${token}`;

    return res.status(201).json({
      success: true,
      message: "Customer portal link created",
      data: {
        portalUrl,
        expiresAt,
      },
    });
  } catch (error) {
    console.error("Portal link creation failed:", error.message);

    return res.status(500).json({
      success: false,
      message: "Unable to create customer portal link",
    });
  }
};

// Validate a link and return only the customer's permitted data.
const getCustomerPortal = async (req, res) => {
  try {
    const { token } = req.params;

    if (!token || token.length > 100) {
      return res.status(404).json({
        success: false,
        message: "This link is invalid or expired",
      });
    }

    const tokenHash = hashToken(token);

    const portalToken = await PortalToken.findOne({
      tokenHash,
      revokedAt: null,
      expiresAt: { $gt: new Date() },
    }).select("customerId");

    if (!portalToken) {
      return res.status(404).json({
        success: false,
        message: "This link is invalid or expired",
      });
    }

    const customer = await Customer.findById(portalToken.customerId)
      .select("name")
      .lean();

    if (!customer) {
      return res.status(404).json({
        success: false,
        message: "This link is invalid or expired",
      });
    }

    const vehicles = await Vehicle.find({
      customerId: portalToken.customerId,
    })
      .select("registrationNumber vehicleType")
      .lean();

    const vehicleIds = vehicles.map((vehicle) => vehicle._id);

    const documents = await Document.find({
      vehicleId: { $in: vehicleIds },
    })
      .select("vehicleId documentType expiryDate status")
      .lean();

    const result = vehicles.map((vehicle) => ({
      registrationNumber: vehicle.registrationNumber,
      vehicleType: vehicle.vehicleType,
      documents: documents
        .filter(
          (document) =>
            document.vehicleId.toString() === vehicle._id.toString()
        )
        .map((document) => ({
          documentType: document.documentType,
          expiryDate: document.expiryDate,
          status: document.status,
        })),
    }));

    res.set("Cache-Control", "no-store");
    res.set("Referrer-Policy", "no-referrer");

    return res.status(200).json({
      success: true,
      data: {
        customerName: customer.name,
        vehicles: result,
      },
    });
  } catch (error) {
    console.error("Customer portal error:", error.message);

    return res.status(500).json({
      success: false,
      message: "Unable to retrieve vehicle details",
    });
  }
};

module.exports = {
  createCustomerPortalLink,
  getCustomerPortal,
};