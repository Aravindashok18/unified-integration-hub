import bcrypt from "bcryptjs";
import { prisma } from "../config/db";
import { defaultFieldMappings } from "../schema/mappers/defaultMappings";

async function seedUser(): Promise<void> {
  const email = "admin@unifiedhub.dev";
  const password = "ChangeMe123!";
  const passwordHash = await bcrypt.hash(password, 10);

  await prisma.user.upsert({
    where: { email },
    create: { email, passwordHash },
    update: { passwordHash },
  });

  console.log(`Seeded user -> email: ${email}  password: ${password}`);
}

async function seedFieldMappings(): Promise<void> {
  for (const mapping of defaultFieldMappings) {
    await prisma.fieldMapping.upsert({
      where: { provider_sourceField: { provider: mapping.provider, sourceField: mapping.sourceField } },
      create: mapping,
      update: { canonicalField: mapping.canonicalField, transform: mapping.transform },
    });
  }
  console.log(`Seeded ${defaultFieldMappings.length} field mappings`);
}

async function seedConnections(): Promise<void> {
  const providers = ["SALESFORCE", "ZOHO", "HUBSPOT"] as const;
  for (const provider of providers) {
    await prisma.connection.upsert({
      where: { provider },
      create: {
        provider,
        accessToken: `seed-access-${provider.toLowerCase()}`,
        refreshToken: `seed-refresh-${provider.toLowerCase()}`,
        expiresAt: new Date(Date.now() + 3600 * 1000),
      },
      update: {},
    });
  }
  console.log(`Seeded ${providers.length} mock CRM connections`);
}

async function main(): Promise<void> {
  await seedUser();
  await seedFieldMappings();
  await seedConnections();
  await prisma.$disconnect();
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
