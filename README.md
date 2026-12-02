# Kendo UI for Angular LLM Kit + CopilotKit Return & Refund Desk

A practical Return & Refund Desk example showing how to start with **CopilotKit** and a ready-made **Genkit + Gemini** agent, then extend the UI progressively with **Kendo UI for Angular LLM Kit (`<kendo-toolcall>`)** and **Kendo Conversational UI (`<kendo-chat>`)**.

## Stages (Git Tags)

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

3. Start the server (`http://localhost:4000`) and Angular client (`http://localhost:4200`):

```bash
npm run dev
```

To run without a Gemini API key using the deterministic Genkit flow mock agent:

```bash
npm run dev:mock
```
