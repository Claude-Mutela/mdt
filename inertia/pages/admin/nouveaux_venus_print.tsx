import PrintDocumentShell from '../../components/PrintDocumentShell'
import { formatFrenchDate } from '~/utils/media'

interface Newcomer {
  id: number
  date: string
  lastname: string
  firstname: string
  gender: 'M' | 'F'
  phone: string | null
  email: string | null
  profession: string | null
  maritalStatus: string | null
  city: string | null
  address: string | null
  heardAbout: string
  comeBack: boolean
  baptized: boolean
  spiritualFollowup: boolean
  receiveJesus: boolean
  joinCell: boolean
  serve: boolean
  suggestions: string | null
}

interface Props {
  newcomers: Newcomer[]
  filterTitle: string
  printDate: string
}

const HEARD_ABOUT_OPTIONS = [
  { value: 'invitation', label: 'Invitation par un proche' },
  { value: 'evangelisation', label: "Action d'évangélisation" },
  { value: 'reseaux_sociaux', label: 'Réseaux sociaux' },
  { value: 'famille_philadelphie', label: 'Famille Philadelphie' },
  { value: 'autre', label: 'Autre' },
]

function getHeardAboutLabel(value: string) {
  return HEARD_ABOUT_OPTIONS.find((opt) => opt.value === value)?.label || value || '—'
}

export default function AdminNewcomersPrint({ newcomers = [], filterTitle, printDate }: Props) {
  return (
    <PrintDocumentShell
      headTitle={filterTitle}
      moduleLabel="Administration de l'église — Nouveaux venus"
      filterTitle={filterTitle}
      printDate={printDate}
      totalLabel={`Total : ${newcomers.length} nouveau${newcomers.length > 1 ? 'x' : ''} venu${newcomers.length > 1 ? 's' : ''}`}
    >
      <table className="w-full text-left border-collapse text-[11px] border border-[#CBD5E1]">
        <thead>
          <tr className="bg-[#F5F3EF]">
            <th
              scope="col"
              className="border border-[#CBD5E1] px-2.5 py-2 font-bold text-[#1C1917]"
            >
              Date
            </th>
            <th
              scope="col"
              className="border border-[#CBD5E1] px-2.5 py-2 font-bold text-[#1C1917]"
            >
              Nom complet
            </th>
            <th
              scope="col"
              className="border border-[#CBD5E1] px-2.5 py-2 font-bold text-[#1C1917]"
            >
              Genre
            </th>
            <th
              scope="col"
              className="border border-[#CBD5E1] px-2.5 py-2 font-bold text-[#1C1917]"
            >
              Contact
            </th>
            <th
              scope="col"
              className="border border-[#CBD5E1] px-2.5 py-2 font-bold text-[#1C1917]"
            >
              Ville / Adresse
            </th>
            <th
              scope="col"
              className="border border-[#CBD5E1] px-2.5 py-2 font-bold text-[#1C1917]"
            >
              Origine
            </th>
            <th
              scope="col"
              className="border border-[#CBD5E1] px-2.5 py-2 font-bold text-[#1C1917]"
            >
              Décisions spirituelles
            </th>
          </tr>
        </thead>
        <tbody>
          {newcomers.length > 0 ? (
            newcomers.map((n) => {
              const decisions: string[] = []
              if (n.baptized) decisions.push('Baptisé(e)')
              if (n.spiritualFollowup) decisions.push('Suivi spirituel')
              if (n.receiveJesus) decisions.push('Reçu Jésus')
              if (n.joinCell) decisions.push('Rejoindre cellule')
              if (n.serve) decisions.push('Servir')
              if (n.comeBack) decisions.push('Revenir')

              return (
                <tr key={n.id} className="even:bg-[#FAF8F5] print-avoid-break">
                  <td className="border border-[#CBD5E1] px-2.5 py-2 text-[#1C1917] tabular-nums whitespace-nowrap">
                    {formatFrenchDate(n.date) || '—'}
                  </td>
                  <td className="border border-[#CBD5E1] px-2.5 py-2">
                    <div className="font-semibold text-[#1C1917]">
                      {n.lastname} {n.firstname}
                    </div>
                    {(n.profession || n.maritalStatus) && (
                      <div className="text-[10px] text-[#57534E]">
                        {[n.profession, n.maritalStatus].filter(Boolean).join(' · ')}
                      </div>
                    )}
                  </td>
                  <td className="border border-[#CBD5E1] px-2.5 py-2 text-[#1C1917]">
                    {n.gender === 'M' ? 'Homme' : n.gender === 'F' ? 'Femme' : '—'}
                  </td>
                  <td className="border border-[#CBD5E1] px-2.5 py-2">
                    <div className="font-medium text-[#1C1917] tabular-nums">{n.phone || '—'}</div>
                    {n.email && (
                      <div className="text-[10px] text-[#57534E] break-all">{n.email}</div>
                    )}
                  </td>
                  <td className="border border-[#CBD5E1] px-2.5 py-2 text-[#1C1917]">
                    <div className="font-medium">{n.city || '—'}</div>
                    {n.address && (
                      <div className="text-[10px] text-[#57534E] break-words">{n.address}</div>
                    )}
                  </td>
                  <td className="border border-[#CBD5E1] px-2.5 py-2 text-[#1C1917]">
                    {getHeardAboutLabel(n.heardAbout)}
                  </td>
                  <td className="border border-[#CBD5E1] px-2.5 py-2">
                    {decisions.length > 0 ? (
                      <div className="flex flex-wrap gap-1">
                        {decisions.map((d) => (
                          <span
                            key={d}
                            className="inline-block px-1.5 py-0.5 text-[9.5px] font-semibold border border-[#78716C] bg-[#F5F3EF] text-[#1C1917] rounded"
                          >
                            {d}
                          </span>
                        ))}
                      </div>
                    ) : (
                      <span className="italic text-[#57534E]">Aucune</span>
                    )}
                  </td>
                </tr>
              )
            })
          ) : (
            <tr>
              <td
                colSpan={7}
                className="border border-[#CBD5E1] px-4 py-8 text-center text-[#57534E] italic"
              >
                Aucun nouveau venu trouvé pour cette sélection.
              </td>
            </tr>
          )}
        </tbody>
      </table>
    </PrintDocumentShell>
  )
}
