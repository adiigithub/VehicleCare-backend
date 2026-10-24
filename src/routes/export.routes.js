
const express = require("express");
const { requireAdmin } = require("../middleware/auth.middleware");
const {
  exportCustomersToExcel,
} = require("../controllers/export.controller");

const router = express.Router();

router.get("/customers", requireAdmin, exportCustomersToExcel);

module.exports = router;
