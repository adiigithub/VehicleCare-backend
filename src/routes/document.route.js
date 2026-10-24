const express = require("express")

const {
  createDocument,
  getDocuments,
  updateDocumentStatus,
  updateDocument,
  deleteDocument,
} = require("../controllers/document.controller");

const router = express.Router();

router.post("/", createDocument);
router.get("/", getDocuments);
router.patch("/:id/status", updateDocumentStatus);
router.patch("/:id", updateDocument);
router.delete("/:id", deleteDocument);

module.exports = router