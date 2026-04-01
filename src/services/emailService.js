const nodemailer = require('nodemailer');

// Create transporter
let transporter;

try {
  transporter = nodemailer.createTransport({
    service: 'gmail',
    auth: {
      user: process.env.EMAIL_USER,
      pass: process.env.EMAIL_PASS
    }
  });

  // Verify connection
  transporter.verify((error, success) => {
    if (error) {
      console.error('Email service error:', error);
    } 
  });
} catch (error) {
  console.error('Failed to create email transporter:', error);
}

// Send password reset email
const sendPasswordResetEmail = async (to, username, resetToken) => {
  if (!transporter) {
    console.error('Email transporter not configured');
    return false;
  }
  
  const frontendUrl = process.env.FRONTEND_URL || 'http://localhost:3000';
  const resetLink = `${frontendUrl}/reset-password?token=${resetToken}`;
  
  const mailOptions = {
    from: `"Paltech Accessories" <${process.env.EMAIL_USER}>`,
    to: to,
    subject: 'Password Reset Request - Paltech Accessories',
    html: `
      <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; border: 1px solid #e0e0e0; border-radius: 8px; overflow: hidden;">
        <div style="background: linear-gradient(135deg, #C43A1A 0%, #E05A1F 50%, #F28C28 100%); padding: 20px; text-align: center;">
          <h1 style="color: white; margin: 0;">Paltech Accessories</h1>
        </div>
        <div style="padding: 20px;">
          <h2 style="color: #E05A1F;">Password Reset Request</h2>
          <p>Hello <strong>${username}</strong>,</p>
          <p>We received a request to reset your password for your Paltech Accessories account.</p>
          <p>Click the button below to reset your password:</p>
          <div style="text-align: center; margin: 30px 0;">
            <a href="${resetLink}" 
               style="background-color: #E05A1F; color: white; padding: 12px 24px; 
                      text-decoration: none; border-radius: 5px; display: inline-block;">
              Reset Password
            </a>
          </div>
          <p>Or copy and paste this link in your browser:</p>
          <p style="background-color: #f5f5f5; padding: 10px; word-break: break-all; border-radius: 4px;">
            ${resetLink}
          </p>
          <p>This link will expire in <strong>1 hour</strong>.</p>
          <p>If you didn't request this, please ignore this email.</p>
        </div>
        <div style="background-color: #f5f5f5; padding: 15px; text-align: center; font-size: 12px; color: #666;">
          <p>Paltech Accessories</p>
          <p>© ${new Date().getFullYear()} All rights reserved</p>
        </div>
      </div>
    `
  };

  try {
    const info = await transporter.sendMail(mailOptions);
    return true;
  } catch (error) {
    console.error('Error sending email:', error);
    return false;
  }
};

// Send welcome email
const sendWelcomeEmail = async (to, username) => {
  if (!transporter) {
    console.error('Email transporter not configured');
    return false;
  }
  
  const frontendUrl = process.env.FRONTEND_URL || 'http://localhost:3000';
  const loginLink = `${frontendUrl}/login`;
  
  const mailOptions = {
    from: `"Paltech Accessories" <${process.env.EMAIL_USER}>`,
    to: to,
    subject: 'Welcome to Paltech Accessories!',
    html: `
      <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; border: 1px solid #e0e0e0; border-radius: 8px; overflow: hidden;">
        <div style="background: linear-gradient(135deg, #C43A1A 0%, #E05A1F 50%, #F28C28 100%); padding: 20px; text-align: center;">
          <h1 style="color: white; margin: 0;">Paltech Accessories</h1>
        </div>
        <div style="padding: 20px;">
          <h2 style="color: #E05A1F;">Welcome to Paltech Accessories!</h2>
          <p>Hello <strong>${username}</strong>,</p>
          <p>Your account has been successfully created.</p>
          <p>You can now log in to the system using your username and password.</p>
          <div style="text-align: center; margin: 30px 0;">
            <a href="${loginLink}" 
               style="background-color: #E05A1F; color: white; padding: 12px 24px; 
                      text-decoration: none; border-radius: 5px; display: inline-block;">
              Login to Dashboard
            </a>
          </div>
          <p>Your username: <strong>${username}</strong></p>
        </div>
        <div style="background-color: #f5f5f5; padding: 15px; text-align: center; font-size: 12px; color: #666;">
          <p>Paltech Accessories</p>
        </div>
      </div>
    `
  };

  try {
    const info = await transporter.sendMail(mailOptions);
    return true;
  } catch (error) {
    console.error('Error sending welcome email:', error);
    return false;
  }
};

module.exports = { sendPasswordResetEmail, sendWelcomeEmail };