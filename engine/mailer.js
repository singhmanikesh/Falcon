const nodemailer = require('nodemailer');

const transporter = nodemailer.createTransport({
  host: process.env.MAIL_HOST,
  port: Number(process.env.MAIL_PORT),
  secure: process.env.MAIL_SECURE === 'true',
  auth: {
    user: process.env.MAIL_USER,
    pass: process.env.MAIL_PASS
  }
});

async function sendScanCompletedMail({ to, stats }) {
  await transporter.sendMail({
    from: process.env.MAIL_FROM,
    to,
    subject: '🦅 Falcon Scan Completed',
    text: `
Falcon scan completed

Total targets: ${stats.total}
Success: ${stats.success}
Errors: ${stats.errors}
`,
    html: `
<h2>🦅 Falcon Scan Completed</h2>
<ul>
  <li><b>Total:</b> ${stats.total}</li>
  <li><b>Success:</b> ${stats.success}</li>
  <li><b>Errors:</b> ${stats.errors}</li>
</ul>
`
  });
}

module.exports = { sendScanCompletedMail };
