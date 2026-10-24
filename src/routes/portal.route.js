const express = require("express");

const {
  createCustomerPortalLink,
  getCustomerPortal,
} = require("../controllers/portal.controller");

const { requireAdmin } = require("../middleware/auth.middleware")

const router = express.Router();

router.post(
  "/customers/:customerId/link",
  requireAdmin,
  createCustomerPortalLink
);

router.get("/:token", getCustomerPortal);

module.exports = router;