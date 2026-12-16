interface PaginationButtonProps {
  label: string;
  ariaLabel: string;
  disabled: boolean;
  onClick: () => void;
}

/** One Previous/Next step button of the pagination controls. */
export function PaginationButton({ label, ariaLabel, disabled, onClick }: PaginationButtonProps) {
  return (
    <button type="button" aria-label={ariaLabel} disabled={disabled} onClick={onClick}>
      {label}
    </button>
  );
}
