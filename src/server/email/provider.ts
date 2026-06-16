// Transport-agnostic email contract. Business logic depends only on this
// interface, so swapping Resend for SES/Postmark/SendGrid later requires no
// changes outside the provider implementation + the factory.
export interface SendEmailParams {
  to: string;
  subject: string;
  html: string;
  // Idempotency key forwarded to providers that support dedup headers.
  idempotencyKey?: string;
}

export interface SendEmailResult {
  // Provider-side message id, when available, for delivery correlation.
  id: string | null;
}

export interface EmailProvider {
  readonly name: string;
  send(params: SendEmailParams): Promise<SendEmailResult>;
}
