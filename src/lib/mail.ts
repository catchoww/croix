import nodemailer from 'nodemailer';

const transport = nodemailer.createTransport(process.env.SMTP_URL);

export async function envoyerCode(email: string, code: string) {
  await transport.sendMail({
    from: process.env.MAIL_FROM,
    to: email,
    subject: `${code} est ton code Croix`,
    text: `Ton code de connexion : ${code}\n\nIl expire dans 5 minutes.`,
  });
}
