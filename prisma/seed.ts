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

  // Fixed assets
  await prisma.fixedAsset.createMany({
    data: [
      {
        name: "Toyota HiLux (BT-001)",
        category: "VEHICLE",
        cost: 1800000,
        acquisitionDate: new Date("2025-01-15"),
        depreciationRate: 20,
        location: "Gelephu Site",
      },
      {
        name: "Clubhouse Construction – Civil Works",
        category: "CIP",
        cost: 8500000,
        acquisitionDate: new Date("2025-03-01"),
        depreciationRate: 0,
        location: "Gelephu GMC Plot",
      },
    ],
  });

  // Grant budget
  await prisma.grantBudgetLine.createMany({
    data: [
      { fiscalYear: 2026, category: "Construction – Civil Works", budgetedAmount: 9000000, actualAmount: 8500000 },
      { fiscalYear: 2026, category: "Equipment & Machinery", budgetedAmount: 2000000, actualAmount: 1800000 },
      { fiscalYear: 2026, category: "Staff Salaries & Benefits", budgetedAmount: 1200000, actualAmount: 630000 },
      { fiscalYear: 2026, category: "Administrative Overheads", budgetedAmount: 500000, actualAmount: 210000 },
    ],
  });

  // Employee records
  const emp1 = await prisma.employee.create({
    data: {
      fullName: "Dechen Lhamo",
      jobTitle: "HR Assistant",
      department: "HR",
      contractType: "Full-time",
      startDate: new Date("2024-06-01"),
      bankAccount: "BOB-0011223344",
      phone: "+975-17001001",
    },
  });

  await prisma.employee.create({
    data: {
      fullName: "Pema Choden",
      jobTitle: "Accountant",
      department: "FINANCE",
      contractType: "Full-time",
      startDate: new Date("2024-06-01"),
      bankAccount: "BOB-0022334455",
    },
  });

  // Leave request
  await prisma.leaveRequest.create({
    data: {
      employeeId: emp1.id,
      type: "ANNUAL",
      startDate: new Date("2026-07-14"),
      endDate: new Date("2026-07-18"),
      reason: "Family occasion in Thimphu",
    },
  });

  // Welfare fund
  await prisma.welfareFundTransaction.createMany({
    data: [
      { employeeId: emp1.id, type: "CONTRIBUTION", amount: 500, reason: "Monthly contribution June 2026" },
    ],
  });

  // Vendors
  await prisma.vendor.createMany({
    data: [
      { name: "Gelephu Building Supplies", category: "Construction", contactName: "Tashi Norbu", phone: "+975-17223344", address: "Gelephu, Sarpang" },
      { name: "Bhutan IT Solutions", category: "IT", email: "info@bhutanit.bt", address: "Thimphu" },
    ],
  });

  // Chart of Accounts
  await prisma.chartOfAccount.createMany({
    data: [
      { code: "1001", name: "Cash and Bank", type: "ASSET" },
      { code: "1002", name: "Receivables", type: "ASSET" },
      { code: "1500", name: "Fixed Assets", type: "ASSET" },
      { code: "2001", name: "Accounts Payable", type: "LIABILITY" },
      { code: "2002", name: "Accrued Liabilities", type: "LIABILITY" },
      { code: "3001", name: "Retained Surplus", type: "EQUITY" },
      { code: "4001", name: "Grant Income – DGIF", type: "INCOME" },
      { code: "4002", name: "Membership Fees", type: "INCOME" },
      { code: "5001", name: "Staff Salaries", type: "EXPENSE" },
      { code: "5002", name: "Construction Costs", type: "EXPENSE" },
      { code: "5003", name: "Administrative Expenses", type: "EXPENSE" },
      { code: "5004", name: "Depreciation", type: "EXPENSE" },
    ],
  });

  // Inventory
  await prisma.inventoryItem.createMany({
    data: [
      { name: "Cement (OPC 43)", category: "CONSTRUCTION_MATERIAL", unit: "bags", quantity: 1200, minimumStock: 200, location: "Warehouse A" },
      { name: "Rebar 12mm", category: "CONSTRUCTION_MATERIAL", unit: "tonnes", quantity: 8.5, minimumStock: 2, location: "Warehouse A" },
      { name: "Office A4 Paper", category: "OFFICE_SUPPLIES", unit: "reams", quantity: 15, minimumStock: 5 },
    ],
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
