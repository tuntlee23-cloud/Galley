import { PrismaClient } from "@prisma/client";
import { PrismaBetterSqlite3 } from "@prisma/adapter-better-sqlite3";
import bcrypt from "bcryptjs";

const adapter = new PrismaBetterSqlite3({
  url: process.env.DATABASE_URL || "file:./dev.db",
});
const prisma = new PrismaClient({ adapter });

async function upsertUser(opts: {
  name: string;
  email: string;
  password: string;
  department?: "FINANCE" | "HR" | "IT" | "LEGAL" | "PROCUREMENT";
  role: "DEPARTMENT_HEAD" | "STAFF" | "IT_ADMIN" | "GUEST";
}) {
  const passwordHash = await bcrypt.hash(opts.password, 10);
  return prisma.user.upsert({
    where: { email: opts.email },
    update: {},
    create: {
      name: opts.name,
      email: opts.email,
      passwordHash,
      department: opts.department,
      role: opts.role,
    },
  });
}

async function main() {
  const itAdmin = await upsertUser({
    name: "Sonam Wangchuk",
    email: "it.officer@rbcc.bt",
    password: "password123",
    department: "IT",
    role: "IT_ADMIN",
  });

  const cfo = await upsertUser({
    name: "Tashi Penjor",
    email: "cfo@rbcc.bt",
    password: "password123",
    department: "FINANCE",
    role: "DEPARTMENT_HEAD",
  });

  const accountant = await upsertUser({
    name: "Pema Choden",
    email: "accountant@rbcc.bt",
    password: "password123",
    department: "FINANCE",
    role: "STAFF",
  });

  const hrHead = await upsertUser({
    name: "Karma Galley",
    email: "hr.officer@rbcc.bt",
    password: "password123",
    department: "HR",
    role: "DEPARTMENT_HEAD",
  });

  await upsertUser({
    name: "Dechen Lhamo",
    email: "hr.staff@rbcc.bt",
    password: "password123",
    department: "HR",
    role: "STAFF",
  });

  const legalHead = await upsertUser({
    name: "Ugyen Dorji",
    email: "legal.officer@rbcc.bt",
    password: "password123",
    department: "LEGAL",
    role: "DEPARTMENT_HEAD",
  });

  const procHead = await upsertUser({
    name: "Jigme Tenzin",
    email: "procurement.officer@rbcc.bt",
    password: "password123",
    department: "PROCUREMENT",
    role: "DEPARTMENT_HEAD",
  });

  await upsertUser({
    name: "Kinley Om",
    email: "procurement.staff@rbcc.bt",
    password: "password123",
    department: "PROCUREMENT",
    role: "STAFF",
  });

  // Sample data
  await prisma.journalEntry.upsert({
    where: { reference: "JE-0001" },
    update: {},
    create: {
      reference: "JE-0001",
      description: "DGIF grant tranche received - construction phase",
      account: "Grant Income - DGIF",
      credit: 500000,
      grantFunded: true,
      makerId: accountant.id,
    },
  });

  await prisma.payrollInstruction.create({
    data: {
      periodMonth: 6,
      periodYear: 2026,
      employeeName: "Dechen Lhamo",
      grossSalary: 35000,
      taxDeduction: 2000,
      welfareDeduction: 500,
      bankAccount: "BOB-0011223344",
      submittedById: hrHead.id,
    },
  });

  const requisition = await prisma.requisition.create({
    data: {
      itemDescription: "Cement and rebar - clubhouse foundation",
      vendor: "Gelephu Building Supplies",
      quotedAmount: 120000,
      raisedById: procHead.id,
    },
  });

  await prisma.legalCase.create({
    data: {
      title: "Vendor contract dispute - construction supplies",
      type: "EXTERNAL",
      description: "Dispute over delayed delivery penalty clause.",
      ownerId: legalHead.id,
    },
  });

  console.log("Seeded users:");
  console.log("  IT Admin:        it.officer@rbcc.bt / password123");
  console.log("  Finance Head:    cfo@rbcc.bt / password123");
  console.log("  Finance Staff:   accountant@rbcc.bt / password123");
  console.log("  HR Head:         hr.officer@rbcc.bt / password123");
  console.log("  HR Staff:        hr.staff@rbcc.bt / password123");
  console.log("  Legal Head:      legal.officer@rbcc.bt / password123");
  console.log("  Procurement Head:procurement.officer@rbcc.bt / password123");
  console.log("  Procurement Staff:procurement.staff@rbcc.bt / password123");
  console.log("Sample requisition id:", requisition.id);
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
