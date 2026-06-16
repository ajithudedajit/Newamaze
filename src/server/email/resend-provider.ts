import { Resend } from "resend";
import type {
  EmailProvider,
  SendEmailParams,
  SendEmailResult,
} from "@/server/email/provider";

// Resend implementation of the EmailProvider contract.
export class ResendEmailProvider implements EmailProvider {
  readonly name = "resend";
  private readonly client: Resend;
  private readonly from: string;

  constructor() {
    this.client = new Resend(process.env.RESEND_API_KEY);
    this.from = process.env.EMAIL_FROM ?? "ASCEND <no-reply@ascend.app>";
  }

  async send(params: SendEmailParams): Promise<SendEmailResult> {
    const { data, error } = await this.client.emails.send(
      {
        from: this.from,
        to: params.to,
        subject: params.subject,
        html: params.html,
      },
      params.idempotencyKey
        ? { idempotencyKey: params.idempotencyKey }
        : undefined,
    );

    if (error) {
      throw new Error(`Resend send failed: ${error.message}`);
    }
    return { id: data?.id ?? null };
  }
}
