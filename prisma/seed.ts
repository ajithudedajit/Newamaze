import { PrismaClient, Role } from "@prisma/client";

const prisma = new PrismaClient();

// Seeds the initial SUPERADMIN from an environment-provided email so no
// privileged account is hardcoded. Idempotent: safe to run repeatedly.
async function main() {
  const superAdminEmail = process.env.SEED_SUPERADMIN_EMAIL;
  if (!superAdminEmail) {
    console.log("SEED_SUPERADMIN_EMAIL not set; skipping superadmin seed.");
    return;
  }

  await prisma.user.upsert({
    where: { email: superAdminEmail },
    update: { role: Role.SUPERADMIN },
    create: { email: superAdminEmail, role: Role.SUPERADMIN },
  });

  console.log(`Ensured SUPERADMIN role for ${superAdminEmail}`);
}

main()
  .catch((error) => {
    console.error(error);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
