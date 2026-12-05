// app/component/steps/CheckoutSteps.tsx
//
// Single-page checkout, three sections:
//   1. Contact   — name, email, mobile
//   2. Address   — pincode first (auto-fills city/state + delivery estimate)
//   3. Payment   — online (Razorpay) or Cash on Delivery.
//                  COD only: the mobile number must be OTP-verified, to keep
//                  fake COD orders out. Online payments skip the OTP.

"use client";

import {
  forwardRef,
  useImperativeHandle,
  useRef,
  useState,
  useEffect,
} from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  Info,
  Shield,
  CheckCircle,
  Loader2,
  Truck,
  AlertTriangle,
  ChevronDown,
} from "lucide-react";

import {
  RecaptchaVerifier,
  signInWithPhoneNumber,
  ConfirmationResult,
} from "firebase/auth";
import { auth } from "@/app/lib/firebase";

declare global {
  interface Window {
    recaptchaVerifier: RecaptchaVerifier;
    confirmationResult: ConfirmationResult;
  }
}

import {
  useCheckoutStore,
  type Address,
  type PaymentMethod,
} from "@/app/store/checkoutStore";
import Tooltip from "@/app/component/shared/Tooltip";
import { usePrepaidDiscount } from "@/app/component/website/cart/CartOffers";
import { PrepaidInlineNote } from "@/app/component/website/checkout/PrepaidBanner";

// ─────────────────────────────────────────────────────────────────
// SHARED HELPERS
// ─────────────────────────────────────────────────────────────────
const PHONE_RE = /^[6-9]\d{9}$/;

function inputCls(err?: boolean) {
  return {
    background: "#fff",
    border: `1px solid ${err ? "#f87171" : "var(--rj-bone)"}`,
    borderRadius: "10px",
    color: "var(--rj-charcoal)",
    fontFamily: "var(--font-body,'DM Sans'),sans-serif",
    fontSize: "16px", // ≥16px stops iOS zooming into the field
    outline: "none",
    width: "100%",
    padding: "0.75rem 1rem",
    transition: "border-color 0.2s, box-shadow 0.2s",
  } as React.CSSProperties;
}

// Focus ring for inline-styled inputs (outline is off, so draw our own)
function focusRing(err?: boolean) {
  return {
    onFocus: (e: React.FocusEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) => {
      e.target.style.borderColor = "var(--rj-emerald)";
      e.target.style.boxShadow = "0 0 0 3px rgba(0,55,32,0.12)";
    },
    onBlur: (e: React.FocusEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) => {
      e.target.style.borderColor = err ? "#f87171" : "var(--rj-bone)";
      e.target.style.boxShadow = "none";
    },
  };
}

function FieldLabel({
  text,
  required,
  tip,
  htmlFor,
}: {
  text: string;
  required?: boolean;
  tip?: string;
  htmlFor?: string;
}) {
  return (
    <label
      htmlFor={htmlFor}
      className="flex items-center gap-1.5 font-cinzel text-[10px] tracking-widest uppercase font-bold mb-1.5"
      style={{ color: "var(--rj-charcoal)" }}
    >
      {text}
      {required && <span style={{ color: "#ef4444" }}>*</span>}
      {tip && (
        <Tooltip content={tip}>
          <Info size={11} style={{ color: "var(--rj-ash)", cursor: "help" }} />
        </Tooltip>
      )}
    </label>
  );
}

function ErrMsg({ msg, id }: { msg?: string; id?: string }) {
  return msg ? (
    <p
      id={id}
      role="alert"
      className="text-xs mt-1.5"
      style={{
        color: "#dc2626",
        fontFamily: "var(--font-body,'DM Sans'),sans-serif",
      }}
    >
      {msg}
    </p>
  ) : null;
}

function SectionShell({
  index,
  title,
  children,
}: {
  index: number;
  title: string;
  children: React.ReactNode;
}) {
  return (
    <section
      className="rounded-2xl p-5 sm:p-8"
      style={{
        background: "#fff",
        border: "1px solid var(--rj-bone)",
        boxShadow: "0 4px 24px rgba(0,0,0,0.05)",
      }}
    >
      <div className="flex items-center gap-3 mb-5">
        <span
          className="font-cinzel text-xs font-bold w-7 h-7 rounded-full flex items-center justify-center flex-shrink-0"
          style={{ background: "var(--rj-emerald)", color: "var(--rj-gold)" }}
        >
          {index}
        </span>
        <h2
          className="font-cormorant text-2xl font-light"
          style={{ color: "var(--rj-charcoal)" }}
        >
          {title}
        </h2>
      </div>
      {children}
    </section>
  );
}

export type SectionHandle = {
  validate: () => boolean;
};

