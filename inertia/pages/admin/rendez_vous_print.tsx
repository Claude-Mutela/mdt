import PrintDocumentShell from '../../components/PrintDocumentShell'
import { formatFrenchDate } from '~/utils/media'

interface AppointmentPrint {
  id: number
  firstName: string
  lastName: string
  email: string
  phone: string
  date: string // YYYY-MM-DD
  time: string
  subject: string
  status: 'pending' | 'confirmed' | 'cancelled'
}

interface Props {
  appointments: AppointmentPrint[]
  filterTitle: string
  printDate: string
}

const STATUS_LABELS: Record<AppointmentPrint['status'], string> = {
  pending: 'En attente',
  confirmed: 'Confirmé',
  cancelled: 'Annulé',
}

export default function AdminAppointmentsPrint({
  appointments = [],
  filterTitle,
  printDate,
}: Props) {
  return (
    <PrintDocumentShell
      headTitle={filterTitle}
      moduleLabel="Administration de l'église — Rendez-vous pastoraux"
      filterTitle={filterTitle}
      printDate={printDate}
      totalLabel={`Total : ${appointments.length} rendez-vous`}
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
              Date &amp; heure (Kinshasa)
            </th>
            <th scope="col" className="border border-[#CBD5E1] px-3 py-2 font-bold text-[#1C1917]">
              Motif
            </th>
            <th scope="col" className="border border-[#CBD5E1] px-3 py-2 font-bold text-[#1C1917]">
              Statut
            </th>
          </tr>
        </thead>
        <tbody>
          {appointments.length > 0 ? (
            appointments.map((a, idx) => (
              <tr key={a.id} className="even:bg-[#FAF8F5] print-avoid-break">
                <td className="border border-[#CBD5E1] px-3 py-2 text-center text-[#57534E] tabular-nums">
                  {idx + 1}
                </td>
                <td className="border border-[#CBD5E1] px-3 py-2 font-semibold text-[#1C1917]">
                  {a.lastName} {a.firstName}
                </td>
                <td className="border border-[#CBD5E1] px-3 py-2">
                  <div className="font-medium text-[#1C1917] tabular-nums">{a.phone || '—'}</div>
                  {a.email && <div className="text-[11px] text-[#57534E] break-all">{a.email}</div>}
                </td>
                <td className="border border-[#CBD5E1] px-3 py-2 whitespace-nowrap tabular-nums">
                  <div className="font-semibold text-[#1C1917]">
                    {formatFrenchDate(a.date) || a.date || '—'}
                  </div>
                  <div className="text-[11px] text-[#44403C] font-medium">{a.time || '—'}</div>
                </td>
                <td className="border border-[#CBD5E1] px-3 py-2 text-[#1C1917] break-words">
                  {a.subject || '—'}
                </td>
                <td className="border border-[#CBD5E1] px-3 py-2 whitespace-nowrap">
                  <span
                    className={`inline-block px-2 py-0.5 text-[10px] font-bold border rounded uppercase tracking-wide ${
                      a.status === 'confirmed'
                        ? 'border-[#15803D] bg-[#F0FDF4] text-[#166534]'
                        : a.status === 'pending'
                          ? 'border-[#B45309] bg-[#FFFBEB] text-[#92400E]'
                          : 'border-[#B91C1C] bg-[#FEF2F2] text-[#991B1B]'
                    }`}
                  >
                    {STATUS_LABELS[a.status] ?? a.status}
                  </span>
                </td>
              </tr>
            ))
          ) : (
            <tr>
              <td
                colSpan={6}
                className="border border-[#CBD5E1] px-4 py-8 text-center text-[#57534E] italic"
              >
                Aucun rendez-vous trouvé pour cette sélection.
              </td>
            </tr>
          )}
        </tbody>
      </table>
    </PrintDocumentShell>
  )
}
