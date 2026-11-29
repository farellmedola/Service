export type PaymentState = "PENDING" | "AUTHORIZED" | "CAPTURED" | "FAILED" | "CANCELLED" | "REFUNDED";

export interface CreatePaymentCommand {
  orderId: string;
  amountMinor: number;
  currency: string;
  idempotencyKey: string;
  returnUrl: string;
}

export interface PaymentReceipt {
  providerPaymentId: string;
  state: PaymentState;
  createdAt: Date;
}

export interface VerifiedPaymentEvent {
  providerEventId: string;
  providerPaymentId: string;
  orderId: string;
  state: PaymentState;
  occurredAt: Date;
}

/** Implementations must verify webhook signatures before returning an event. */
export interface PaymentAdapter {
  readonly key: string;
  createPayment(command: CreatePaymentCommand): Promise<PaymentReceipt>;
  verifyWebhook(rawBody: Uint8Array, signature: string): Promise<VerifiedPaymentEvent>;
}
