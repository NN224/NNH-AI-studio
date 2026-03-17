import { describe, expect, it } from "@jest/globals";
import { convertToGooglePostRequest } from "@/lib/google/posts";

describe("convertToGooglePostRequest", () => {
  it("detects Arabic post content and sets the language code accordingly", () => {
    const request = convertToGooglePostRequest({
      summary:
        "نقدم في دبي مارينا خدمات زراعة الأسنان وتبييض الأسنان مع رعاية دقيقة ومواعيد مرنة. احجز موعدك اليوم.",
      topicType: "STANDARD",
    });

    expect(request.languageCode).toBe("ar");
  });

  it("keeps English as the default language code for English content", () => {
    const request = convertToGooglePostRequest({
      summary:
        "We provide dental implants and teeth whitening in Dubai Marina with precise care and flexible appointments. Book your consultation today.",
      topicType: "STANDARD",
    });

    expect(request.languageCode).toBe("en");
  });
});
