import { memo } from "react";
import { PaginationButton } from "./PaginationButton";
import "./Pagination.css";

interface PaginationProps {
  page: number;
  totalPages: number;
  onPageChange: (page: number) => void;
}

export const Pagination = memo(function Pagination({
  page,
  totalPages,
  onPageChange,
}: PaginationProps) {
  return (
    <nav className="pagination" aria-label="Catalog pages">
      <PaginationButton
        label="Previous"
        ariaLabel="Previous page"
        disabled={page <= 1}
        onClick={() => onPageChange(page - 1)}
      />
      <span className="pagination__status">
        Page {page} of {totalPages}
      </span>
      <PaginationButton
        label="Next"
        ariaLabel="Next page"
        disabled={page >= totalPages}
        onClick={() => onPageChange(page + 1)}
      />
    </nav>
  );
});
