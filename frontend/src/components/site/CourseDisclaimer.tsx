import { Link } from "@tanstack/react-router";

type CourseDisclaimerProps = {
  checked: boolean;
  onCheckedChange: (checked: boolean) => void;
  id: string;
};

export function CourseDisclaimer({
  checked,
  onCheckedChange,
  id,
}: CourseDisclaimerProps) {
  return (
    <div className="rounded-lg border border-slate-200 bg-slate-50 p-3">
      <label
        htmlFor={id}
        className="flex cursor-pointer items-start gap-2.5"
      >
        <input
          id={id}
          type="checkbox"
          checked={checked}
          onChange={(event) => onCheckedChange(event.target.checked)}
          className="mt-0.5 h-4 w-4 shrink-0 cursor-pointer accent-indigo-600"
        />

        <span className="text-xs leading-5 text-slate-700">
          <span className="block font-semibold">Investment Course Disclaimer</span>
          <span className="mt-1 block">
            1. This course is intended solely for educational and informational
            purposes. It does not constitute investment advice, financial advice,
            stock recommendations, or buy/sell recommendations.
          </span>
          <span className="mt-1 block">
            2. The content is provided to help me understand financial markets
            and investment products. I am responsible for conducting my own
            research and making my own investment decisions.
          </span>
          <span className="mt-1 block">
            3. Investments in securities and financial markets are subject to
            market risks. I understand that I may make profits or incur losses,
            and that past performance does not guarantee future results.
          </span>
          <span className="mt-1 block">
            4. Vilaiyosai does not guarantee any profits or returns. To the extent
            permitted by applicable law, Vilaiyosai shall not be responsible for
            investment losses arising from investment decisions I independently
            make based on my understanding of the course.
          </span>
          <span className="mt-1 block">
            5. I understand that purchasing this course does not create an
            advisory, portfolio management, or client relationship with
            Vilaiyosai.
          </span>
          <span className="mt-2 block font-semibold text-slate-900">
            By checking this box, I confirm that I have read, understood, and agreed
            to the above terms.
          </span>
          <Link
            to="/disclaimer"
            target="_blank"
            className="mt-1 inline-block font-semibold text-indigo-600 underline"
          >
            Read full disclaimer
          </Link>
        </span>
      </label>
    </div>
  );
}
