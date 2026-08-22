import  { useEffect } from "react"

export type Toast = { id: string; message: string; type?: "success" | "error" | "info" }

export default function ToastContainer({ toasts, removeToast }: { toasts: Toast[]; removeToast: (id: string) => void }) {
  useEffect(() => {
    const timers = toasts.map((t) => {
      const id = setTimeout(() => removeToast(t.id), 4000)
      return id
    })
    return () => timers.forEach((id) => clearTimeout(id))
  }, [toasts])

  if (!toasts || toasts.length === 0) return null
  return (
    <div className="fixed right-4 bottom-4 z-50 flex flex-col gap-2">
      {toasts.map((t) => (
        <div key={t.id} className={`px-4 py-2 rounded shadow-lg text-white ${t.type === 'error' ? 'bg-red-600' : t.type === 'info' ? 'bg-blue-600' : 'bg-green-600'}`}>
          {t.message}
        </div>
      ))}
    </div>
  )
}
