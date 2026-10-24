
const ExcelJS = require("exceljs");
const Customer = require("../models/customer.model");
const Vehicle = require("../models/vehicle.model");
const Document = require("../models/Document.model");
const {
  syncDocumentStatuses,
} = require("../services/documentStatus.service");


const exportCustomersToExcel = async (req, res) => {
  try {
    await syncDocumentStatuses();
    const [customers, vehicles, documents] = await Promise.all([
      Customer.find().sort({ createdAt: -1 }).lean(),

      Vehicle.find()
        .populate("customerId", "name phone")
        .sort({ createdAt: -1 })
        .lean(),

      Document.find().sort({ expiryDate: 1 }).lean(),
    ]);

    const workbook = new ExcelJS.Workbook();
    workbook.creator = "Vehicle Care";
    workbook.created = new Date();

    // Group vehicles by customer ID.
    const vehiclesByCustomer = new Map();

    for (const vehicle of vehicles) {
      const customerId = vehicle.customerId?._id?.toString();

      if (!customerId) continue;

      if (!vehiclesByCustomer.has(customerId)) {
        vehiclesByCustomer.set(customerId, []);
      }

      vehiclesByCustomer.get(customerId).push(vehicle);
    }

    // Group documents by vehicle ID.
    const documentsByVehicle = new Map();

    for (const document of documents) {
      const vehicleId = document.vehicleId?.toString();

      if (!vehicleId) continue;

      if (!documentsByVehicle.has(vehicleId)) {
        documentsByVehicle.set(vehicleId, []);
      }

      documentsByVehicle.get(vehicleId).push(document);
    }

    // SHEET 1: Customers
    const customerSheet = workbook.addWorksheet("Customers");

    customerSheet.columns = [
      { header: "Customer ID", key: "id", width: 28 },
      { header: "Customer Name", key: "name", width: 25 },
      { header: "Phone", key: "phone", width: 16 },
      { header: "Vehicle Registration Numbers", key: "vehicles", width: 32 },
      { header: "Vehicle Count", key: "vehicleCount", width: 15 },
      { header: "SMS Consent", key: "smsConsent", width: 15 },
      { header: "SMS Consent Date", key: "smsConsentAt", width: 22 },
      { header: "WhatsApp Consent", key: "whatsappConsent", width: 19 },
      { header: "WhatsApp Consent Date", key: "consentAt", width: 24 },
      { header: "Created At", key: "createdAt", width: 22 },
    ];

    for (const customer of customers) {
      const customerVehicles =
        vehiclesByCustomer.get(customer._id.toString()) || [];

      customerSheet.addRow({
        id: customer._id.toString(),
        name: customer.name || "",
        phone: customer.phone || "",
        vehicles:
          customerVehicles
            .map((vehicle) => vehicle.registrationNumber)
            .filter(Boolean)
            .join(", ") || "No vehicle registered",
        vehicleCount: customerVehicles.length,
        smsConsent: customer.smsConsent === true ? "Yes" : "No",
        smsConsentAt: customer.smsConsentAt || "",
        whatsappConsent:
          customer.whatsappConsent === true ? "Yes" : "No",
        consentAt: customer.consentAt || "",
        createdAt: customer.createdAt || "",
      });
    }

    // SHEET 2: One row per vehicle/document combination.
    const vehicleSheet = workbook.addWorksheet("Vehicles & Documents");

    vehicleSheet.columns = [
      { header: "Customer Name", key: "customerName", width: 25 },
      { header: "Phone", key: "phone", width: 16 },
      { header: "Registration Number", key: "registrationNumber", width: 25 },
      { header: "Vehicle Type", key: "vehicleType", width: 20 },
      { header: "Document Type", key: "documentType", width: 18 },
      { header: "Expiry Date", key: "expiryDate", width: 18 },
      { header: "Document Status", key: "status", width: 20 },
    ];

    for (const vehicle of vehicles) {
      const customer = vehicle.customerId;
      const vehicleDocuments =
        documentsByVehicle.get(vehicle._id.toString()) || [];

      // Still export vehicles that have no documents.
      const documentsToExport = vehicleDocuments.length
        ? vehicleDocuments
        : [null];

      for (const document of documentsToExport) {
        vehicleSheet.addRow({
          customerName: customer?.name || "Customer not found",
          phone: customer?.phone || "",
          registrationNumber: vehicle.registrationNumber || "",
          vehicleType: vehicle.vehicleType || "",
          documentType: document?.documentType || "",
          expiryDate: document?.expiryDate || "",
          status: document
  ? new Date(document.expiryDate) < new Date()
    ? "Expired"
    : "Active"
  : "",
        });
      }
    }

    // Style headers and dates.
    for (const sheet of [customerSheet, vehicleSheet]) {
      const header = sheet.getRow(1);
      header.font = { bold: true, color: { argb: "FFFFFFFF" } };
      header.fill = {
        type: "pattern",
        pattern: "solid",
        fgColor: { argb: "FF1D4ED8" },
      };
      header.alignment = { vertical: "middle", wrapText: true };
      header.height = 30;

      sheet.views = [{ state: "frozen", ySplit: 1 }];
      sheet.autoFilter = {
        from: { row: 1, column: 1 },
        to: { row: 1, column: sheet.columnCount },
      };
    }

    customerSheet.getColumn("smsConsentAt").numFmt = "dd-mmm-yyyy hh:mm";
    customerSheet.getColumn("consentAt").numFmt = "dd-mmm-yyyy hh:mm";
    customerSheet.getColumn("createdAt").numFmt = "dd-mmm-yyyy hh:mm";
    vehicleSheet.getColumn("expiryDate").numFmt = "dd-mmm-yyyy";

    const filename = `vehicle-care-customers-${new Date()
      .toISOString()
      .slice(0, 10)}.xlsx`;

    res.setHeader(
      "Content-Type",
      "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"
    );
    res.setHeader(
      "Content-Disposition",
      `attachment; filename="${filename}"`
    );

    await workbook.xlsx.write(res);
    res.end();
  } catch (error) {
    console.error("Excel export error:", error);

    if (!res.headersSent) {
      return res.status(500).json({
        success: false,
        message: "Unable to export customer data",
      });
    }

    res.end();
  }
};

module.exports = { exportCustomersToExcel };
