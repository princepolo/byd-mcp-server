# Planned AWS deploy

This version does **not** deploy to AWS. The server is shaped so a later deploy can use the same binary.

## Target shape

- Node.js 22
- Official MCP TypeScript SDK
- Streamable HTTP, stateless, JSON responses
- One Lambda per tenant or environment
- API Gateway HTTP API or a Lambda function URL in front of `src/lambda.ts` (`handler`)
- ByD password in AWS Secrets Manager or SSM, injected as `BYD_PASSWORD`
- CloudWatch logs with credential redaction
- Caller authentication on the MCP URL, separate from ByD Basic auth

`src/lambda.ts` already exports a Lambda-style handler. Local `npm start` uses the same MCP factory.

## Secrets

Never commit:

- `BYD_PASSWORD`
- `BYD_USERNAME` if the environment treats it as sensitive
- MCP caller API keys

`.env.example` keeps secret fields empty.

## Still needed before a real deploy

- AWS account and region
- Tenant hostname and business-user credentials
- Decision on MCP caller authentication (API key, IAM, or other)
- Confirmation that Lambda can reach the ByD tenant hostname

## Out of scope now

- Creating the AWS stack
- Binding a public URL
- Multi-tenant routing
