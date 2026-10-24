const Customer = require('../models/customer.model')

const createCustomer = async (req, res) => {
  try {
    const { name, phone, whatsappConsent, smsConsent } = req.body;

    if (!name?.trim() || !phone?.trim()) {
      return res.status(400).json({
        success: false,
        message: "Name and Phone are required",
      });
    }

    // SMS consent and WhatsApp consent are separate permissions.
    const hasSmsConsent = smsConsent === true;
    const hasWhatsappConsent = whatsappConsent === true;

    const customer = await Customer.create({
      name: name.trim(),
      phone: phone.trim(),

      smsConsent: hasSmsConsent,
      smsConsentAt: hasSmsConsent ? new Date() : null,

      whatsappConsent: hasWhatsappConsent,
      consentAt: hasWhatsappConsent ? new Date() : null,
    });

    return res.status(201).json({
      success: true,
      message: "Customer created successfully",
      data: customer,
    });
  } catch (error) {
    console.error("Create customer error:", error);

    return res.status(500).json({
      success: false,
      message: "Unable to create customer",
    });
  }
};


const getCustomers = async(req,res)=>{
  try {
    const customers = await Customer.find().sort({createdAt:-1}).lean();

    return res.status(200).json({
      success:true,
      count:customers.length,
      data:customers
    })
  } catch (error) {
    console.error("Get customer error:", error.message);

    return res.status(500).json({
      success:false,
      message:"Unable to retrive customers"
    })

  }
}


const updateCustomer = async (req, res) => {
  try {
    const { id } = req.params;
    const { name, phone, whatsappConsent, smsConsent } = req.body;

    const customer = await Customer.findById(id);

    if (!customer) {
      return res.status(404).json({
        success: false,
        message: "Customer not found",
      });
    }

    // Update only the fields supplied in the request.
    if (name !== undefined) {
      if (typeof name !== "string" || !name.trim()) {
        return res.status(400).json({
          success: false,
          message: "Name cannot be empty",
        });
      }

      customer.name = name.trim();
    }

    if (phone !== undefined) {
      if (typeof phone !== "string" || !phone.trim()) {
        return res.status(400).json({
          success: false,
          message: "Phone cannot be empty",
        });
      }

      customer.phone = phone.trim();
    }

    // Consent must be explicit; changing a phone number
    // does not automatically grant messaging permission.
    if (whatsappConsent !== undefined) {
      if (typeof whatsappConsent !== "boolean") {
        return res.status(400).json({
          success: false,
          message: "WhatsApp consent must be true or false",
        });
      }

      if (whatsappConsent !== customer.whatsappConsent) {
        customer.whatsappConsent = whatsappConsent;
        customer.consentAt = whatsappConsent ? new Date() : null;
      }
    }

    if (smsConsent !== undefined) {
      if (typeof smsConsent !== "boolean") {
        return res.status(400).json({
          success: false,
          message: "SMS consent must be true or false",
        });
      }

      if (smsConsent !== customer.smsConsent) {
        customer.smsConsent = smsConsent;
        customer.smsConsentAt = smsConsent ? new Date() : null;
      }
    }

    await customer.save();

    return res.status(200).json({
      success: true,
      message: "Customer updated successfully",
      data: customer,
    });
  } catch (error) {
    console.error("Update customer error:", error);

    if (error.name === "CastError") {
      return res.status(400).json({
        success: false,
        message: "Invalid customer ID",
      });
    }

    return res.status(500).json({
      success: false,
      message: "Unable to update customer",
    });
  }
};


const deleteCustomer = async (req, res) => {
  try {
    const { id } = req.params;

    const customer = await Customer.findById(id);

    if (!customer) {
      return res.status(404).json({
        success: false,
        message: "Customer not found",
      });
    }

    await customer.deleteOne();

    return res.status(200).json({
      success: true,
      message: "Customer deleted successfully",
    });
  } catch (error) {
    console.error("Delete customer error:", error);

    if (error.name === "CastError") {
      return res.status(400).json({
        success: false,
        message: "Invalid customer ID",
      });
    }

    return res.status(500).json({
      success: false,
      message: "Unable to delete customer",
    });
  }
};




module.exports = {
  createCustomer,
  getCustomers,
  updateCustomer,
  deleteCustomer
  
}