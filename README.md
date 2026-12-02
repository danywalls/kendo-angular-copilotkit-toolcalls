# Kendo UI for Angular LLM Kit + CopilotKit Return & Refund Desk

A Return & Refund Desk example showing how to start with **CopilotKit** and a ready-made **Genkit + Gemini** agent, then extend the UI progressively with **Kendo UI for Angular LLM Kit (`<kendo-toolcall>`)** and **Kendo Conversational UI (`<kendo-chat>`)**.

Both **Customers** and **Support Operators** use the same chat against the same Genkit flows:

- **Customer mode**: sees friendly progress cards with no technical JSON or internal approval controls.
- **Support Operator mode**: expands `<kendo-toolcall>` details, sees `state="error"` on missing orders, and approves or rejects refunds via `<kendo-toolcall state="awaitingApproval">`.

## Progressive Stages (Git Tags)

- `stage-1-copilot-chat` - Default `<copilot-chat>` with `defaultToolRendering: true`
- `stage-2-kendo-toolcall` - Extending CopilotKit with `<kendo-toolcall>` for Customer and Support Operator roles
- `stage-3-kendo-chat` (`main`) - Full Kendo UI `<kendo-chat>` + `<kendo-toolcall>` experience powered by headless CopilotKit

## Quick Start

1. Install dependencies:

```bash
npm run install:all
```

2. Configure Gemini (or run in deterministic mock mode without an API key):

```bash
cp .env.example .env
# Set GOOGLE_API_KEY in .env
```

3. Start the Express runtime (`http://localhost:4000`) and Angular 22 app (`http://localhost:4200`):

```bash
npm run dev
```

To run without a Gemini API key using the deterministic Genkit flow mock agent:

```bash
npm run dev:mock
```

## Build and Test

```bash
npm run build
npm test
```

## Sample Orders

- `ORD-1042` - Elena Navarro, Noise-Cancelling Headphones Pro (\$249), delivered 6 days ago (eligible).
- `ORD-1089` - Marco Silva, Mechanical Keyboard 75% (\$169), delivered 45 days ago (outside 30-day window).
- `ORD-9999` - Unknown order ID (triggers `<kendo-toolcall state="error">`).
