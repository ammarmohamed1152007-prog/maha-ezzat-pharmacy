import { ReactNode } from "react";

export default function EmptyState({
  icon,
  title,
  body,
  action,
}: {
  icon?: ReactNode;
  title: string;
  body?: string;
  action?: ReactNode;
}) {
  return (
    <div className="flex flex-col items-center justify-center gap-3 rounded-card border border-dashed border-teal-200 bg-teal-50/40 px-6 py-16 text-center">
      {icon && <div className="text-teal-300">{icon}</div>}
      <h3 className="font-display text-lg font-bold text-ink-900">{title}</h3>
      {body && <p className="max-w-sm text-sm text-ink-500">{body}</p>}
      {action}
    </div>
  );
}
