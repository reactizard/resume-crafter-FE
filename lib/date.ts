import { format, isValid, parseISO } from "date-fns"

export function formatDate(value: string | Date): string {
  const date = value instanceof Date ? value : parseISO(value)
  if (!isValid(date)) {
    return "-"
  }
  return format(date, "dd MMM, yyyy")
}
