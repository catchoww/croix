import nodemailer, { type Transporter } from 'nodemailer';

// créé au premier envoi : SMTP_URL n'existe qu'à l'exécution, pas pendant le build de l'image
let transport: Transporter | undefined;

export async function envoyerCode(email: string, code: string) {
  transport ??= nodemailer.createTransport(process.env.SMTP_URL);
  await transport.sendMail({
    from: process.env.MAIL_FROM,
    to: email,
    subject: `${code} est ton code Croix`,
    text: `Ton code de connexion : ${code}\n\nIl expire dans 5 minutes.`,
  });
}
