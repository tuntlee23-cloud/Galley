const MAP: Record<string, string> = {
  PENDING: "badge-pending",
  SUBMITTED: "badge-pending",
  REQUESTED: "badge-pending",
  OPEN: "badge-pending",
  IN_PROGRESS: "badge-pending",
  APPROVED: "badge-approved",
  PROCESSED: "badge-approved",
  ORDERED: "badge-approved",
  RECEIVED: "badge-approved",
  BILLED: "badge-approved",
  RESOLVED: "badge-approved",
  CLOSED: "badge-default",
  REJECTED: "badge-rejected",
  DRAFT: "badge-default",
  SENT: "badge-pending",
  PAID: "badge-approved",
  OVERDUE: "badge-rejected",
  VOID: "badge-default",
  DGIF: "badge-pending",
};

export default function StatusBadge({ status }: { status: string }) {
  return <span className={`badge ${MAP[status] || "badge-default"}`}>{status}</span>;
}
