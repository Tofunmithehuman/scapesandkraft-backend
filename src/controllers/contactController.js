const { sendContactEmail } = require("../utils/mailer");

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

const submitContact = async (req, res) => {
  const { name, email, message } = req.body;

  if (!name || !email || !message) {
    return res
      .status(400)
      .json({ message: "name, email and message are all required." });
  }
  if (!EMAIL_RE.test(email)) {
    return res
      .status(400)
      .json({ message: "Please provide a valid email address." });
  }
  if (message.length > 5000) {
    return res.status(400).json({ message: "Message is too long." });
  }

  try {
    await sendContactEmail({ name, email, message });
    res.json({ message: "Thanks! We'll get back to you shortly." });
  } catch (err) {
    console.error("Contact email failed:", err.message);
    res
      .status(502)
      .json({
        message:
          "Could not send your message right now. Please try again later.",
      });
  }
};

module.exports = { submitContact };
