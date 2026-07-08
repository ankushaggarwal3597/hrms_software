const nodemailer = require('nodemailer');

// Create a transporter object using SMTP transport
const transporter = nodemailer.createTransport({
    service: 'Gmail',
    auth: {
        user: process.env.EMAIL_USER,
        pass: process.env.EMAIL_PASSWORD
    }
})

// Function to send email
const sendEmail = async (to, subject, text) => {
    try {

        if (!to) {
            return;
        }

        const mailOptions = {
            from: process.env.EMAIL_USER,
            to: to,
            subject: subject,
            text: text
        }

        await transporter.sendMail(mailOptions)
        console.log(`Email sent to ${to}`)
    } catch (error) {
        console.error("Email failed:", error)
    }
}


module.exports = {
    sendEmail
}