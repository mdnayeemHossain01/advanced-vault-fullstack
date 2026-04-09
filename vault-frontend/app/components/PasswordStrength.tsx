"use client";

interface Props {
  password: string;
}

function getStrength(pw: string): { score: number; label: string; color: string } {
  if (!pw) return { score: 0, label: "", color: "" };
  let score = 0;
  if (pw.length >= 8) score++;
  if (pw.length >= 14) score++;
  if (/[A-Z]/.test(pw) && /[a-z]/.test(pw)) score++;
  if (/[0-9]/.test(pw)) score++;
  if (/[^A-Za-z0-9]/.test(pw)) score++;

  if (score <= 1) return { score: 1, label: "Weak", color: "bg-rose-500" };
  if (score === 2) return { score: 2, label: "Fair", color: "bg-amber-400" };
  if (score === 3) return { score: 3, label: "Good", color: "bg-yellow-300" };
  return { score: 4, label: "Strong", color: "bg-emerald-400" };
}

export default function PasswordStrength({ password }: Props) {
  if (!password) return null;
  const { score, label, color } = getStrength(password);

  return (
    <div className="mt-1.5 space-y-1">
      <div className="flex gap-1">
        {[1, 2, 3, 4].map((i) => (
          <div
            key={i}
            className={`h-1 flex-1 rounded-full transition-all duration-300 ${
              i <= score ? color : "bg-slate-700"
            }`}
          />
        ))}
      </div>
      <p className={`text-xs font-medium ${
        score === 1 ? "text-rose-400" :
        score === 2 ? "text-amber-400" :
        score === 3 ? "text-yellow-300" :
        "text-emerald-400"
      }`}>
        {label}
      </p>
    </div>
  );
}
