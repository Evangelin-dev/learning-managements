
import { createFileRoute } from "@tanstack/react-router";
import {
  Clock,
  HelpCircle,
  Loader2,
  Mail,
  MapPin,
  MessageCircle,
  MessageSquare,
  Phone,
  Send,
  ShieldCheck,
  Sparkles,
  User,
  Zap,
} from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";

import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "@/components/ui/accordion";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { BRAND, faqs } from "@/lib/data";

export const Route = createFileRoute("/_site/contact")({
  head: () => ({
    meta: [
      { title: "Contact Us — Vilaiyosai" },
      {
        name: "description",
        content:
          "Questions about courses, payments, or access? Get in touch with the Vilaiyosai team — we reply within one working day.",
      },
      { property: "og:title", content: "Contact Us — Vilaiyosai" },
      {
        property: "og:description",
        content: "Get in touch with the Vilaiyosai team.",
      },
      { property: "og:type", content: "website" },
    ],
  }),
  component: Contact,
});

const topicOptions = [
  { id: "course_enquiry", label: "Course Enquiry", icon: Sparkles },
  { id: "payment_issue", label: "Payment Issue", icon: Zap },
  { id: "course_access", label: "Course Access", icon: ShieldCheck },
  { id: "mentorship", label: "1:1 Mentorship", icon: User },
  { id: "refund_request", label: "Refund Request", icon: HelpCircle },
  { id: "other", label: "Other Question", icon: MessageSquare },
];

