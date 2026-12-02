import dotenv from 'dotenv';
import { existsSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const currentDir = dirname(fileURLToPath(import.meta.url));
for (const envPath of [
  resolve(currentDir, '../../.env'),
  resolve(currentDir, '../.env'),
]) {
  if (existsSync(envPath)) {
    dotenv.config({ path: envPath, override: false });
  }
}

import cors from 'cors';
import express from 'express';
import { BuiltInAgent, CopilotRuntime, defineTool } from '@copilotkit/runtime/v2';
import { createCopilotExpressHandler } from '@copilotkit/runtime/v2/express';
import { z } from 'zod';
import { checkReturnEligibilityFlow, lookupOrderFlow } from './genkit/return-desk.flows.js';
import { createMockReturnDeskAgent } from './mock-agent.js';

const SYSTEM_PROMPT = `You are the Return & Refund Desk assistant for an electronics store.

Rules:
1. When a message references an order ID (or asks about an order), always call lookupOrder first.
2. If the order is not found, clearly explain the error and stop.
3. If the order is found, call checkReturnEligibility to verify the 30-day return policy.
4. Check the active chat role from context:
   - If the role is "operator" and the order is eligible and the request asks for a refund or return, call the approveRefund tool and wait for the human operator's decision. Never confirm a refund unless approveRefund returns approved: true. If approved is false, state clearly that no refund was processed.
   - If the role is "customer", never call approveRefund. Clearly summarize the order details, return eligibility, and tell the customer a support operator can finalize the refund.
5. Keep responses concise, factual, and friendly. Write plain text only without Markdown asterisks or bullet syntax.`;

const lookupOrderTool = defineTool({
  name: 'lookupOrder',
  description: 'Look up an order by orderId using the Genkit order lookup flow.',
  parameters: z.object({
    orderId: z.string().describe('The order identifier, e.g. ORD-1042'),
  }),
  execute: async ({ orderId }) => lookupOrderFlow({ orderId }),
});

const checkReturnEligibilityTool = defineTool({
  name: 'checkReturnEligibility',
  description: 'Check whether an order qualifies for return under the 30-day policy using the Genkit policy flow.',
  parameters: z.object({
    orderId: z.string().describe('The order identifier, e.g. ORD-1042'),
  }),
  execute: async ({ orderId }) => checkReturnEligibilityFlow({ orderId }),
});

const useMockAgent = process.env['USE_MOCK_AGENT'] === 'true';
const model = process.env['GEMINI_MODEL'] || 'google/gemini-3.5-flash-lite';

const returnDeskAgent = useMockAgent
  ? createMockReturnDeskAgent()
  : new BuiltInAgent({
      model,
      prompt: SYSTEM_PROMPT,
      maxSteps: 5,
      tools: [lookupOrderTool, checkReturnEligibilityTool],
    });

const runtime = new CopilotRuntime({
  agents: {
    default: returnDeskAgent,
  },
});

const app = express();
app.use(cors());

app.get('/health', (_req, res) => {
  res.json({
    ok: true,
    mode: useMockAgent ? 'mock' : 'gemini',
    model: useMockAgent ? 'mock-genkit-agent' : model,
  });
});

app.use(
  createCopilotExpressHandler({
    runtime,
    basePath: '/api/copilotkit',
  }),
);

const port = Number(process.env['PORT'] || 4000);
app.listen(port, () => {
  console.log(
    `Return Desk CopilotKit + Genkit server listening on http://localhost:${port} (mode: ${useMockAgent ? 'mock' : model})`,
  );
});
