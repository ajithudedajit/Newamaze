import type { EmailProvider } from "@/server/email/provider";
import { ResendEmailProvider } from "@/server/email/resend-provider";

// Factory returning the active email provider. Swap the implementation here to
// migrate to SES/Postmark/SendGrid; nothing else in the codebase changes.
let provider: EmailProvider | null = null;

export function getEmailProvider(): EmailProvider {
  if (!provider) {
    provider = new ResendEmailProvider();
  }
  return provider;
}