// Remove an error key once the user starts correcting that field
function clearErr(
  setErrs: React.Dispatch<React.SetStateAction<Record<string, string>>>,
  key: string,
) {
  setErrs((p) => {
    if (!p[key]) return p;
    const n = { ...p };
    delete n[key];
    return n;
  });
}

// ─────────────────────────────────────────────────────────────────
// SECTION 1 — CONTACT
// ─────────────────────────────────────────────────────────────────
export const ContactSection = forwardRef<SectionHandle, { index: number }>(
  function ContactSection({ index }, ref) {
    const { contact, setContact, verifiedPhone } = useCheckoutStore();
    const [errs, setErrs] = useState<Record<string, string>>({});

    const rules = {
      name: (v: string) => (!v.trim() ? "Enter your full name" : ""),
      email: (v: string) =>
        !v.trim()
          ? "Enter your email for the order confirmation"
          : !/^\S+@\S+\.\S+$/.test(v.trim())
            ? "Enter an email like name@example.com"
            : "",
      phone: (v: string) =>
        !v
          ? "Enter your 10-digit mobile number"
          : !PHONE_RE.test(v)
            ? "Enter a valid 10-digit Indian mobile number"
            : "",
    };

    const runValidate = () => {
      const e: Record<string, string> = {};
      (Object.keys(rules) as (keyof typeof rules)[]).forEach((k) => {
        const msg = rules[k](contact[k]);
        if (msg) e[k] = msg;
      });
      setErrs(e);
      return Object.keys(e).length === 0;
    };

    useImperativeHandle(ref, () => ({ validate: runValidate }));

    // Validate a field when the user leaves it (never while typing)
    const blurValidate = (k: keyof typeof rules) => {
      const msg = rules[k](contact[k]);
      setErrs((p) => {
        const n = { ...p };
        if (msg) n[k] = msg;
        else delete n[k];
        return n;
      });
    };

    const isVerified =
      contact.phone.length === 10 && verifiedPhone === contact.phone;

    return (
      <SectionShell index={index} title="Contact details">
        <div className="flex flex-col gap-4">
          <div>
            <FieldLabel
              text="Full Name"
              required
              htmlFor="co-name"
              tip="Name as it should appear on the delivery label"
            />
            <input
              id="co-name"
              name="name"
              autoComplete="name"
              value={contact.name}
              onChange={(e) => {
                setContact({ name: e.target.value });
                clearErr(setErrs, "name");
              }}
              placeholder="Arjun Mehta"
              aria-invalid={!!errs.name}
              aria-describedby={errs.name ? "co-name-err" : undefined}
              style={inputCls(!!errs.name)}
              {...focusRing(!!errs.name)}
              onBlur={(e) => {
                focusRing(!!errs.name).onBlur(e);
                blurValidate("name");
              }}
            />
            <ErrMsg id="co-name-err" msg={errs.name} />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <FieldLabel
                text="Email"
                required
                htmlFor="co-email"
                tip="Order confirmation will be sent here"
              />
              <input
                id="co-email"
                name="email"
                type="email"
                inputMode="email"
                autoComplete="email"
                spellCheck={false}
                value={contact.email}
                onChange={(e) => {
                  setContact({ email: e.target.value });
                  clearErr(setErrs, "email");
                }}
                placeholder="arjun@email.com"
                aria-invalid={!!errs.email}
                aria-describedby={errs.email ? "co-email-err" : undefined}
                style={inputCls(!!errs.email)}
                {...focusRing(!!errs.email)}
                onBlur={(e) => {
                  focusRing(!!errs.email).onBlur(e);
                  blurValidate("email");
                }}
              />
              <ErrMsg id="co-email-err" msg={errs.email} />
            </div>

            <div>
              <FieldLabel
                text="Mobile Number"
                required
                htmlFor="co-phone"
                tip="We'll use this number for order updates and delivery."
              />
              <div
                className="flex items-center overflow-hidden rounded-[10px] bg-white transition-all duration-200 focus-within:border-[var(--rj-emerald)] focus-within:shadow-[0_0_0_3px_rgba(0,55,32,0.12)]"
                style={{
                  border: `1px solid ${errs.phone ? "#f87171" : "var(--rj-bone)"}`,
                }}
              >
                <span className="flex h-12 items-center border-r border-[var(--rj-bone)] px-3.5 text-sm font-medium text-slate-600">
                  +91
                </span>
                <input
                  id="co-phone"
                  name="tel"
                  type="tel"
                  inputMode="numeric"
                  autoComplete="tel-national"
                  value={contact.phone}
                  onChange={(e) => {
                    // keep the last 10 digits, so autofilled "+91 98…" works
                    const digits = e.target.value.replace(/\D/g, "");
                    setContact({ phone: digits.slice(-10) });
                    clearErr(setErrs, "phone");
                  }}
                  onBlur={() => blurValidate("phone")}
                  placeholder="98765 43210"
                  aria-invalid={!!errs.phone}
                  aria-describedby={errs.phone ? "co-phone-err" : undefined}
                  className="h-12 flex-1 min-w-0 bg-transparent px-3.5 text-base outline-none"
                />
                {isVerified && (
                  <span
                    className="flex items-center gap-1 pr-3.5 text-xs font-medium"
                    style={{ color: "var(--rj-emerald)" }}
                  >
                    <CheckCircle size={14} aria-hidden="true" /> Verified
                  </span>
                )}
              </div>
              <ErrMsg id="co-phone-err" msg={errs.phone} />
            </div>
          </div>
        </div>
      </SectionShell>
    );
  },
);

