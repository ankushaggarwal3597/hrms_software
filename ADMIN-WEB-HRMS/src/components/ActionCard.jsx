import { FaChevronRight } from "react-icons/fa";

export default function ActionCard({
  title,
  onClick,
}) {
  return (
    <div
      className="action-card"
      onClick={onClick}
    >
      <span>{title}</span>

      <FaChevronRight />
    </div>
  );
}