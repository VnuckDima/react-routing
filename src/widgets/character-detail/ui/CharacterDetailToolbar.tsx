interface CharacterDetailToolbarProps {
  title: string;
  onClose: () => void;
}

/** Heading plus Close button pinned above the detail content. */
export function CharacterDetailToolbar({ title, onClose }: CharacterDetailToolbarProps) {
  return (
    <div className="character-detail__toolbar">
      <h2 id="character-detail-title">{title}</h2>
      <button type="button" className="character-detail__close" onClick={onClose}>
        Close
      </button>
    </div>
  );
}
