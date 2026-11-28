import { PrismaClient } from "@prisma/client";

const email = process.env.ADMIN_EMAIL?.trim().toLowerCase();
if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
  console.error("Définissez ADMIN_EMAIL avec une adresse vérifiée.");
  process.exit(1);
}
if (process.env.CONFIRM_ADMIN_PROMOTION !== "YES") {
  console.error("Refus : définissez CONFIRM_ADMIN_PROMOTION=YES pour confirmer explicitement.");
  process.exit(1);
}

const prisma = new PrismaClient();
try {
  const user = await prisma.user.findUnique({ where: { email }, select: { id: true, email: true, systemRole: true } });
  if (!user) throw new Error("Aucun compte ne correspond à cette adresse. Créez le compte puis relancez le script.");
  if (user.systemRole === "ADMIN") {
    console.log("Ce compte possède déjà le rôle ADMIN.");
  } else {
    await prisma.user.update({ where: { id: user.id }, data: { systemRole: "ADMIN" } });
    console.log("Rôle ADMIN attribué à " + user.email + ". Déconnectez-vous puis reconnectez-vous.");
  }
} catch (error) {
  console.error(error instanceof Error ? error.message : "Échec de la promotion.");
  process.exitCode = 1;
} finally {
  await prisma.$disconnect();
}
