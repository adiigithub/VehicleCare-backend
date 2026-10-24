
const express = require("express");

const {
  createVehicle,
  getVehicles,
  updateVehicle,
  deleteVehicle,
} = require("../controllers/vehicle.controller");

const router = express.Router();

router.post("/", createVehicle);
router.get("/", getVehicles);
router.patch("/:id", updateVehicle);
router.delete("/:id", deleteVehicle);

module.exports = router;
