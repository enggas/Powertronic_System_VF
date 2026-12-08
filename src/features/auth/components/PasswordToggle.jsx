export default function PasswordToggle({ visible, onClick }) {
  return (
    <button
      type="button"
      className="field__toggle"
      onClick={onClick}
      aria-label={visible ? 'Ocultar contraseña' : 'Mostrar contraseña'}
    >
      {visible ? 'Ocultar' : 'Mostrar'}
    </button>
  )
}