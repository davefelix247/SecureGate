export function PageHeader({ title, description }: { title: string; description?: string }) {
  return (
    <div className="flex flex-col gap-2 text-center mb-8">
      <h1 className="text-h1 text-ink">{title}</h1>
      {description && <p className="text-body text-ink-muted">{description}</p>}
    </div>
  );
}
