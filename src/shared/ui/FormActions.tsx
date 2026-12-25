interface Props {
  ready: boolean;
  onRemove?: () => void; // only what is already saved can be deleted
}

// Buttons at the end of an editor: Add for a new item, Save and Delete for a saved one
export function FormActions({ ready, onRemove }: Props) {
  return (
    <div className="form-actions">
      <button type="submit" className="btn" disabled={!ready}>
        {onRemove ? 'Save' : 'Add'}
      </button>
      {onRemove && (
        <button type="button" className="btn soft" onClick={onRemove}>
          Delete
        </button>
      )}
    </div>
  );
}
