import { FiBriefcase, FiChevronDown, FiUser } from 'react-icons/fi'
import './TipoConta.css'

export function TipoConta({ pj, onChange }) {
  const Icone = pj ? FiBriefcase : FiUser
  return (
    <label className="tipo-conta">
      <span>Tipo de conta</span>
      <span className="opcao-conta">
        <Icone aria-hidden="true" />
        <select value={pj ? 'pj' : 'pessoal'} onChange={event => onChange(event.target.value === 'pj')}>
          <option value="pessoal">Pessoa física</option>
          <option value="pj">Empresa (PJ)</option>
        </select>
        <FiChevronDown aria-hidden="true" />
      </span>
    </label>
  )
}
