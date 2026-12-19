export function ConfirmButton({ onConfirm, children, className, message = 'Are you sure?', disabled }) {
  function onClick() {
    if (window.confirm(message)) onConfirm();
  }
  return (
    <button type="button" onClick={onClick} disabled={disabled} className={className}>
      {children}
    </button>
  );
}
