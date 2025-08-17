const nodemailer = require('nodemailer');

const transporter = nodemailer.createTransport({
  host: "smtp.gmail.com",
  port: 465,
  secure: true, // use SSL
  auth: {
    user: "aixusecases@gmail.com",
    pass: "uaia okjb lumd plyt", // 16-char app password
  },
});

transporter.sendMail({
  from: '"AIX" <aixusecases@gmail.com>',
  to: "fixise7607@futebr.com",
  subject: "Test Email",
  text: "Hello from Gmail SMTP!",
});
