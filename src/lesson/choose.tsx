import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";

export interface ChooseProps { label: string; empty?: string; value?: string; options: { value: string; text: string }[]; onChoose: (value: string) => void }
export default function Choose({ label, empty, value, options, onChoose }: ChooseProps) {
  return (
    <Select value={value} onValueChange={onChoose}>
      <SelectTrigger aria-label={label}><SelectValue placeholder={empty} /></SelectTrigger>
      <SelectContent>{options.map((o) => <SelectItem key={o.value} value={o.value}>{o.text}</SelectItem>)}</SelectContent>
    </Select>
  );
}
