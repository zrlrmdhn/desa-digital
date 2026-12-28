import { ArrowDownRight, ArrowUpRight, FileText, House, MessageSquareWarning, Users } from "lucide-react";

const iconMap = { users: Users, house: House, file: FileText, message: MessageSquareWarning };
type Props = { label: string; value: string; change: string; note: string; icon: keyof typeof iconMap; tone: string };

export function StatCard({ label, value, change, note, icon, tone }: Props) {
  const Icon = iconMap[icon];
  const tones: Record<string, string> = {
    green: "bg-brand-50 text-brand-700", blue: "bg-blue-50 text-blue-700",
    orange: "bg-orange-50 text-orange-700", purple: "bg-violet-50 text-violet-700",
  };
  const positive = change.startsWith("+");
  return (
    <div className="panel p-5">
      <div className="flex items-start justify-between">
        <div><p className="text-xs font-medium text-slate-500">{label}</p><p className="mt-3 text-[27px] font-bold tracking-tight text-slate-900">{value}</p></div>
        <div className={`grid h-11 w-11 place-items-center rounded-xl ${tones[tone] ?? tones.green}`}><Icon size={20}/></div>
      </div>
      <div className="mt-4 flex items-center gap-1.5 text-[11px]">
        <span className={`inline-flex items-center gap-0.5 font-bold ${positive ? "text-brand-700" : "text-orange-600"}`}>
          {positive ? <ArrowUpRight size={13}/> : <ArrowDownRight size={13}/>} {change}
        </span><span className="text-slate-400">{note}</span>
      </div>
    </div>
  );
}