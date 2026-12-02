import { googleAI } from '@genkit-ai/google-genai';
import { genkit, z } from 'genkit';
import { evaluateReturnPolicy, findOrderById, type OrderRecord } from '../data/orders.js';

export const ai = genkit({
  plugins: [
    googleAI({
      apiKey: process.env['GOOGLE_API_KEY'] || 'mock-key-for-local-tests',
    }),
  ],
});

const OrderSchema = z.object({
  orderId: z.string(),
  customerName: z.string(),
  itemName: z.string(),
  amountUsd: z.number(),
  deliveredDaysAgo: z.number(),
  status: z.enum(['Delivered', 'Refunded']),
  returnWindowDays: z.number(),
});

export interface LookupOrderOutput {
  found: boolean;
  order?: OrderRecord;
  error?: string;
}

export interface CheckReturnEligibilityOutput {
  orderId: string;
  eligible: boolean;
  reason: string;
  maxRefundAmount: number;
  error?: string;
}

export const lookupOrderFlow = ai.defineFlow(
  {
    name: 'lookupOrderFlow',
    inputSchema: z.object({
      orderId: z.string().describe('Order identifier such as ORD-1042'),
    }),
    outputSchema: z.object({
      found: z.boolean(),
      order: OrderSchema.optional(),
      error: z.string().optional(),
    }),
  },
  async ({ orderId }): Promise<LookupOrderOutput> => {
    const order = findOrderById(orderId);
    if (!order) {
      return {
        found: false,
        error: `Order ${orderId.trim().toUpperCase()} was not found in the order system.`,
      };
    }

    return {
      found: true,
      order,
    };
  },
);

export const checkReturnEligibilityFlow = ai.defineFlow(
  {
    name: 'checkReturnEligibilityFlow',
    inputSchema: z.object({
      orderId: z.string().describe('Order identifier such as ORD-1042'),
    }),
    outputSchema: z.object({
      orderId: z.string(),
      eligible: z.boolean(),
      reason: z.string(),
      maxRefundAmount: z.number(),
      error: z.string().optional(),
    }),
  },
  async ({ orderId }): Promise<CheckReturnEligibilityOutput> => {
    const normalizedId = orderId.trim().toUpperCase();
    const order = findOrderById(normalizedId);
    if (!order) {
      return {
        orderId: normalizedId,
        eligible: false,
        reason: `Cannot verify return policy because order ${normalizedId} does not exist.`,
        maxRefundAmount: 0,
        error: `Order ${normalizedId} was not found.`,
      };
    }

    const decision = evaluateReturnPolicy(order);
    return {
      orderId: order.orderId,
      eligible: decision.eligible,
      reason: decision.reason,
      maxRefundAmount: decision.maxRefundAmount,
    };
  },
);
