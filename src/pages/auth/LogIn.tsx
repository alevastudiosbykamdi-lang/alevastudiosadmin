
import { useEffect, useRef, useState } from "react";
import { ArrowLeft, Loader2, ShieldCheck } from "lucide-react";
import { useMutation } from "@tanstack/react-query";
import { authStorage, logout } from "@/lib/auth-storage";
import { requestCode, verifyCode } from "@/api/requests/auth";
import { toast, Toaster } from "sonner";
import { useNavigate } from "react-router-dom";

type LoginView = "email" | "code";

const RESEND_SECONDS = 60;

const LogIn = () => {
  const [view, setView] = useState<LoginView>("email");
  const [email, setEmail] = useState("");
  const [digits, setDigits] = useState(["", "", "", "", "", ""]);
  const [countdown, setCountdown] = useState(0);

  const inputRefs = useRef<(HTMLInputElement | null)[]>([]);
  const navigate = useNavigate();

  useEffect(() => {
    if (countdown <= 0) return;

    const timer = setInterval(() => {
      setCountdown((current) => Math.max(0, current - 1));
    }, 1000);

    return () => clearInterval(timer);
  }, [countdown]);

  const requestCodeMutation = useMutation({
    mutationFn: requestCode,

    onSuccess: () => {
      setView("code");
      setDigits(["", "", "", "", "", ""]);
      setCountdown(RESEND_SECONDS);

      setTimeout(() => inputRefs.current[0]?.focus(), 0);
      toast.success("Verification code sent to your email.");
    },

    onError: (error) => {
      console.error("Failed to send login code:", error);
      toast.error(
        (error as Error).message || "Unable to send verification code."
      );
    },
  });

  const verifyCodeMutation = useMutation({
    mutationFn: verifyCode,

    onSuccess: (response) => {
      const session = response.data;
      const user = session.user;

      authStorage.setSession(session);

      if (
        user.role !== "admin" &&
        user.role !== "super_admin" &&
        user.role !== "staff"
      ) {
        void logout();
        setDigits(["", "", "", "", "", ""]);
        toast.error("You are not authorised to access this portal.");
        return;
      }

      navigate("/analytics", { replace: true });
    },

    onError: (error) => {
      toast.error(
        "Code verification failed: " + (error as Error).message
      );

      setDigits(["", "", "", "", "", ""]);
      inputRefs.current[0]?.focus();
    },
  });

  const handleSendCode = (
    event: React.FormEvent<HTMLFormElement>
  ) => {
    event.preventDefault();

    if (!email.trim()) return;

    requestCodeMutation.mutate({
      email: email.trim(),
    });
  };

  const handleDigitChange = (index: number, value: string) => {
    const cleaned = value.replace(/\D/g, "").slice(0, 1);

    const next = [...digits];
    next[index] = cleaned;

    setDigits(next);

    if (cleaned && index < digits.length - 1) {
      inputRefs.current[index + 1]?.focus();
    }

    const fullCode = next.join("");

    if (
      fullCode.length === digits.length &&
      !verifyCodeMutation.isPending
    ) {
      verifyCodeMutation.mutate({
        email,
        code: fullCode,
      });
    }
  };

  const handleDigitKeyDown = (
    index: number,
    event: React.KeyboardEvent<HTMLInputElement>
  ) => {
    if (
      event.key === "Backspace" &&
      !digits[index] &&
      index > 0
    ) {
      inputRefs.current[index - 1]?.focus();
    }
  };

  const handleDigitPaste = (
    event: React.ClipboardEvent<HTMLInputElement>
  ) => {
    event.preventDefault();

    if (verifyCodeMutation.isPending) return;

    const pasted = event.clipboardData
      .getData("text")
      .replace(/\D/g, "")
      .slice(0, digits.length);

    if (!pasted) return;

    const next = [...digits];

    for (let i = 0; i < pasted.length; i++) {
      next[i] = pasted[i];
    }

    setDigits(next);

    inputRefs.current[
      Math.min(pasted.length, digits.length - 1)
    ]?.focus();

    if (pasted.length === digits.length) {
      verifyCodeMutation.mutate({
        email,
        code: pasted,
      });
    }
  };

  const handleResend = () => {
    if (countdown > 0 || !email.trim()) return;

    requestCodeMutation.mutate({
      email: email.trim(),
    });
  };

  return (
    <div className="flex min-h-screen bg-[#f7f0e8] p-3">
      {/* Brand panel */}
      <div className="relative hidden w-[52%] overflow-hidden rounded-xl bg-[#29251f] lg:block">
        <div className="absolute inset-0 bg-gradient-to-br from-[#9b654b] via-[#29251f] to-[#29251f]" />

        <div className="absolute -right-32 top-20 h-96 w-96 rounded-full border border-[#d8ad91]/20" />
        <div className="absolute -right-20 top-32 h-80 w-80 rounded-full border border-[#d8ad91]/15" />
        <div className="absolute -bottom-40 -left-20 h-96 w-96 rounded-full border border-[#d8ad91]/15" />

        <div className="relative z-10 flex h-full flex-col justify-between p-14">
          <div className="flex items-center gap-4">
            <div className="flex h-12 w-12 items-center justify-center rounded-md border border-[#d8ad91]/40 bg-[#f7f0e8]/10">
              <span className="font-serif text-2xl text-[#f7f0e8]">
                A
              </span>
            </div>

            <div>
              <p className="text-base font-medium tracking-wide text-white">
                Aleva Studios
              </p>
              <p className="mt-0.5 text-[10px] uppercase tracking-[0.25em] text-[#d8ad91]">
                By Kamdi
              </p>
            </div>
          </div>

          <div className="max-w-lg">
            <div className="mb-7 h-px w-14 bg-[#d8ad91]" />

            <p className="mb-5 text-[11px] font-medium uppercase tracking-[0.25em] text-[#d8ad91]">
              Studio Management
            </p>

            <h1 className="font-serif text-5xl font-medium leading-[1.15] tracking-tight text-white xl:text-6xl">
              Creativity deserves
              <br />
              exceptional
              <br />
              management.
            </h1>

            <p className="mt-7 max-w-md text-sm leading-7 text-white/65">
              Your central space for managing studio bookings,
              services, clients, payments, and the everyday
              operations of Aleva Studios.
            </p>
          </div>

          <div className="flex items-center justify-between text-[10px] uppercase tracking-[0.18em] text-white/40">
            <span>Aleva Studios By Kamdi</span>
            <span>Admin Access</span>
          </div>
        </div>
      </div>

      {/* Login panel */}
      <div className="relative flex min-h-screen flex-1 flex-col items-center justify-center px-6 py-12">
        {/* Mobile branding */}
        <div className="mb-14 flex items-center gap-3 lg:hidden">
          <div className="flex h-11 w-11 items-center justify-center rounded-md bg-[#29251f]">
            <span className="font-serif text-2xl text-[#f7f0e8]">
              A
            </span>
          </div>

          <div>
            <p className="text-[15px] font-medium text-[#29251f]">
              Aleva Studios
            </p>
            <p className="mt-0.5 text-[10px] uppercase tracking-[0.2em] text-[#9b654b]">
              By Kamdi · Admin Portal
            </p>
          </div>
        </div>

        <div className="w-full max-w-[380px]">
          {/* Email view */}
          {view === "email" && (
            <>
              <div className="mb-10">
                <p className="mb-3 text-[11px] font-medium uppercase tracking-[0.22em] text-[#9b654b]">
                  Welcome back
                </p>

                <h2 className="font-serif text-[2.35rem] font-medium leading-tight tracking-tight text-[#29251f]">
                  Sign in to your account
                </h2>

                <p className="mt-4 text-sm leading-6 text-[#78716c]">
                  Enter your authorised email address and we'll
                  send you a secure login code.
                </p>
              </div>

              <form onSubmit={handleSendCode} className="space-y-5">
                <div>
                  <label
                    htmlFor="login-email"
                    className="mb-2 block text-sm font-medium text-[#29251f]"
                  >
                    Email address
                  </label>

                  <input
                    id="login-email"
                    type="email"
                    name="email"
                    required
                    autoFocus
                    placeholder="you@example.com"
                    value={email}
                    onChange={(event) => setEmail(event.target.value)}
                    className="h-[52px] w-full rounded-md border border-[#ded8d0] bg-white px-4 text-sm text-[#29251f] outline-none transition focus:border-[#9b654b] focus:ring-1 focus:ring-[#9b654b]/20"
                  />
                </div>

                <button
                  type="submit"
                  disabled={requestCodeMutation.isPending}
                  className="flex h-[52px] w-full cursor-pointer items-center justify-center rounded-md bg-[#29251f] text-sm font-medium text-white transition-all duration-200 hover:bg-[#9b654b] disabled:cursor-not-allowed disabled:opacity-60 active:scale-[0.99]"
                >
                  {requestCodeMutation.isPending ? (
                    <Loader2 size={19} className="animate-spin" />
                  ) : (
                    "Send Login Code"
                  )}
                </button>
              </form>

              <div className="my-9 flex items-center gap-4">
                <div className="h-px flex-1 bg-[#e4ded6]" />

                <span className="text-[10px] font-medium uppercase tracking-[0.16em] text-[#a8a29e]">
                  Secure access
                </span>

                <div className="h-px flex-1 bg-[#e4ded6]" />
              </div>

              <div className="rounded-md border border-[#e7e0d7] bg-[#fdfbf8] px-5 py-4">
                <div className="flex gap-3">
                  <div className="mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-[#d8ad91]/30">
                    <ShieldCheck
                      size={16}
                      className="text-[#9b654b]"
                    />
                  </div>

                  <p className="text-xs leading-5 text-[#78716c]">
                    Admin access is restricted to authorised
                    Aleva Studios team members. A six-digit
                    verification code will be sent to your email.
                  </p>
                </div>
              </div>

              <p className="mt-8 text-center text-[11px] leading-5 text-[#a8a29e]">
                Your verification code expires after a limited
                time and can only be used once.
              </p>
            </>
          )}

          {/* Verification view */}
          {view === "code" && (
            <>
              <button
                type="button"
                onClick={() => setView("email")}
                className="mb-6 flex items-center gap-2 text-sm text-[#78716c] transition-colors hover:text-[#29251f]"
              >
                <ArrowLeft size={16} />
                Back
              </button>

              <div className="mb-10">
                <p className="mb-3 text-[11px] font-medium uppercase tracking-[0.22em] text-[#9b654b]">
                  Verification
                </p>

                <h2 className="font-serif text-[2.35rem] font-medium leading-tight tracking-tight text-[#29251f]">
                  Enter your code
                </h2>

                <p className="mt-4 text-sm leading-6 text-[#78716c]">
                  We sent a 6-digit verification code to{" "}
                  <span className="font-medium text-[#29251f]">
                    {email}
                  </span>.
                </p>
              </div>

              <div className="flex justify-between gap-2">
                {digits.map((digit, index) => (
                  <input
                    key={index}
                    ref={(element) => {
                      inputRefs.current[index] = element;
                    }}
                    type="text"
                    inputMode="numeric"
                    autoComplete="one-time-code"
                    maxLength={1}
                    value={digit}
                    disabled={verifyCodeMutation.isPending}
                    onChange={(event) =>
                      handleDigitChange(index, event.target.value)
                    }
                    onKeyDown={(event) =>
                      handleDigitKeyDown(index, event)
                    }
                    onPaste={handleDigitPaste}
                    className="h-12 w-12 rounded-md border border-[#ded8d0] bg-white text-center text-xl font-semibold text-[#29251f] outline-none transition focus:border-[#9b654b] focus:ring-1 focus:ring-[#9b654b]/20 disabled:opacity-60"
                  />
                ))}
              </div>

              {verifyCodeMutation.isPending && (
                <div className="mt-5 flex justify-center">
                  <Loader2
                    size={19}
                    className="animate-spin text-[#9b654b]"
                  />
                </div>
              )}

              <div className="mt-7 text-center text-sm text-[#78716c]">
                {countdown > 0 ? (
                  <span>Resend code in {countdown}s</span>
                ) : (
                  <button
                    type="button"
                    onClick={handleResend}
                    disabled={requestCodeMutation.isPending}
                    className="font-medium text-[#9b654b] underline underline-offset-4 disabled:opacity-60"
                  >
                    {requestCodeMutation.isPending
                      ? "Sending..."
                      : "Resend code"}
                  </button>
                )}
              </div>

              <div className="mt-9 rounded-md border border-[#e7e0d7] bg-[#fdfbf8] px-5 py-4">
                <p className="text-center text-xs leading-5 text-[#78716c]">
                  The code is valid for a limited time and can
                  only be used once.
                </p>
              </div>
            </>
          )}
        </div>

        <p className="absolute bottom-6 text-[10px] tracking-wide text-[#a8a29e]">
          © {new Date().getFullYear()} Aleva Studios By Kamdi
        </p>
      </div>

      <Toaster
        position="top-right"
        richColors
        toastOptions={{
          classNames: {
            success:
              "!bg-[#f0f5ed] !border !border-[#c9d9c0] !text-[#29251f]",
            error:
              "!bg-[#fdf0ed] !border !border-[#e8c6bd] !text-[#9b3f32]",
          },
        }}
      />
    </div>
  );
};

export default LogIn;
