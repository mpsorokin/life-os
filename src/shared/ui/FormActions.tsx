interface Props {
  ready: boolean;
  onCancel?: () => void;
  onRemove?: () => void; // only what is already saved can be deleted
  isSaved?: boolean; // saved, but cannot be deleted
}

// Buttons at the end of an editor: Add for a new item, Save and Delete for a saved one. In a
// dialog they stay in sight while the fields scroll.
export function FormActions({ ready, onCancel, onRemove, isSaved }: Props) {
  return (
    <div className="form-actions form-end">
      <button type="submit" className="btn" disabled={!ready}>
        {isSaved || onRemove ? 'Save' : 'Add'}
      </button>
      {onCancel && (
        <button type="button" className="btn soft" onClick={onCancel}>
          Cancel
        </button>
      )}
      {onRemove && (
        <button
          type="button"
          className="btn soft form-remove"
          onClick={onRemove}
        >
          Delete
        </button>
      )}
    </div>
  );
}
