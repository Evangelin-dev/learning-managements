
import { useState } from "react";
import {
  X,
  Smartphone,
  CreditCard,
  Landmark,
  Wallet,
  CheckCircle2,
  ShieldCheck,
  ArrowLeft,
  Loader2,
  GraduationCap,
  Lock,
  Check,
  KeyRound,
} from "lucide-react";
import { redeemAccessKey } from "@/lib/learning";
import { CourseDisclaimer } from "@/components/site/CourseDisclaimer";

type PaymentMethod = "UPI" | "Card" | "Net Banking" | "Wallet";

interface PaymentModalProps {
  open: boolean;
  onClose: () => void;
  amount?: number;
  courseName?: string;
  courseId?: number;
  onSuccess?: () => void;
}

const DISCLAIMER_VERSION = "1.0";

const paymentMethods: {
  name: PaymentMethod;
  icon: typeof Smartphone;
  description: string;
}[] = [
    {
      name: "UPI",
      icon: Smartphone,
      description: "Google Pay, PhonePe, Paytm",
    },
    {
      name: "Card",
      icon: CreditCard,
      description: "Credit / Debit Card",
    },
    {
      name: "Net Banking",
      icon: Landmark,
      description: "Pay using your bank account",
    },
    {
      name: "Wallet",
      icon: Wallet,
      description: "Demo wallet payment",
    },
  ];

