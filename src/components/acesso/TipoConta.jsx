import { PiBriefcaseDuotone, PiCaretDownBold, PiUserDuotone } from 'react-icons/pi'
import './TipoConta.css'

export function TipoConta({ pj, onChange }) {
  const Icone = pj ? PiBriefcaseDuotone : PiUserDuotone
  return (
    <label className="tipo-conta">
      <span>Tipo de conta</span>
      <span className="opcao-conta">
        <Icone aria-hidden="true" />
        <select value={pj ? 'pj' : 'pessoal'} onChange={event => onChange(event.target.value === 'pj')}>
          <option value="pessoal">Pessoa física</option>
          <option value="pj">Empresa (PJ)</option>
        </select>
        <PiCaretDownBold aria-hidden="true" />
      </span>
    </label>
  )
}
