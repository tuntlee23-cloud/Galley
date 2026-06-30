import type { Department, RoleLevel, User } from "@prisma/client";

export function isDeptHead(user: User, dept: Department) {
  return user.role === "DEPARTMENT_HEAD" && user.department === dept;
}

export function isDeptStaff(user: User, dept: Department) {
  return user.role === "STAFF" && user.department === dept;
}

export function canAccessDept(user: User, dept: Department) {
  if (user.role === "IT_ADMIN") return dept === "IT";
  return user.department === dept;
}

export function isITAdmin(user: User) {
  return user.role === "IT_ADMIN";
}

export function roleLabel(role: RoleLevel) {
  switch (role) {
    case "DEPARTMENT_HEAD":
      return "Department Head";
    case "STAFF":
      return "Staff";
    case "IT_ADMIN":
      return "IT Administrator";
    case "GUEST":
      return "Guest / Viewer";
  }
}
