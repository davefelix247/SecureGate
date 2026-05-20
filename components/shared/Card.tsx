import { ReactNode } from "react";

export function Card({ children }: { children: ReactNode }) {
  return (
    <div className="bg-surface rounded-xl border border-border shadow-sm w-full max-w-md p-8">
      {children}
    </div>
  );
}
