import { connectDb } from "./config/db.js";
import { hashPassword } from "./modules/shared/services/auth.service.js";
import { User } from "./modules/shared/models/User.js";

function parseCsv(v) {
  return (v || "").split(",").map(s => s.trim()).filter(Boolean);
}

async function seed() {
  await connectDb();

  const email = process.env.SEED_ADMIN_EMAIL || "admin@admin.it";
  const password = process.env.SEED_ADMIN_PASSWORD || "ChangeMe123!";
  const projects = parseCsv(process.env.SEED_ADMIN_PROJECTS);

  const existing = await User.findOne({ email });

  if (existing) {
    await User.updateOne({ _id: existing._id }, { role: "admin", allowedProjects: projects });
    console.log(`[seed] admin exists -> updated role/projects: ${email}`);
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
