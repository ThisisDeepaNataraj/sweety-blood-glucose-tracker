import { Activity } from 'lucide-react';

export default function EmptyState({
  title,
  description,
  action,
  icon: Icon = Activity,
}) {
  return (
    <div className="empty-state">
      <div className="empty-state-icon" aria-hidden="true">
        <Icon size={24} />
      </div>
      <h3 className="empty-state-title">{title}</h3>
      {description && <p className="empty-state-desc">{description}</p>}
      {action && <div style={{ marginBlockStart: '0.5rem' }}>{action}</div>}
    </div>
  );
}
