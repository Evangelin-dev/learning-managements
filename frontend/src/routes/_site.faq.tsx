import { createFileRoute } from "@tanstack/react-router";
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "@/components/ui/accordion";
import { PageHero } from "@/components/site/PageHero";
import { faqs } from "@/lib/data";
import { createPageMeta } from "@/lib/seo";

export const Route = createFileRoute("/_site/faq")({
  head: () => ({
    meta: createPageMeta(
      "ETF Investing Course FAQs for Beginners | Vilaiyosai",
      "Get clear answers about ETFs, Nifty 50 ETFs, demat accounts, ETF risks and Vilaiyosai's beginner ETF course in simple English.",
    ),
  }),
  component: Faq,
});

function Faq() {
  return (
    <>
      <PageHero eyebrow="Help centre" title="Frequently asked questions" />
      <div className="container-page max-w-3xl py-12">
        <Accordion type="single" collapsible className="rounded-xl border border-border bg-card px-5">
          {faqs.map((faq) => (
            <AccordionItem key={faq.q} value={faq.q}>
              <AccordionTrigger className="text-left font-semibold">{faq.q}</AccordionTrigger>
              <AccordionContent className="text-muted-foreground">{faq.a}</AccordionContent>
            </AccordionItem>
          ))}
        </Accordion>
      </div>
    </>
  );
}
