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
};

export default function StatusBadge({ status }: { status: string }) {
  return <span className={`badge ${MAP[status] || "badge-default"}`}>{status}</span>;
}
