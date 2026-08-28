const nodemailer = require("nodemailer");

let transporter = null;

const getTransporter = () => {
  if (transporter) return transporter;

  transporter = nodemailer.createTransport({
    host: process.env.SMTP_HOST,
    port: Number(process.env.SMTP_PORT) || 587,
    secure: String(process.env.SMTP_SECURE) === "true",
    auth: {
      user: process.env.SMTP_USER,
      pass: process.env.SMTP_PASS,
    },
  });

  return transporter;
};

const sendContactEmail = async ({ name, email, message }) => {
  const to = process.env.CONTACT_TO_EMAIL;

  const html = `
    <div style="font-family: sans-serif; line-height: 1.6;">
      <h2>New contact form submission</h2>
      <p><strong>Name:</strong> ${escapeHtml(name)}</p>
      <p><strong>Email:</strong> ${escapeHtml(email)}</p>
      <p><strong>Message:</strong></p>
      <p>${escapeHtml(message).replace(/\n/g, "<br/>")}</p>
    </div>
  `;

  await getTransporter().sendMail({
    from: `"Scapes & Kraft Website" <${process.env.SMTP_USER}>`,
    to,
    replyTo: email,
    subject: `New enquiry from ${name}`,
    html,
  });
};

// minimal HTML escaping so a submitted message can't inject markup into the email
function escapeHtml(str = "") {
  return String(str)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

module.exports = { sendContactEmail };
