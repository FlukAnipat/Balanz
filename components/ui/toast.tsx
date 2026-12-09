import { Check } from "lucide-react";

export function Toast({ message }: { message: string }) {
  return message ? <div className="toast" role="status"><Check size={18}/>{message}</div> : null;
}