// ─────────────────────────────────────────────────────────────────
// SECTION 2 — ADDRESS
// ─────────────────────────────────────────────────────────────────
const INDIAN_STATES = [
  "Andaman and Nicobar Islands", "Andhra Pradesh", "Arunachal Pradesh",
  "Assam", "Bihar", "Chandigarh", "Chhattisgarh",
  "Dadra and Nagar Haveli and Daman and Diu", "Delhi", "Goa", "Gujarat",
  "Haryana", "Himachal Pradesh", "Jammu and Kashmir", "Jharkhand",
  "Karnataka", "Kerala", "Ladakh", "Lakshadweep", "Madhya Pradesh",
  "Maharashtra", "Manipur", "Meghalaya", "Mizoram", "Nagaland", "Odisha",
  "Puducherry", "Punjab", "Rajasthan", "Sikkim", "Tamil Nadu", "Telangana",
  "Tripura", "Uttar Pradesh", "Uttarakhand", "West Bengal",
];

// Map a state name from the pincode lookup onto our list
// ("Jammu & Kashmir" → "Jammu and Kashmir", "NEW DELHI" → "Delhi", …)
function matchState(raw: string): string {
  const norm = (s: string) =>
    s.toLowerCase().replace(/&/g, "and").replace(/[^a-z]/g, "");
  const n = norm(raw);
  if (!n) return "";
  return (
    INDIAN_STATES.find((s) => norm(s) === n) ||
    INDIAN_STATES.find((s) => n.includes(norm(s)) || norm(s).includes(n)) ||
    raw
  );
}

type PincodeLookup =
  | { status: "idle" }
  | { status: "loading" }
  | { status: "ok"; city: string; state: string; etd?: string; codAvailable: boolean }
  | { status: "unserviceable"; message: string }
  | { status: "error" };

function usePincodeLookup(pincode: string) {
  const [lookup, setLookup] = useState<PincodeLookup>({ status: "idle" });

  useEffect(() => {
    if (!/^\d{6}$/.test(pincode)) {
      setLookup({ status: "idle" });
      return;
    }
    const ctrl = new AbortController();
    setLookup({ status: "loading" });
    fetch(`/api/shiprocket/check-pincode?pincode=${pincode}&weight=0.2`, {
      signal: ctrl.signal,
    })
      .then((r) => r.json())
      .then((d) => {
        if (d?.serviceable) {
          setLookup({
            status: "ok",
            city: d.city || "",
            state: d.state || "",
            etd: d.etd,
            codAvailable: !!d.codAvailable,
          });
        } else {
          setLookup({
            status: "unserviceable",
            message:
              d?.message || "Delivery is currently unavailable for this pincode.",
          });
        }
      })
      .catch((err) => {
        if (err?.name !== "AbortError") setLookup({ status: "error" });
      });
    return () => ctrl.abort();
  }, [pincode]);

  return lookup;
}

