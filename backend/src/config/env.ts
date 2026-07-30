import dotenv from "dotenv";

dotenv.config();

function required(name: string): string {
  const value = process.env[name];
  if (!value) {
    throw new Error(`Missing required environment variable: ${name}`);
  }
  return value;
}

export const env = {
  nodeEnv: process.env.NODE_ENV ?? "development",
  port: Number(process.env.PORT ?? 4000),
  jwtSecret: process.env.JWT_SECRET ?? "dev-secret-do-not-use-in-prod",

  databaseUrl: process.env.DATABASE_URL ?? "",
  mongoUrl: process.env.MONGO_URL ?? "mongodb://localhost:27017/hub_audit",
  redisUrl: process.env.REDIS_URL ?? "redis://localhost:6379",

  crm: {
    salesforce: {
      baseUrl: process.env.SALESFORCE_BASE_URL ?? "http://localhost:4101",
      clientId: process.env.SALESFORCE_CLIENT_ID ?? "",
      clientSecret: process.env.SALESFORCE_CLIENT_SECRET ?? "",
      webhookSecret: process.env.SALESFORCE_WEBHOOK_SECRET ?? "",
    },
    zoho: {
      baseUrl: process.env.ZOHO_BASE_URL ?? "http://localhost:4102",
      clientId: process.env.ZOHO_CLIENT_ID ?? "",
      clientSecret: process.env.ZOHO_CLIENT_SECRET ?? "",
      webhookSecret: process.env.ZOHO_WEBHOOK_SECRET ?? "",
    },
    hubspot: {
      baseUrl: process.env.HUBSPOT_BASE_URL ?? "http://localhost:4103",
      clientId: process.env.HUBSPOT_CLIENT_ID ?? "",
      clientSecret: process.env.HUBSPOT_CLIENT_SECRET ?? "",
      webhookSecret: process.env.HUBSPOT_WEBHOOK_SECRET ?? "",
    },
  },
};

export { required };
