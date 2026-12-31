export function getOrderStageBadge(status: string): {
  label: string;
  className: string;
} {
  const normalized = String(status || '').toLowerCase();
  const label = normalized.replace(/_/g, ' ');
  switch (normalized) {
    case 'delivered':
      return {
        label,
        className: 'border-[#ABEFC6] bg-[#ECFDF3] text-[#067647]',
      };
    case 'shipped':
      return {
        label,
        className: 'border-[#B8D8E8] bg-[#EEF6FA] text-[#00557A]',
      };
    case 'certified':
      return {
        label,
        className: 'border-[#C7D2FE] bg-[#EEF2FF] text-[#3730A3]',
      };
    case 'crafting':
      return {
        label,
        className: 'border-[#E4D1D2] bg-[#F7F0F0] text-[#7D5153]',
      };
    case 'pending_payment':
      return {
        label,
        className: 'border-[#E6D1AC] bg-[#F9F2E6] text-amber',
      };
    case 'cancelled':
      return {
        label,
        className: 'border-[#E3C6C9] bg-[#F9EEEE] text-crimson',
      };
    case 'confirmed':
    default:
      return {
        label,
        className: 'border-[#DFD1B8] bg-[#F5EFE6] text-champagne-dark',
      };
  }
}
