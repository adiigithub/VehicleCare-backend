const crypto = require("node:crypto");
const PortalToken = require("../models/PortalToken");

const generateToken = () => {
  return crypto.randomBytes(32).toString("base64url");
};

const hashToken = (token) => {
  return crypto.createHash("sha256").update(token).digest("hex");
};

const createPortalToken = async (customerId) => {
  const token = generateToken();
  const tokenHash = hashToken(token);

  const expiresAt = new Date(
    Date.now() + 7 * 24 * 60 * 60 * 1000
  );

  await PortalToken.create({
    customerId,
    tokenHash,
    expiresAt,
  });

  return { token, expiresAt };
};

module.exports = {
  hashToken,
  createPortalToken,
};