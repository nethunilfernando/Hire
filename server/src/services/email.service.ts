interface Email {
  to: string;
  subject: string;
  text: string;
}

// Development transport: prints emails to the server console.
// Replace the body with a real provider (Resend, SendGrid, Nodemailer) for production.
export async function sendEmail(email: Email) {
  console.log(`\n📧 Email to ${email.to}\nSubject: ${email.subject}\n\n${email.text}\n`);
}
