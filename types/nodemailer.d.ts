declare module 'nodemailer' {
  export interface Transporter {
    sendMail(mailOptions: any): Promise<any>;
    verify(): Promise<boolean>;
  }

  export interface MailOptions {
    from?: string;
    to?: string | string[];
    cc?: string | string[];
    bcc?: string | string[];
    replyTo?: string;
    subject?: string;
    html?: string;
    text?: string;
    attachments?: any[];
  }

  export function createTransporter(options: any): Transporter;
  export function createTransport(options: any): Transporter;
}
