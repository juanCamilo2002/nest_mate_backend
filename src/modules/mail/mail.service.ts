import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import * as nodemailer from 'nodemailer';

@Injectable()
export class MailService {
  private readonly logger = new Logger(MailService.name);
  private transporter: nodemailer.Transporter;

  constructor(private readonly config: ConfigService) {
    const isProd = this.config.get('NODE_ENV') === 'production';

    if (isProd) {
      this.transporter = nodemailer.createTransport({
        host: this.config.get('SMTP_HOST'),
        port: +this.config.get('SMTP_PORT'),
        secure: false,
        auth: {
          user: this.config.get('SMTP_USER'),
          pass: this.config.get('SMTP_PASS')
        }
      });
    }
  }

  async sendMail(to: string, subject: string, html: string) {
    const isProd = this.config.get('NODE_ENV') === 'production';

    if (isProd) {
      await this.transporter.sendMail({
        from: `"App Hogar" <${this.config.get('SMTP_USER')}>`,
        to,
        subject,
        html
      });

      this.logger.log(`Email enviado a ${to}`)
    } else {
      this.logger.log(`📧 [DEV MODE] Email simulado a ${to}`);
      this.logger.log(html);
    }
  }
}