function Contact() {
  const [sending, setSending] = useState(false);
  const [topic, setTopic] = useState("course_enquiry");
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [message, setMessage] = useState("");

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();

    if (!topic) {
      return toast.error("Please choose a topic.");
    }

    if (!name.trim() || !email.trim() || !message.trim()) {
      return toast.error("Please fill all required fields.");
    }

    const API_URL = import.meta.env.VITE_API_URL;

    if (!API_URL) {
      toast.error("API URL is not configured.");
      console.error("VITE_API_URL is missing in frontend .env");
      return;
    }

    setSending(true);

    try {
      const response = await fetch(
        `${API_URL.replace(/\/$/, "")}/api/contact/`,
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            topic,
            name: name.trim(),
            email: email.trim(),
            phone: phone.trim(),
            message: message.trim(),
          }),
        }
      );

      const data = await response.json().catch(() => ({}));

      if (!response.ok) {
        const errorMessage =
          data.detail ||
          data.message ||
          Object.values(data).flat().join(" ") ||
          "Unable to submit your enquiry. Please try again.";

        throw new Error(
          typeof errorMessage === "string"
            ? errorMessage
            : JSON.stringify(errorMessage)
        );
      }

      setName("");
      setEmail("");
      setPhone("");
      setMessage("");
      setTopic("course_enquiry");

      toast.success(
        "Message received! Our team will reply within one working day."
      );
    } catch (error) {
      console.error("Contact form error:", error);

      toast.error(
        error instanceof Error
          ? error.message
          : "Something went wrong. Please try again."
      );
    } finally {
      setSending(false);
    }
  };

  return (
    <div className="min-h-screen bg-surface/50 pb-20">
      {/* Page Hero with animations */}
      <div className="relative isolate overflow-hidden bg-white border-b border-border/60">
        <div className="absolute -right-20 -top-20 h-72 w-72 rounded-full bg-[#D6F5F6] opacity-70 blur-3xl pointer-events-none" />
        <div className="absolute -bottom-20 -left-20 h-64 w-64 rounded-full bg-[#2EC4CC]/10 blur-3xl pointer-events-none" />

        <div className="container-page py-12 md:py-16 text-center max-w-3xl">
          <div className="inline-flex items-center gap-2 rounded-full border border-[#2EC4CC]/50 bg-[#F5FCFC] px-4 py-1.5 text-xs font-semibold text-[#007C89] shadow-sm animate-[slideInUp_0.5s_ease_both]">
            <span className="relative flex h-2 w-2">
              <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75" />
              <span className="relative inline-flex rounded-full h-2 w-2 bg-emerald-500" />
            </span>
            Support Team Online • Average reply time &lt; 2 hours
          </div>

          <h1 className="mt-4 text-3xl font-extrabold tracking-tight text-foreground sm:text-4xl md:text-5xl animate-[slideInUp_0.6s_ease_both]">
            How can we <span className="text-[#007C89]">help you</span> today?
          </h1>

          <p className="mt-3 text-base text-muted-foreground sm:text-lg animate-[slideInUp_0.7s_ease_both]">
            Have questions regarding courses, payments, or enrollment? Our
            dedicated support team is ready to assist you.
          </p>
        </div>
      </div>

      <div className="container-page mt-10 grid gap-8 lg:grid-cols-[1fr_390px] lg:gap-10">
        {/* Left: Contact Form Card */}
        <div className="h-fit rounded-3xl border border-border/80 bg-white p-6 shadow-soft transition-all duration-300 hover:shadow-xl md:p-8 animate-[slideInLeft_0.6s_ease_both]">
          <div className="mb-6 border-b border-border/60 pb-5">
            <h2 className="text-xl font-bold text-foreground sm:text-2xl">
              Send us a message
            </h2>
            <p className="mt-1 text-sm text-muted-foreground">
              Fill out the form below and our team will get back to you
              promptly.
            </p>
          </div>

          <form onSubmit={handleSubmit} className="space-y-6">
            {/* Topic Selection Chips */}
            <div>
              <Label className="mb-2 block text-xs font-bold uppercase tracking-wider text-[#007C89]">
                Select Topic *
              </Label>

              <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
                {topicOptions.map((opt) => {
                  const Icon = opt.icon;
                  const isSelected = topic === opt.id;

                  return (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => setTopic(opt.id)}
                      className={`flex items-center gap-2 rounded-xl border p-2.5 text-left text-xs font-semibold transition-all duration-200 hover:scale-[1.02] active:scale-95 ${
                        isSelected
                          ? "border-[#007C89] bg-[#E8F8F9] text-[#007C89] shadow-sm ring-1 ring-[#007C89]"
                          : "border-border/80 bg-surface/60 text-foreground/80 hover:border-[#2EC4CC] hover:bg-surface"
                      }`}
                    >
                      <Icon
                        className={`h-4 w-4 shrink-0 ${
                          isSelected
                            ? "text-[#007C89]"
                            : "text-muted-foreground"
                        }`}
                      />
                      <span className="truncate">{opt.label}</span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Inputs Grid */}
            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <Label className="mb-1.5 block text-xs font-bold text-foreground">
                  Your Name *
                </Label>

                <div className="relative">
                  <User className="absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />

                  <Input
                    required
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="Tanu Nagar"
                    className="pl-10 transition-all duration-200 focus-visible:ring-2 focus-visible:ring-[#2EC4CC]/50 focus-visible:border-[#007C89] rounded-xl h-11"
                  />
                </div>
              </div>

              <div>
                <Label className="mb-1.5 block text-xs font-bold text-foreground">
                  Email Address *
                </Label>

                <div className="relative">
                  <Mail className="absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />

                  <Input
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="tanu@example.com"
                    className="pl-10 transition-all duration-200 focus-visible:ring-2 focus-visible:ring-[#2EC4CC]/50 focus-visible:border-[#007C89] rounded-xl h-11"
                  />
                </div>
              </div>
            </div>

            <div>
              <Label className="mb-1.5 block text-xs font-bold text-foreground">
                Phone Number (WhatsApp preferred)
              </Label>

              <div className="relative">
                <Phone className="absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />

                <Input
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder="+91 98765 43210"
                  className="pl-10 transition-all duration-200 focus-visible:ring-2 focus-visible:ring-[#2EC4CC]/50 focus-visible:border-[#007C89] rounded-xl h-11"
                />
              </div>
            </div>

            <div>
              <Label className="mb-1.5 block text-xs font-bold text-foreground">
                Message or Query *
              </Label>

              <div className="relative">
                <Textarea
                  rows={5}
                  required
                  value={message}
                  onChange={(e) => setMessage(e.target.value)}
                  placeholder="Apna sawaal ya concern detail mein likhein… (Order ID, course name, etc.)"
                  className="resize-none rounded-xl p-3.5 transition-all duration-200 focus-visible:ring-2 focus-visible:ring-[#2EC4CC]/50 focus-visible:border-[#007C89]"
                />
              </div>
            </div>

            <Button
              type="submit"
              disabled={sending}
              className="group h-12 w-full gap-2 rounded-xl bg-[#0056B3] px-8 text-base font-semibold text-white shadow-md shadow-blue-900/10 transition-all duration-200 hover:-translate-y-1 hover:scale-[1.02] hover:bg-[#004494] hover:shadow-xl active:scale-95 sm:w-fit"
            >
              {sending ? (
                <>
                  <Loader2 className="h-5 w-5 animate-spin" />
                  Sending Message...
                </>
              ) : (
                <>
                  Send Message
                  <Send className="h-4 w-4 transition-transform duration-300 group-hover:translate-x-1 group-hover:-translate-y-1" />
                </>
              )}
            </Button>
          </form>
        </div>

        {/* Right: Direct Channels & Information */}
        <div className="space-y-4 animate-[slideInRight_0.6s_ease_both]">
          {/* Quick WhatsApp Connect */}
          <a
            href={`https://wa.me/${BRAND.whatsapp.replace(/[\s+]/g, "")}`}
            target="_blank"
            rel="noreferrer"
            className="group flex items-center justify-between rounded-2xl border-2 border-[#25D366]/40 bg-[#25D366]/10 p-5 transition-all duration-300 hover:-translate-y-1.5 hover:scale-[1.02] hover:border-[#25D366] hover:bg-[#25D366]/15 hover:shadow-xl cursor-pointer"
          >
            <div className="flex items-center gap-3.5">
              <span className="grid h-12 w-12 shrink-0 place-items-center rounded-xl bg-[#25D366] text-white shadow-md transition-transform duration-300 group-hover:scale-110 group-hover:rotate-6">
                <MessageCircle className="h-6 w-6" />
              </span>

              <div>
                <span className="block text-sm font-bold text-foreground group-hover:text-emerald-700">
                  Instant WhatsApp Chat
                </span>
                <span className="block text-xs text-muted-foreground">
                  Quick answers from mentor team
                </span>
              </div>
            </div>

            <span className="rounded-full bg-[#25D366] px-3 py-1 text-xs font-bold text-white transition-transform group-hover:scale-105">
              Chat Now
            </span>
          </a>

          {/* Contact Details List */}
          <div className="space-y-3">
            {[
              {
                i: Mail,
                l: "Email Support",
                v: BRAND.email,
                href: `mailto:${BRAND.email}`,
                tag: "1 working day",
              },
              {
                i: Phone,
                l: "Direct Phone Call",
                v: BRAND.phone,
                href: `tel:${BRAND.phone.replace(/\s/g, "")}`,
                tag: "Mon - Sat",
              },
              {
                i: Clock,
                l: "Office & Support Hours",
                v: BRAND.hours,
                tag: "IST Timezone",
              },
              {
                i: MapPin,
                l: "HQ Address",
                v: BRAND.address,
                tag: "Campus",
              },
            ].map(({ i: Icon, l, v, href, tag }, index) => (
              <a
                key={l}
                href={href}
                target={href?.startsWith("http") ? "_blank" : undefined}
                rel={href?.startsWith("http") ? "noreferrer" : undefined}
                style={{ animationDelay: `${index * 80}ms` }}
                className={`group flex items-start gap-3.5 rounded-2xl border border-border/80 bg-white p-4 transition-all duration-300 hover:-translate-y-1.5 hover:scale-[1.02] hover:border-[#2EC4CC] hover:shadow-lg ${
                  href ? "cursor-pointer" : "cursor-default"
                }`}
              >
                <span className="grid h-11 w-11 shrink-0 place-items-center rounded-xl bg-[#E8F8F9] text-[#007C89] shadow-sm transition-all duration-300 group-hover:scale-110 group-hover:bg-[#007C89] group-hover:text-white">
                  <Icon className="h-5 w-5 transition-transform duration-300 group-hover:scale-110" />
                </span>

                <span className="min-w-0 flex-1">
                  <span className="flex items-center justify-between">
                    <span className="text-xs font-bold uppercase tracking-wider text-muted-foreground transition-colors group-hover:text-[#007C89]">
                      {l}
                    </span>

                    {tag && (
                      <span className="rounded-md bg-surface px-1.5 py-0.5 text-[10px] font-semibold text-muted-foreground">
                        {tag}
                      </span>
                    )}
                  </span>

                  <span className="mt-0.5 block break-words text-sm font-semibold text-foreground">
                    {v}
                  </span>
                </span>
              </a>
            ))}
          </div>

          {/* Payment Help Card */}
          <div className="rounded-2xl border border-[#2EC4CC]/40 bg-[#F5FCFC] p-5 transition-all duration-300 hover:-translate-y-1 hover:shadow-md">
            <div className="flex items-center gap-2 text-sm font-bold text-[#007C89]">
              <ShieldCheck className="h-4 w-4" />
              <span>Payment or Access Issue?</span>
            </div>

            <p className="mt-1.5 text-xs leading-relaxed text-muted-foreground">
              If you have completed your payment and notice any delay in course
              access, please include your <strong>Order ID</strong> (e.g.
              ORD-10482) in your message for immediate verification.
            </p>
          </div>
        </div>
      </div>

      {/* Quick Answers Accordion */}
      <section className="container-page mt-16 max-w-4xl">
        <div className="text-center">
          <span className="text-xs font-bold uppercase tracking-widest text-[#007C89]">
            Frequently Asked
          </span>

          <h2 className="mt-2 text-2xl font-bold tracking-tight text-foreground sm:text-3xl">
            Quick Answers to Common Questions
          </h2>

          <p className="mt-1 text-sm text-muted-foreground">
            Find immediate answers to common questions right here.
          </p>
        </div>

        <Accordion
          type="single"
          collapsible
          className="mt-8 overflow-hidden rounded-2xl border border-border/80 bg-white shadow-soft"
        >
          {faqs.slice(0, 5).map((f, i) => (
            <AccordionItem
              key={i}
              value={`q${i}`}
              className="border-b border-border/60 transition-colors last:border-0 hover:bg-[#F5FCFC]/50"
            >
              <AccordionTrigger className="px-6 py-4 text-left text-sm font-semibold text-foreground transition-colors duration-200 hover:no-underline hover:text-[#007C89]">
                {f.q}
              </AccordionTrigger>

              <AccordionContent className="px-6 pb-4 text-sm leading-relaxed text-muted-foreground">
                {f.a}
              </AccordionContent>
            </AccordionItem>
          ))}
        </Accordion>
      </section>
    </div>
  );
}
