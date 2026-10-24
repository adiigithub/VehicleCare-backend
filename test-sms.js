
const { sendSms } = require("./src/services/sms.service");

async function testSms() {
  const result = await sendSms({
    to: "9876543210",
    message:
      "Reminder: Your vehicle insurance is due for renewal. Please contact our shop.",
  });

  console.log("Result:", result);
}

testSms();
