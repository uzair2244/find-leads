interface BadgeProps {
  status: 'new' | 'contacted' | 'converted' | 'rejected';
}

const statusStyles = {
  new: 'badge-new',
  contacted: 'badge-contacted',
  converted: 'badge-converted',
  rejected: 'badge-rejected',
};

const statusLabels = {
  new: 'New',
  contacted: 'Contacted',
  converted: 'Converted',
  rejected: 'Rejected',
};

export const Badge = ({ status }: BadgeProps) => {
  return (
    <span className={statusStyles[status]}>
      {statusLabels[status]}
    </span>
  );
};
