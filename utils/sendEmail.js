const nodemailer = require('nodemailer');

const sendEmail = async (to, subject, text) => {
  try {
    console.log('sendEmail - Sending email to:', to);
    const transporter = nodemailer.createTransport({
      service: process.env.EMAIL_SERVICE,
      auth: {
        user: process.env.EMAIL_USER,
        pass: process.env.EMAIL_PASS
      }
    });

    const mailOptions = {
      from: process.env.EMAIL_USER,
      to,
      subject,
      text
    };

    const info = await transporter.sendMail(mailOptions);
    console.log('sendEmail - Email sent:', info.response);
    return info;
  } catch (err) {
    console.error('sendEmail - Error:', err.message);
    throw new Error('Failed to send email: ' + err.message);
  }
};

module.exports = sendEmail;