export function ErrorState({ message }: { message: string }) {
  return (
    <div
      className="rounded-2xl border border-[#F9D7DA] bg-[#FFF8F8] px-5 py-4 text-sm font-semibold text-[#B4232A]"
      role="alert"
    >
      {message}
    </div>
  )
}
