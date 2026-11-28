import { PrismaClient } from "@prisma/client";

const prisma = new PrismaClient();

async function main() {
  const email = process.env.ADMIN_EMAIL?.trim().toLowerCase();
  if (process.env.CONFIRM_ADMIN_PROMOTION !== "YES") {
    throw new Error("Confirmation requise : définissez CONFIRM_ADMIN_PROMOTION=YES.");
  }
  if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    throw new Error("ADMIN_EMAIL doit contenir une adresse e-mail valide.");
  }

  const user = await prisma.user.findUnique({
    where: { email },
    select: { id: true, email: true, systemRole: true, emailVerified: true },
  });
  if (!user) throw new Error("Aucun utilisateur ne correspond à ADMIN_EMAIL.");
  if (!user.emailVerified) throw new Error("Promotion refusée : l'adresse e-mail doit être vérifiée.");
  if (user.systemRole === "ADMIN") {
    console.log("Ce compte possède déjà le rôle ADMIN.");
    return;
  }

  await prisma.user.update({
    where: { id: user.id },
    data: { systemRole: "ADMIN" },
  });
  console.log(`Rôle ADMIN attribué à ${user.email}.`);
}

main()
  .catch((error) => {
    console.error(error instanceof Error ? error.message : "Échec de la promotion ADMIN.");
    process.exitCode = 1;
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