function AddressForm({
  contact,
  addr,
  setAddr,
  prefix,
  errs,
  setErrs,
  onLookup,
}: {
  contact?: { name: string; phone: string };
  addr: Address;
  setAddr: (a: Partial<Address>) => void;
  prefix?: string;
  errs: Record<string, string>;
  setErrs: React.Dispatch<React.SetStateAction<Record<string, string>>>;
  onLookup?: (l: PincodeLookup) => void;
}) {
  const k = (field: string) => (prefix ? `${prefix}_${field}` : field);
  const id = (field: string) => `addr-${prefix ?? "ship"}-${field}`;
  const isBilling = !!prefix;

  const set =
    (field: keyof Address) =>
    (ev: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => {
      setAddr({ [field]: ev.target.value });
      clearErr(setErrs, k(field as string));
    };

  // Shipping address takes name + phone from the contact section
  useEffect(() => {
    if (!contact) return;
    setAddr({ fullName: contact.name ?? "", phone: contact.phone ?? "" });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [contact?.name, contact?.phone]);

  // Pincode → city/state auto-fill. Only overwrite values we filled
  // ourselves, never something the customer typed.
  const lookup = usePincodeLookup(addr.pincode);
  const autoFilled = useRef({ city: "", state: "" });
  useEffect(() => {
    onLookup?.(lookup);
    if (lookup.status !== "ok") return;
    const patch: Partial<Address> = {};
    if (lookup.city && (!addr.city || addr.city === autoFilled.current.city)) {
      patch.city = lookup.city;
      autoFilled.current.city = lookup.city;
    }
    const st = matchState(lookup.state);
    if (st && (!addr.state || addr.state === autoFilled.current.state)) {
      patch.state = st;
      autoFilled.current.state = st;
    }
    if (Object.keys(patch).length) {
      setAddr(patch);
      clearErr(setErrs, k("city"));
      clearErr(setErrs, k("state"));
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [lookup]);

  const stateOptions =
    addr.state && !INDIAN_STATES.includes(addr.state)
      ? [addr.state, ...INDIAN_STATES]
      : INDIAN_STATES;

  const textField = (
    field: keyof Address,
    label: string,
    opts: {
      required?: boolean;
      placeholder?: string;
      autoComplete?: string;
      inputMode?: React.HTMLAttributes<HTMLInputElement>["inputMode"];
      maxLength?: number;
      tip?: string;
      onChangeOverride?: (v: string) => void;
    } = {},
  ) => {
    const err = errs[k(field)];
    return (
      <div>
        <FieldLabel
          text={label}
          required={opts.required}
          htmlFor={id(field)}
          tip={opts.tip}
        />
        <input
          id={id(field)}
          name={id(field)}
          autoComplete={opts.autoComplete}
          inputMode={opts.inputMode}
          maxLength={opts.maxLength}
          value={addr[field]}
          onChange={
            opts.onChangeOverride
              ? (e) => {
                  opts.onChangeOverride!(e.target.value);
                  clearErr(setErrs, k(field));
                }
              : set(field)
          }
          placeholder={opts.placeholder}
          aria-invalid={!!err}
          aria-describedby={err ? `${id(field)}-err` : undefined}
          style={inputCls(!!err)}
          {...focusRing(!!err)}
        />
        <ErrMsg id={`${id(field)}-err`} msg={err} />
      </div>
    );
  };

  const ac = (token: string) =>
    `${isBilling ? "billing" : "shipping"} ${token}`;

  return (
    <div className="flex flex-col gap-4">
      {isBilling && (
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          {textField("fullName", "Full Name", {
            required: true,
            placeholder: "Arjun Mehta",
            autoComplete: ac("name"),
          })}
          {textField("phone", "Phone", {
            required: true,
            placeholder: "98765 43210",
            autoComplete: ac("tel-national"),
            inputMode: "numeric",
            onChangeOverride: (v) =>
              setAddr({ phone: v.replace(/\D/g, "").slice(-10) }),
          })}
        </div>
      )}

      {/* Pincode first: it fills city + state for the customer */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
        <div className="col-span-2 sm:col-span-1">
          {textField("pincode", "Pincode", {
            required: true,
            placeholder: "110001",
            autoComplete: ac("postal-code"),
            inputMode: "numeric",
            maxLength: 6,
            onChangeOverride: (v) =>
              setAddr({ pincode: v.replace(/\D/g, "").slice(0, 6) }),
          })}
        </div>
        <div className="col-span-1 sm:col-span-2">
          {textField("city", "City", {
            required: true,
            placeholder: "New Delhi",
            autoComplete: ac("address-level2"),
          })}
        </div>
        <div className="col-span-1">
          <FieldLabel text="State" required htmlFor={id("state")} />
          <div className="relative">
            <select
              id={id("state")}
              name={id("state")}
              autoComplete={ac("address-level1")}
              value={addr.state}
              onChange={set("state")}
              aria-invalid={!!errs[k("state")]}
              style={{
                ...inputCls(!!errs[k("state")]),
                cursor: "pointer",
                appearance: "none",
                paddingRight: "2rem",
                color: addr.state ? "var(--rj-charcoal)" : "var(--rj-ash)",
              }}
              {...focusRing(!!errs[k("state")])}
            >
              <option value="">Select</option>
              {stateOptions.map((s) => (
                <option key={s} value={s}>
                  {s}
                </option>
              ))}
            </select>
            <ChevronDown
              size={14}
              aria-hidden="true"
              className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2"
              style={{ color: "var(--rj-ash)" }}
            />
          </div>
          <ErrMsg msg={errs[k("state")]} />
        </div>
      </div>

      {/* Delivery estimate / serviceability (shipping address only) */}
      {!isBilling && lookup.status !== "idle" && (
        <div
          aria-live="polite"
          className="-mt-1 flex items-center gap-2 text-xs"
          style={{ fontFamily: "var(--font-body,'DM Sans'),sans-serif" }}
        >
          {lookup.status === "loading" && (
            <span className="flex items-center gap-1.5" style={{ color: "var(--rj-ash)" }}>
              <Loader2 size={13} className="animate-spin" aria-hidden="true" />
              Checking delivery…
            </span>
          )}
          {lookup.status === "ok" && (
            <span className="flex items-center gap-1.5" style={{ color: "var(--rj-emerald)" }}>
              <Truck size={13} aria-hidden="true" />
              {lookup.etd ? `Delivery by ${lookup.etd}` : "Delivery available"}
              {lookup.codAvailable ? " · COD available" : " · Prepaid only"}
            </span>
          )}
          {lookup.status === "unserviceable" && (
            <span className="flex items-center gap-1.5" style={{ color: "#b45309" }}>
              <AlertTriangle size={13} aria-hidden="true" />
              {lookup.message}
            </span>
          )}
        </div>
      )}

      {textField("addressLine1", "House / Flat / Street", {
        required: true,
        placeholder: "Flat 12B, Rose Apartments, MG Road",
        autoComplete: ac("address-line1"),
      })}
      {textField("addressLine2", "Area / Landmark", {
        placeholder: "Colony, area or nearby landmark (optional)",
        autoComplete: ac("address-line2"),
        tip: "Helps the delivery agent find you",
      })}
    </div>
  );
}

export const AddressSection = forwardRef<SectionHandle, { index: number }>(
  function AddressSection({ index }, ref) {
    const {
      address,
      contact,
      setAddress,
      billingDiff,
      setBillingDiff,
      billingAddress,
      setBillingAddress,
      setCodAvailable,
    } = useCheckoutStore();
    const [errs, setErrs] = useState<Record<string, string>>({});

    const runValidate = () => {
      const e: Record<string, string> = {};
      const check = (a: Address, pre: string, withContact: boolean) => {
        const key = (f: string) => (pre ? `${pre}_${f}` : f);
        if (withContact) {
          if (!a.fullName?.trim()) e[key("fullName")] = "Enter the full name";
          if (!PHONE_RE.test(a.phone || ""))
            e[key("phone")] = "Enter a valid 10-digit mobile number";
        }
        if (!/^\d{6}$/.test(a.pincode || ""))
          e[key("pincode")] = "Enter a 6-digit pincode";
        if (!a.city?.trim()) e[key("city")] = "Enter your city";
        if (!a.state?.trim()) e[key("state")] = "Select your state";
        if (!a.addressLine1?.trim())
          e[key("addressLine1")] = "Enter house / flat number and street";
      };
      // Shipping name/phone come from (and are validated in) Contact
      check(address, "", false);
      if (billingDiff) check(billingAddress, "billing", true);
      setErrs(e);
      return Object.keys(e).length === 0;
    };

    useImperativeHandle(ref, () => ({ validate: runValidate }));

    return (
      <SectionShell index={index} title="Delivery address">
        <AddressForm
          contact={contact}
          addr={address}
          setAddr={setAddress}
          errs={errs}
          setErrs={setErrs}
          onLookup={(l) =>
            setCodAvailable(l.status === "ok" ? l.codAvailable : null)
          }
        />

        <label className="mt-5 flex items-center gap-2.5 cursor-pointer w-fit">
          <input
            type="checkbox"
            checked={!billingDiff}
            onChange={(e) => setBillingDiff(!e.target.checked)}
            style={{
              accentColor: "var(--rj-emerald)",
              width: 16,
              height: 16,
              cursor: "pointer",
            }}
          />
          <span
            className="text-sm"
            style={{
              color: "var(--rj-charcoal)",
              fontFamily: "var(--font-body,'DM Sans'),sans-serif",
            }}
          >
            Billing address same as delivery
          </span>
        </label>

        {billingDiff && (
          <motion.div
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: "auto" }}
            className="mt-5 pt-5 overflow-hidden"
            style={{ borderTop: "1px solid var(--rj-bone)" }}
          >
            <h3
              className="font-cinzel text-xs tracking-widest uppercase font-bold mb-4"
              style={{ color: "var(--rj-charcoal)" }}
            >
              Billing address
            </h3>
            <AddressForm
              addr={billingAddress}
              setAddr={setBillingAddress}
              prefix="billing"
              errs={errs}
              setErrs={setErrs}
            />
          </motion.div>
        )}
      </SectionShell>
    );
  },
);

// ─────────────────────────────────────────────────────────────────
// COD OTP VERIFICATION
// Shown only when Cash on Delivery is selected. The Firebase phone-auth
// calls (RecaptchaVerifier → signInWithPhoneNumber → confirm) are the same
// as before; only where/when the OTP is asked changed.
// ─────────────────────────────────────────────────────────────────
function CodVerification({ error }: { error?: string }) {
  const { contact, verifiedPhone, setVerifiedPhone } = useCheckoutStore();

  const [otp, setOtp] = useState("");
  const [otpSent, setOtpSent] = useState(false);
  const [otpLoading, setOtpLoading] = useState(false);
  const [msg, setMsg] = useState("");
  const [sentTo, setSentTo] = useState("");

  const phone = contact.phone.replace(/\D/g, "");
  const phoneValid = PHONE_RE.test(phone);
  const isVerified = phoneValid && verifiedPhone === phone;

  // Number changed after an OTP was sent → start over for the new number
  useEffect(() => {
    if (otpSent && sentTo && sentTo !== phone) {
      setOtpSent(false);
      setOtp("");
      setMsg("");
    }
  }, [phone, otpSent, sentTo]);

  const setupRecaptcha = () => {
    if (!window.recaptchaVerifier) {
      window.recaptchaVerifier = new RecaptchaVerifier(
        auth,
        "recaptcha-container",
        { size: "invisible" },
      );
    }
  };

  const sendOtp = async () => {
    setMsg("");
    if (!phoneValid) {
      setMsg("Enter a valid 10-digit mobile number in Contact details first.");
      document.getElementById("co-phone")?.focus();
      return;
    }
    try {
      setOtpLoading(true);
      setupRecaptcha();
      const confirmationResult = await signInWithPhoneNumber(
        auth,
        `+91${phone}`,
        window.recaptchaVerifier,
      );
      window.confirmationResult = confirmationResult;
      setOtpSent(true);
      setSentTo(phone);
      setOtp("");
    } catch (error) {
      console.error(error);
      setMsg("Couldn't send the OTP. Check the number and try again.");
    } finally {
      setOtpLoading(false);
    }
  };

  const verifyOtp = async () => {
    setMsg("");
    if (otp.length < 6) {
      setMsg("Enter the 6-digit OTP sent to your phone.");
      return;
    }
    try {
      setOtpLoading(true);
      const result = await window.confirmationResult.confirm(otp);
      if (result.user) setVerifiedPhone(phone);
    } catch (error) {
      console.error(error);
      setMsg("That OTP didn't match. Check the SMS and try again.");
    } finally {
      setOtpLoading(false);
    }
  };

  const shownMsg = msg || error;

  if (isVerified) {
    return (
      <div className="flex items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3">
        <CheckCircle size={18} className="text-emerald-600" aria-hidden="true" />
        <span className="text-sm font-medium text-emerald-700">
          +91 {phone} verified — your COD order is ready to place
        </span>
      </div>
    );
  }

  return (
    <div
      className="rounded-xl p-4"
      style={{
        background: "rgba(0,55,32,0.03)",
        border: `1px solid ${shownMsg ? "#fca5a5" : "rgba(0,55,32,0.12)"}`,
      }}
    >
      <p
        className="text-sm font-medium"
        style={{
          color: "var(--rj-charcoal)",
          fontFamily: "var(--font-body,'DM Sans'),sans-serif",
        }}
      >
        Verify your number to confirm Cash on Delivery
      </p>
      <p
        className="text-xs mt-1 mb-3"
        style={{
          color: "var(--rj-ash)",
          fontFamily: "var(--font-body,'DM Sans'),sans-serif",
        }}
      >
        {otpSent
          ? `We sent a 6-digit code to +91 ${sentTo}.`
          : phoneValid
            ? `We'll send a one-time code to +91 ${phone}.`
            : "Add your mobile number in Contact details to get a code."}
      </p>

      {!otpSent ? (
        <button
          type="button"
          onClick={sendOtp}
          disabled={otpLoading}
          className="h-11 rounded-xl px-5 text-sm font-medium text-white transition-opacity duration-200 hover:opacity-90 disabled:opacity-60 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--rj-emerald)]"
          style={{ background: "var(--rj-emerald)" }}
        >
          {otpLoading ? "Sending…" : "Send OTP"}
        </button>
      ) : (
        <div className="flex flex-col gap-2">
          <div className="flex items-stretch gap-2">
            <label htmlFor="cod-otp" className="sr-only">
              One-time code
            </label>
            <input
              id="cod-otp"
              name="one-time-code"
              autoComplete="one-time-code"
              inputMode="numeric"
              value={otp}
              onChange={(e) => {
                setOtp(e.target.value.replace(/\D/g, "").slice(0, 6));
                setMsg("");
              }}
              onKeyDown={(e) => e.key === "Enter" && verifyOtp()}
              placeholder="6-digit code"
              className="h-11 flex-1 min-w-0 rounded-xl border border-[var(--rj-bone)] bg-white px-4 text-base tracking-[0.3em] outline-none transition-all duration-200 focus:border-[var(--rj-emerald)] focus:shadow-[0_0_0_3px_rgba(0,55,32,0.12)]"
            />
            <button
              type="button"
              onClick={verifyOtp}
              disabled={otpLoading}
              className="h-11 min-w-[96px] rounded-xl px-4 text-sm font-medium text-white transition-opacity duration-200 hover:opacity-90 disabled:opacity-60 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--rj-emerald)]"
              style={{ background: "var(--rj-charcoal)" }}
            >
              {otpLoading ? "Checking…" : "Verify"}
            </button>
          </div>
          <button
            type="button"
            onClick={sendOtp}
            disabled={otpLoading}
            className="self-start text-xs underline underline-offset-2 cursor-pointer disabled:opacity-60"
            style={{ color: "var(--rj-emerald)" }}
          >
            Resend code
          </button>
        </div>
      )}

      <ErrMsg msg={shownMsg} />
    </div>
  );
}

// ─────────────────────────────────────────────────────────────────
// SECTION 3 — PAYMENT (+ optional note / gift message)
// ─────────────────────────────────────────────────────────────────
const PAYMENT_OPTIONS: {
  value: PaymentMethod;
  label: string;
  sub: string;
  badge?: string;
}[] = [
  {
    value: "razorpay",
    label: "Pay Online",
    sub: "UPI, cards, net banking, wallets, EMI — via Razorpay",
    badge: "Recommended",
  },
  {
    value: "cod",
    label: "Cash on Delivery",
    sub: "Pay when your order arrives · mobile OTP required",
  },
];

export const PaymentSection = forwardRef<SectionHandle, { index: number }>(
  function PaymentSection({ index }, ref) {
    const {
      paymentMethod,
      setPayment,
      contact,
      verifiedPhone,
      codAvailable,
      customerNote,
      setNote,
      giftMessage,
      isGift,
      setGift,
    } = useCheckoutStore();
    const prepaid = usePrepaidDiscount();
    const [codErr, setCodErr] = useState("");
    const [showExtras, setShowExtras] = useState(
      !!customerNote || isGift,
    );

    const codBlocked = codAvailable === false;

    useImperativeHandle(ref, () => ({
      validate: () => {
        if (!paymentMethod) return false;
        if (paymentMethod !== "cod") return true;
        if (codBlocked) {
          setCodErr("COD isn't available for this pincode. Please pay online.");
          return false;
        }
        const phone = contact.phone.replace(/\D/g, "");
        if (!PHONE_RE.test(phone) || verifiedPhone !== phone) {
          setCodErr("Verify your mobile number to place a COD order.");
          return false;
        }
        setCodErr("");
        return true;
      },
    }));

    return (
      <SectionShell index={index} title="Payment">
        <div role="radiogroup" aria-label="Payment method" className="flex flex-col gap-3">
          {PAYMENT_OPTIONS.map((opt) => {
            const active = paymentMethod === opt.value;
            const disabled = opt.value === "cod" && codBlocked;
            return (
              <div key={opt.value} className="flex flex-col gap-3">
                <button
                  type="button"
                  role="radio"
                  aria-checked={active}
                  disabled={disabled}
                  onClick={() => {
                    setPayment(opt.value);
                    setCodErr("");
                  }}
                  className="w-full text-left rounded-xl cursor-pointer disabled:cursor-not-allowed focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--rj-emerald)]"
                >
                  <div
                    className="flex items-center gap-4 p-4 rounded-xl transition-colors duration-200"
                    style={{
                      border: `2px solid ${active ? "var(--rj-emerald)" : "var(--rj-bone)"}`,
                      background: active ? "rgba(0,55,32,0.04)" : "#fff",
                      opacity: disabled ? 0.55 : 1,
                    }}
                  >
                    <div
                      className="w-5 h-5 rounded-full flex items-center justify-center flex-shrink-0"
                      style={{
                        border: `2px solid ${active ? "var(--rj-emerald)" : "var(--rj-bone)"}`,
                      }}
                    >
                      {active && (
                        <div
                          className="w-2.5 h-2.5 rounded-full"
                          style={{ background: "var(--rj-emerald)" }}
                        />
                      )}
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2 flex-wrap">
                        <p
                          className="font-cinzel text-xs font-bold"
                          style={{
                            color: active
                              ? "var(--rj-emerald)"
                              : "var(--rj-charcoal)",
                          }}
                        >
                          {opt.label}
                        </p>
                        {opt.value === "razorpay" && prepaid > 0 ? (
                          <span
                            className="text-[11px] font-bold px-2 py-0.5 rounded-full"
                            style={{
                              background: "var(--gradient-gold)",
                              color: "var(--rj-emerald)",
                              fontFamily: "var(--font-body,'DM Sans'),sans-serif",
                            }}
                          >
                            ₹{prepaid} OFF
                          </span>
                        ) : opt.badge ? (
                          <span
                            className="font-cinzel text-[8px] font-bold tracking-widest px-2 py-0.5 rounded-full"
                            style={{
                              background: "rgba(0,55,32,0.08)",
                              color: "var(--rj-emerald)",
                            }}
                          >
                            {opt.badge}
                          </span>
                        ) : null}
                      </div>
                      <p
                        className="text-xs mt-0.5"
                        style={{
                          color: "var(--rj-ash)",
                          fontFamily: "var(--font-body,'DM Sans'),sans-serif",
                        }}
                      >
                        {disabled
                          ? "Not available for this pincode"
                          : opt.value === "razorpay" && prepaid > 0
                            ? `Extra ₹${prepaid} off instantly · ${opt.sub}`
                            : opt.value === "cod" && prepaid > 0
                              ? `Pay when it arrives · no prepaid discount · mobile OTP required`
                              : opt.sub}
                      </p>
                    </div>
                  </div>
                </button>

                {/* COD → OTP verification appears right under the option */}
                <AnimatePresence initial={false}>
                  {opt.value === "cod" && active && !disabled && (
                    <motion.div
                      initial={{ opacity: 0, height: 0 }}
                      animate={{ opacity: 1, height: "auto" }}
                      exit={{ opacity: 0, height: 0 }}
                      transition={{ duration: 0.2 }}
                      className="overflow-hidden"
                    >
                      <CodVerification error={codErr} />
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>
            );
          })}
        </div>

        <PrepaidInlineNote
          amount={prepaid}
          payingOnline={paymentMethod === "razorpay"}
          onSwitchToOnline={() => {
            setPayment("razorpay");
            setCodErr("");
          }}
        />

        {/* Required by Firebase phone auth; kept mounted so the verifier's
            element never disappears between OTP sends */}
        <div id="recaptcha-container" />

        <div
          className="flex items-start gap-2.5 p-3.5 rounded-xl mt-4"
          style={{
            background: "rgba(0,55,32,0.04)",
            border: "1px solid rgba(0,55,32,0.1)",
          }}
        >
          <Shield
            size={14}
            aria-hidden="true"
            style={{ color: "var(--rj-emerald)", flexShrink: 0, marginTop: 2 }}
          />
          <p
            className="text-xs leading-relaxed"
            style={{
              color: "var(--rj-ash)",
              fontFamily: "var(--font-body,'DM Sans'),sans-serif",
            }}
          >
            Payments are processed by PCI-DSS compliant gateways. Your card
            details are never stored by Rehnoor Jewels.
          </p>
        </div>

        {/* Optional extras, collapsed so they don't slow anyone down */}
        <div className="mt-5">
          <button
            type="button"
            aria-expanded={showExtras}
            onClick={() => setShowExtras((v) => !v)}
            className="flex items-center gap-1.5 text-sm cursor-pointer underline-offset-2 hover:underline"
            style={{
              color: "var(--rj-emerald)",
              fontFamily: "var(--font-body,'DM Sans'),sans-serif",
            }}
          >
            <ChevronDown
              size={14}
              aria-hidden="true"
              style={{
                transform: showExtras ? "rotate(180deg)" : "none",
                transition: "transform 0.2s",
              }}
            />
            Add an order note or gift message
          </button>

          {showExtras && (
            <div className="mt-3 flex flex-col gap-3">
              <div>
                <FieldLabel
                  text="Order note"
                  htmlFor="co-note"
                  tip="Special instructions for packing or delivery"
                />
                <textarea
                  id="co-note"
                  name="order-note"
                  autoComplete="off"
                  rows={2}
                  value={customerNote}
                  onChange={(e) => setNote(e.target.value)}
                  placeholder="Any special instructions…"
                  style={{ ...inputCls(), resize: "vertical" }}
                  {...focusRing()}
                />
              </div>
              <label className="flex items-center gap-2.5 cursor-pointer w-fit">
                <input
                  type="checkbox"
                  checked={isGift}
                  onChange={(e) => setGift(giftMessage, e.target.checked)}
                  style={{
                    accentColor: "var(--rj-emerald)",
                    width: 16,
                    height: 16,
                    cursor: "pointer",
                  }}
                />
                <span
                  className="text-sm"
                  style={{
                    color: "var(--rj-charcoal)",
                    fontFamily: "var(--font-body,'DM Sans'),sans-serif",
                  }}
                >
                  This is a gift — add a message
                </span>
              </label>
              {isGift && (
                <textarea
                  aria-label="Gift message"
                  name="gift-message"
                  autoComplete="off"
                  rows={2}
                  value={giftMessage}
                  onChange={(e) => setGift(e.target.value, true)}
                  placeholder="Your personal gift message…"
                  style={{ ...inputCls(), resize: "vertical" }}
                  {...focusRing()}
                />
              )}
            </div>
          )}
        </div>
      </SectionShell>
    );
  },
);
