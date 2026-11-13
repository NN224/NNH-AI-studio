"use client";

import {
  useState,
  type ChangeEvent,
  type FormEvent,
  type ReactElement,
} from "react";
import { useTranslations } from "next-intl";
import { sendContactMessageAction } from "@/app/actions/contact";
import { LocalizedLink as Link } from "@/components/i18n/localized-link";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";

const SUBJECT_KEYS = [
  { value: "general", key: "subject_general" },
  { value: "support", key: "subject_support" },
  { value: "billing", key: "subject_billing" },
  { value: "enterprise", key: "subject_enterprise" },
  { value: "feedback", key: "subject_feedback" },
  { value: "other", key: "subject_other" },
] as const;

type Subject = (typeof SUBJECT_KEYS)[number]["value"];
type Status = "idle" | "sending" | "sent" | "failed";

interface ContactFormProps {
  /** Subject to preselect, from `/contact?inquiry=…` (pricing links send "enterprise"). */
  inquiry?: string;
}

function initialSubject(inquiry: string | undefined): Subject {
  const match = SUBJECT_KEYS.find(({ value }) => value === inquiry);
  return match?.value ?? "general";
}

export function ContactForm({ inquiry }: ContactFormProps): ReactElement {
  const t = useTranslations("contact");
  const [status, setStatus] = useState<Status>("idle");
  const [formData, setFormData] = useState({
    name: "",
    email: "",
    subject: initialSubject(inquiry),
    message: "",
  });

  const handleFieldChange = (
    event: ChangeEvent<HTMLInputElement | HTMLTextAreaElement>,
  ): void => {
    const { name, value } = event.target;
    setFormData((current) => ({ ...current, [name]: value }));
  };

  const handleSubmit = async (
    event: FormEvent<HTMLFormElement>,
  ): Promise<void> => {
    event.preventDefault();
    setStatus("sending");
    try {
      const result = await sendContactMessageAction(formData);
      setStatus(result.success ? "sent" : "failed");
    } catch {
      setStatus("failed");
    }
  };

  if (status === "sent") {
    return (
      <div role="status" className="flex flex-col gap-2">
        <p className="text-lg font-semibold text-foreground">
          {t("form_sent_title")}
        </p>
        <p className="text-sm text-muted-foreground">{t("form_sent_body")}</p>
      </div>
    );
  }

  const sending = status === "sending";

  return (
    <form
      className="flex flex-col gap-5"
      onSubmit={(event): void => void handleSubmit(event)}
    >
      <div>
        <label
          htmlFor="name"
          className="mb-2 block text-sm font-medium text-foreground"
        >
          {t("form_name")}
        </label>
        <Input
          type="text"
          id="name"
          name="name"
          value={formData.name}
          onChange={handleFieldChange}
          required
          maxLength={100}
          placeholder={t("form_name_placeholder")}
        />
      </div>

      <div>
        <label
          htmlFor="email"
          className="mb-2 block text-sm font-medium text-foreground"
        >
          {t("form_email")}
        </label>
        <Input
          type="email"
          id="email"
          name="email"
          value={formData.email}
          onChange={handleFieldChange}
          required
          maxLength={254}
          placeholder={t("form_email_placeholder")}
        />
      </div>

      <div>
        <label
          htmlFor="subject"
          className="mb-2 block text-sm font-medium text-foreground"
        >
          {t("form_subject")}
        </label>
        <Select
          name="subject"
          value={formData.subject}
          onValueChange={(subject): void =>
            setFormData((current) => ({
              ...current,
              subject: subject as Subject,
            }))
          }
        >
          <SelectTrigger id="subject" className="w-full">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            {SUBJECT_KEYS.map(({ value, key }) => (
              <SelectItem key={value} value={value}>
                {t(key)}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      <div>
        <label
          htmlFor="message"
          className="mb-2 block text-sm font-medium text-foreground"
        >
          {t("form_message")}
        </label>
        <Textarea
          id="message"
          name="message"
          rows={5}
          value={formData.message}
          onChange={handleFieldChange}
          required
          maxLength={4000}
          className="resize-none"
          placeholder={t("form_message_placeholder")}
        />
      </div>

      <Button type="submit" size="lg" className="w-full" disabled={sending}>
        {sending ? t("form_sending") : t("form_submit")}
      </Button>

      {status === "failed" && (
        <p role="alert" className="text-sm text-danger">
          {t("form_failed")}{" "}
          <a
            href="mailto:support@nnh.ae"
            className="font-medium underline underline-offset-4"
          >
            support@nnh.ae
          </a>
        </p>
      )}

      <p className="text-xs text-muted-foreground">
        {t("form_privacy_notice")}{" "}
        <Link
          href="/privacy"
          className="font-medium text-foreground underline underline-offset-4 transition-colors hover:text-primary"
        >
          {t("form_privacy_link")}
        </Link>
      </p>
    </form>
  );
}
