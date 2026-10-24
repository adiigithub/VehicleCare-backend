
async function sendSms({ to, message }) {
  // DEMO MODE: No real SMS is sent.
  console.log("\n========== DEMO SMS ==========");
  console.log("Recipient:", to);
  console.log("Message:", message);
  console.log("Mode: SIMULATION ONLY");
  console.log("==============================\n");

  return {
    success: true,
    simulated: true,
    message: "SMS simulated successfully. No real message was sent.",
  };
}

module.exports = { sendSms };
