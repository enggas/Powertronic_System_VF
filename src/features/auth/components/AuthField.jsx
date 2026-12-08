export default function AuthField({ id, label, accion, ...inputProps }) {
  return (
    <div className="field">
      <label className="field__label" htmlFor={id}>
        {label}
      </label>
      <div className="field__control">
        <input id={id} className="field__input" {...inputProps} />
        {accion}
      </div>
    </div>
  )
}