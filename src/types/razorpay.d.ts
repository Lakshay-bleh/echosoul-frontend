/** Razorpay checkout.js global types — ambient file (no imports/exports = global scope). */

type RazorpayHandlerResponse = {
  razorpay_payment_id: string;
  razorpay_order_id: string;
  razorpay_signature: string;
};

type RazorpayCtor = new (options: {
  key: string;
  amount: number;
  currency: string;
  order_id: string;
  name: string;
  description: string;
  theme: { color: string };
  prefill?: { email?: string };
  handler: (response: RazorpayHandlerResponse) => void | Promise<void>;
  modal?: { ondismiss?: () => void; backdropclose?: boolean };
}) => { open: () => void };

interface Window {
  Razorpay?: RazorpayCtor;
}
