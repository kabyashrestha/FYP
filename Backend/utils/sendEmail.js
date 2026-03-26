const nodemailer = require("nodemailer");

const transporter = nodemailer.createTransport({
  service: "gmail",
  auth: {
    user: process.env.EMAIL_USER,
    pass: process.env.EMAIL_PASS,
  },
});

/**
 * @param {string} to
 * @param {string} subject
 * @param {string} html
 */
async function sendEmail(to, subject, html) {
  const brand = process.env.APP_BRAND || "Lumina";
  const fromAddress = process.env.EMAIL_USER;
  await transporter.sendMail({
    from: `"${brand}" <${fromAddress}>`,
    to,
    subject,
    html,
  });
}

module.exports = { sendEmail };
