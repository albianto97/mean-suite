import { connectDb } from "./config/db.js";
import { hashPassword } from "./modules/shared/services/auth.service.js";
import { User } from "./modules/shared/models/User.js";

function parseCsv(v) {
  return (v || "").split(",").map(s => s.trim()).filter(Boolean);
}

async function seed() {
  await connectDb();

  const email = process.env.SEED_ADMIN_EMAIL?.trim().toLowerCase();
  const password = process.env.SEED_ADMIN_PASSWORD;
  if(!email?.includes("@")||!password||password.length<16)throw Error("Imposta un indirizzo e una password di almeno 16 caratteri");
  const projects = parseCsv(process.env.SEED_ADMIN_PROJECTS);

  const existing = await User.findOne({ email });

  if (existing) {
    if(existing.role!=="admin")throw Error("Account esistente. Promozione automatica disattivata.");
    console.log(`[seed] admin esistente, nessuna modifica: ${email}`);
  } else {
    await User.create({
      email,
      passwordHash: await hashPassword(password),
      role: "admin",
      allowedProjects: projects,
    });
    console.log(`[seed] admin created: ${email}`);
  }

  process.exit(0);
}

seed().catch((e) => {
  console.error("[seed] fatal:", e);
  process.exit(1);
});