export function PaymentModal({
  open,
  onClose,
  amount = 1999,
  courseName = "Stock Market Masterclass",
  courseId,
  onSuccess,
}: PaymentModalProps) {
  const [method, setMethod] = useState<PaymentMethod>("UPI");

  const [step, setStep] = useState<
    "select" | "details" | "processing" | "success" | "failed"
  >("select");

  const [upiId, setUpiId] = useState("");
  const [cardNumber, setCardNumber] = useState("");
  const [cardName, setCardName] = useState("");
  const [expiry, setExpiry] = useState("");
  const [cvv, setCvv] = useState("");
  const [bank, setBank] = useState("");
  const [wallet, setWallet] = useState("Paytm");
  const [error, setError] = useState("");
  const [disclaimerAccepted, setDisclaimerAccepted] = useState(false);
  const [accessKey, setAccessKey] = useState("");

  if (!open) return null;

  // Reset modal
  const resetModal = () => {
    setStep("select");
    setMethod("UPI");
    setError("");
    setUpiId("");
    setCardNumber("");
    setCardName("");
    setExpiry("");
    setCvv("");
    setBank("");
    setWallet("Paytm");
    setDisclaimerAccepted(false);
    setAccessKey("");
  };

  const closeModal = () => {
    resetModal();
    onClose();
  };

  // Start payment
  const startPayment = async () => {
    setError("");

    if (!disclaimerAccepted) {
      setError("Please accept the Disclaimer before proceeding.");
      return;
    }
    if (!accessKey.trim()) {
      setError("Please enter your course access key.");
      return;
    }

    // Save Disclaimer acceptance
    try {
      const acceptanceRecord = {
        courseName,
        amount,
        disclaimerVersion: DISCLAIMER_VERSION,
        accepted: true,
        acceptedAt: new Date().toISOString(),
      };

      localStorage.setItem(
        "disclaimer-acceptance",
        JSON.stringify(acceptanceRecord)
      );
    } catch {
      setError("Unable to save Disclaimer acceptance. Please try again.");
      return;
    }

    setStep("processing");
    try {
      await redeemAccessKey(accessKey.trim(), true, DISCLAIMER_VERSION);
      setStep("success");
      onSuccess?.();
    } catch (err) {
      setStep("select");
      setError(
        err instanceof Error
          ? err.message
          : "Invalid access key. Please try again.",
      );
    }
  };

  // Format card number
  const formatCardNumber = (value: string) => {
    const digits = value.replace(/\D/g, "").slice(0, 16);
    return digits.replace(/(.{4})/g, "$1 ").trim();
  };

  return (
    <div
      className="fixed inset-0 z-[100] flex items-center justify-center bg-slate-950/70 p-2 backdrop-blur-sm sm:p-4"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) closeModal();
      }}
    >
      <div className="relative max-h-[85vh] w-full max-w-md overflow-y-auto rounded-2xl bg-white shadow-2xl">
        {/* Close Button */}
        <button
          onClick={closeModal}
          className="absolute right-3 top-3 z-10 rounded-full bg-white/90 p-1.5 text-slate-500 shadow-sm transition hover:bg-slate-100"
          aria-label="Close payment"
        >
          <X size={19} />
        </button>

        {/* Compact Header */}
        <div className="bg-gradient-to-br from-indigo-700 via-violet-700 to-purple-700 px-5 pb-4 pt-5 text-white">
          <div className="mb-3 flex items-center gap-2">
            <div className="rounded-lg bg-white/15 p-1.5">
              <GraduationCap size={21} />
            </div>

            <span className="text-base font-bold">
              Your Learning Journey
            </span>
          </div>

          <p className="text-xs text-indigo-100">
            Your Course
          </p>

          <div className="mt-1 flex items-center justify-between gap-3">
            <div className="min-w-0">
              <h2 className="text-2xl font-extrabold">
                ₹{amount.toLocaleString("en-IN")}
              </h2>

              <p className="mt-0.5 truncate text-xs text-indigo-100">
                {courseName}
              </p>
            </div>

            <span className="shrink-0 rounded-full bg-emerald-400/20 px-2.5 py-1 text-[10px] font-bold text-emerald-200">
              Bestseller
            </span>
          </div>
        </div>

        <div className="p-4 sm:p-5">
          {/* Payment Selection */}
          {step === "select" && (
            <>
              <h3 className="mb-1 text-lg font-bold text-slate-900">
                Your Course
              </h3>

              <p className="mb-3 text-xs text-slate-500">
                Complete your order and start learning today.
              </p>

              {/* Course Summary */}
              <div className="rounded-xl border border-slate-200 bg-slate-50 p-3">
                <div className="flex items-center gap-3">
                  <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-indigo-100 text-indigo-600">
                    <GraduationCap size={22} />
                  </div>

                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-bold text-slate-900">
                      {courseName}
                    </p>

                    <p className="text-[11px] text-slate-500">
                      Online Course · 1 Year Access
                    </p>
                  </div>

                  <span className="whitespace-nowrap text-sm font-bold text-slate-900">
                    ₹{amount.toLocaleString("en-IN")}
                  </span>
                </div>
              </div>

              {/* Course Access Key */}
              <h3 className="mb-1 mt-5 text-lg font-bold text-slate-900">
                Enter Course Access Key
              </h3>
              <p className="mb-3 text-xs text-slate-500">
                Enter the one-time key you received after your purchase.
              </p>
              <div className="relative">
                <KeyRound
                  size={17}
                  className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"
                />
                <input
                  value={accessKey}
                  onChange={(event) => {
                    setAccessKey(event.target.value.toUpperCase());
                    setError("");
                  }}
                  placeholder="VLY-XXXX-XXXX"
                  maxLength={40}
                  className="w-full rounded-lg border border-slate-300 py-3 pl-10 pr-3 font-mono text-sm font-bold uppercase tracking-wider text-slate-900 outline-none focus:border-indigo-600 focus:ring-2 focus:ring-indigo-100"
                />
              </div>

              <div className="mt-4">
                <CourseDisclaimer
                  id="cart-course-disclaimer"
                  checked={disclaimerAccepted}
                  onCheckedChange={(accepted) => {
                    setDisclaimerAccepted(accepted);
                    setError("");
                  }}
                />
              </div>

              {error && (
                <p
                  role="alert"
                  className="mt-3 rounded-lg bg-red-50 p-2.5 text-xs text-red-600"
                >
                  {error}
                </p>
              )}

              <button
                onClick={startPayment}
                disabled={!disclaimerAccepted || !accessKey.trim()}
                className="mt-4 flex w-full items-center justify-center gap-2 rounded-lg bg-indigo-600 py-3 text-sm font-bold text-white shadow-md shadow-indigo-200 transition hover:bg-indigo-700 disabled:cursor-not-allowed disabled:bg-slate-300 disabled:text-slate-500 disabled:shadow-none"
              >
                <Lock size={15} />
                Unlock Course
              </button>
            </>
          )}

          {/* Payment Details */}
          {step === "details" && (
            <>
              <button
                onClick={() => {
                  setStep("select");
                  setError("");
                }}
                className="mb-3 flex items-center gap-1.5 text-xs font-semibold text-indigo-600"
              >
                <ArrowLeft size={15} />
                Back to payment methods
              </button>

              <h3 className="mb-3 text-lg font-bold text-slate-900">
                {method} Payment
              </h3>

              {/* UPI */}
              {method === "UPI" && (
                <div className="space-y-2.5">
                  <p className="text-xs text-slate-500">
                    Enter a demo UPI ID.
                  </p>

                  <input
                    value={upiId}
                    onChange={(e) => setUpiId(e.target.value)}
                    placeholder="example@upi"
                    className="w-full rounded-lg border border-slate-300 px-3 py-2.5 text-sm text-slate-900 outline-none focus:border-indigo-600 focus:ring-2 focus:ring-indigo-100"
                  />

                  <div className="flex flex-wrap gap-3 text-xs font-semibold text-slate-600">
                    <span>Google Pay</span>
                    <span>PhonePe</span>
                    <span>Paytm</span>
                  </div>
                </div>
              )}

              {/* Card */}
              {method === "Card" && (
                <div className="space-y-3">
                  <div>
                    <label className="mb-1.5 block text-xs font-semibold text-slate-700">
                      Card Number
                    </label>

                    <input
                      value={cardNumber}
                      onChange={(e) =>
                        setCardNumber(formatCardNumber(e.target.value))
                      }
                      placeholder="1234 5678 9012 3456"
                      inputMode="numeric"
                      autoComplete="off"
                      className="w-full rounded-lg border border-slate-300 px-3 py-2.5 text-sm text-slate-900 outline-none focus:border-indigo-600"
                    />
                  </div>

                  <div>
                    <label className="mb-1.5 block text-xs font-semibold text-slate-700">
                      Cardholder Name
                    </label>

                    <input
                      value={cardName}
                      onChange={(e) => setCardName(e.target.value)}
                      placeholder="Name on card"
                      autoComplete="off"
                      className="w-full rounded-lg border border-slate-300 px-3 py-2.5 text-sm text-slate-900 outline-none focus:border-indigo-600"
                    />
                  </div>

                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="mb-1.5 block text-xs font-semibold text-slate-700">
                        Expiry
                      </label>

                      <input
                        value={expiry}
                        onChange={(e) => {
                          const digits = e.target.value
                            .replace(/\D/g, "")
                            .slice(0, 4);

                          setExpiry(
                            digits.length > 2
                              ? `${digits.slice(0, 2)}/${digits.slice(2)}`
                              : digits
                          );
                        }}
                        placeholder="MM/YY"
                        className="w-full rounded-lg border border-slate-300 px-3 py-2.5 text-sm text-slate-900 outline-none focus:border-indigo-600"
                      />
                    </div>

                    <div>
                      <label className="mb-1.5 block text-xs font-semibold text-slate-700">
                        CVV
                      </label>

                      <input
                        type="password"
                        value={cvv}
                        onChange={(e) =>
                          setCvv(
                            e.target.value.replace(/\D/g, "").slice(0, 4)
                          )
                        }
                        placeholder="123"
                        autoComplete="off"
                        className="w-full rounded-lg border border-slate-300 px-3 py-2.5 text-sm text-slate-900 outline-none focus:border-indigo-600"
                      />
                    </div>
                  </div>
                </div>
              )}

              {/* Net Banking */}
              {method === "Net Banking" && (
                <div className="space-y-2">
                  <label className="block text-xs font-semibold text-slate-700">
                    Select Your Bank
                  </label>

                  <select
                    value={bank}
                    onChange={(e) => setBank(e.target.value)}
                    className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2.5 text-sm text-slate-900 outline-none focus:border-indigo-600"
                  >
                    <option value="">Choose your bank</option>
                    <option>State Bank of India</option>
                    <option>HDFC Bank</option>
                    <option>ICICI Bank</option>
                    <option>Axis Bank</option>
                    <option>Punjab National Bank</option>
                    <option>Kotak Mahindra Bank</option>
                  </select>
                </div>
              )}

              {/* Wallet */}
              {method === "Wallet" && (
                <div className="space-y-2">
                  <label className="block text-xs font-semibold text-slate-700">
                    Select Wallet
                  </label>

                  <select
                    value={wallet}
                    onChange={(e) => setWallet(e.target.value)}
                    className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2.5 text-sm text-slate-900 outline-none focus:border-indigo-600"
                  >
                    <option>Paytm</option>
                    <option>Amazon Pay</option>
                    <option>Mobikwik</option>
                  </select>
                </div>
              )}

              {/* Mandatory Disclaimer */}
              <div className="mt-4">
                <CourseDisclaimer
                  id="payment-course-disclaimer"
                  checked={disclaimerAccepted}
                  onCheckedChange={(accepted) => {
                    setDisclaimerAccepted(accepted);
                    setError("");
                  }}
                />
              </div>

              {/* Error */}
              {error && (
                <p
                  role="alert"
                  className="mt-3 rounded-lg bg-red-50 p-2.5 text-xs text-red-600"
                >
                  {error}
                </p>
              )}

              {/* Pay Button */}
              <button
                onClick={startPayment}
                disabled={!disclaimerAccepted}
                className="mt-4 flex w-full items-center justify-center gap-2 rounded-lg bg-indigo-600 py-3 text-sm font-bold text-white shadow-md shadow-indigo-200 transition hover:bg-indigo-700 disabled:cursor-not-allowed disabled:bg-slate-300 disabled:text-slate-500 disabled:shadow-none"
              >
                <Lock size={15} />
                Pay ₹{amount.toLocaleString("en-IN")}
              </button>
            </>
          )}

          {/* Processing */}
          {step === "processing" && (
            <div className="flex flex-col items-center py-8 text-center">
              <Loader2
                size={45}
                className="animate-spin text-indigo-600"
              />

              <h3 className="mt-4 text-lg font-bold text-slate-900">
                Processing Payment...
              </h3>

              <p className="mt-1.5 text-xs text-slate-500">
                Please wait while we process your demo transaction.
              </p>
            </div>
          )}

          {/* Success */}
          {step === "success" && (
            <div className="flex flex-col items-center py-5 text-center">
              <div className="rounded-full bg-emerald-100 p-4">
                <CheckCircle2 size={45} className="text-emerald-600" />
              </div>

              <h3 className="mt-4 text-xl font-extrabold text-slate-900">
                Payment Successful!
              </h3>

              <p className="mt-1.5 text-xs text-slate-500">
                Your demo payment was successful.
              </p>

              <div className="mt-4 w-full rounded-xl bg-slate-50 p-4 text-left">
                <div className="flex justify-between gap-3 text-xs">
                  <span className="text-slate-500">Course</span>
                  <span className="text-right font-semibold text-slate-900">
                    {courseName}
                  </span>
                </div>

                <div className="mt-2.5 flex justify-between text-xs">
                  <span className="text-slate-500">Payment Method</span>
                  <span className="font-semibold text-slate-900">
                    {method}
                  </span>
                </div>

                <div className="mt-2.5 flex justify-between text-xs">
                  <span className="text-slate-500">Amount</span>
                  <span className="font-bold text-emerald-600">
                    ₹{amount.toLocaleString("en-IN")}
                  </span>
                </div>
              </div>

              <button
                onClick={closeModal}
                className="mt-4 w-full rounded-lg bg-indigo-600 py-3 text-sm font-bold text-white transition hover:bg-indigo-700"
              >
                Continue Learning
              </button>
            </div>
          )}

          {/* Footer */}
          {step !== "processing" && step !== "success" && (
            <div className="mt-4 flex items-center justify-center gap-1.5 text-[10px] text-slate-400">
              <ShieldCheck size={14} />
              <span>
                Demo Checkout · No real payment is processed
              </span>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
