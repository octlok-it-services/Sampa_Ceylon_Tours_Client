import { Accordion } from '../../../components/ui/Accordion.jsx';

export function TourFAQ({ faq }) {
  if (!faq || faq.length === 0) return null;
  return (
    <section className="my-12">
      <h2 className="text-2xl font-display text-forest-700 mb-4">Frequently Asked Questions</h2>
      <Accordion items={faq} />
    </section>
  );
}
