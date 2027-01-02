import PrintDocumentShell from '../../components/PrintDocumentShell'

interface Ministry {
  id: number
  name: string
}

interface Member {
  id: number
  firstname: string
  lastname: string
  email: string | null
  phone: string | null
  gender: 'M' | 'F' | null
  dateIntegration: string | null
  statut: 'actif' | 'inactif'
  typeMember: 'responsable' | 'membre' | 'visiteur' | null
  ministry: Ministry | null
  createdAt: string
}

interface Props {
  members: Member[]
  filterTitle: string
  printDate: string
}

const TYPE_MEMBER_LABELS: Record<string, string> = {
  responsable: 'Responsable',
  membre: 'Membre',
  visiteur: 'Visiteur',
}

export default function AdminMembresPrint({ members = [], filterTitle, printDate }: Props) {
  return (
    <PrintDocumentShell
      headTitle={filterTitle}
      moduleLabel="Administration de l'église — Répertoire des membres"
      filterTitle={filterTitle}
      printDate={printDate}
      totalLabel={`Total : ${members.length} membre${members.length > 1 ? 's' : ''}`}
    >
      <table className="w-full text-left border-collapse text-[12px] border border-[#CBD5E1]">
        <thead>
          <tr className="bg-[#F5F3EF]">
            <th
              scope="col"
              className="border border-[#CBD5E1] px-3 py-2 font-bold text-[#1C1917] w-10 text-center"
            >
              #
            </th>
            <th scope="col" className="border border-[#CBD5E1] px-3 py-2 font-bold text-[#1C1917]">
              Nom complet
            </th>
            <th scope="col" className="border border-[#CBD5E1] px-3 py-2 font-bold text-[#1C1917]">
              Contact
            </th>
            <th scope="col" className="border border-[#CBD5E1] px-3 py-2 font-bold text-[#1C1917]">
              Ministère
            </th>
            <th scope="col" className="border border-[#CBD5E1] px-3 py-2 font-bold text-[#1C1917]">
              Genre
            </th>
            <th scope="col" className="border border-[#CBD5E1] px-3 py-2 font-bold text-[#1C1917]">
              Statut
            </th>
            <th scope="col" className="border border-[#CBD5E1] px-3 py-2 font-bold text-[#1C1917]">
              Catégorie
            </th>
          </tr>
        </thead>
        <tbody>
          {members.length > 0 ? (
            members.map((m, idx) => (
              <tr key={m.id} className="even:bg-[#FAF8F5] print-avoid-break">
                <td className="border border-[#CBD5E1] px-3 py-2 text-center text-[#57534E] tabular-nums">
                  {idx + 1}
                </td>
                <td className="border border-[#CBD5E1] px-3 py-2 font-semibold text-[#1C1917]">
                  {m.firstname} {m.lastname}
                </td>
                <td className="border border-[#CBD5E1] px-3 py-2">
                  <div className="text-[#1C1917] tabular-nums">{m.phone || '—'}</div>
                  {m.email && <div className="text-[#57534E] text-[11px] break-all">{m.email}</div>}
                </td>
                <td className="border border-[#CBD5E1] px-3 py-2 text-[#1C1917]">
                  {m.ministry ? (
                    m.ministry.name
                  ) : (
                    <span className="italic text-[#57534E]">Aucun</span>
                  )}
                </td>
                <td className="border border-[#CBD5E1] px-3 py-2 text-[#1C1917]">
                  {m.gender === 'M' ? 'Homme' : m.gender === 'F' ? 'Femme' : '—'}
                </td>
                <td className="border border-[#CBD5E1] px-3 py-2">
                  <span
                    className={`inline-block px-2 py-0.5 rounded border text-[10px] font-bold uppercase tracking-wide ${
                      m.statut === 'actif'
                        ? 'border-[#15803D] text-[#166534] bg-[#F0FDF4]'
                        : 'border-[#57534E] text-[#44403C] bg-[#F5F5F4]'
                    }`}
                  >
                    {m.statut === 'actif' ? 'Actif' : 'Inactif'}
                  </span>
                </td>
                <td className="border border-[#CBD5E1] px-3 py-2 text-[#1C1917] font-medium">
                  {m.typeMember ? (TYPE_MEMBER_LABELS[m.typeMember] ?? m.typeMember) : '—'}
                </td>
              </tr>
            ))
          ) : (
            <tr>
              <td
                colSpan={7}
                className="border border-[#CBD5E1] px-4 py-8 text-center text-[#57534E] italic"
              >
                Aucun membre trouvé pour cette sélection.
              </td>
            </tr>
          )}
        </tbody>
      </table>
    </PrintDocumentShell>
  )
}
