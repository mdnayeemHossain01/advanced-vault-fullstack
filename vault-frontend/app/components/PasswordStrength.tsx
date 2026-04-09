"use client";

interface Props {
  password: string;
}

function getStrength(pw: string): { score: number; label: string; color: string } {
  if (!pw) return { score: 0, label: "", color: "" };
  let score = 0;
  if (pw.length >= 8)  score++;
  if (pw.length >= 14) score++;
  if (/[A-Z]/.test(pw) && /[a-z]/.test(pw)) score++;
  if (/\d/.test(pw)) score++;
  if (/[^A-Za-z0-9]/.test(pw)) score++;

  if (score <= 1) return { score: 1, label: "Weak",   color: "bg-rose-400" };
  if (score <= 2) return { score: 2, label: "Fair",   color: "bg-amber-400" };
  if (score <= 3) return { score: 3, label: "Good",   color: "bg-blue-400" };
  return              { score: 4, label: "Strong", color: "bg-emerald-500" };
}

export default function PasswordStrength({ password }: Props) {
  const { score, label, color } = getStrength(password);
  if (!password) return null;

  return (
    <div className="mt-2 space-y-1">
      <div className="flex gap-1">
        {[1, 2, 3, 4].map((i) => (
          <div
            key={i}
            className={`h-1 flex-1 rounded-full transition-all duration-300 ${
              i <= score ? color : "bg-slate-200"
            }`}
          />
        ))}
      </div>
      <p className={`text-[10px] font-semibold ${
        score === 1 ? "text-rose-500" :
        score === 2 ? "text-amber-500" :
        score === 3 ? "text-blue-500" :
        "text-emerald-600"
      }`}>
        {label}
      </p>
    </div>
  );
}
