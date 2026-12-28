import { CAR_GUIDES, type CarGuide } from "./car-guides";
import {
  calculateAcquisitionTax,
  calculateInstallment,
  formatKoreanMoney,
} from "./finance";
import type { FaqItemInput } from "./seo-jsonld";

export interface ModelGuideLinkItem {
  slug: string;
  category: string;
  badge: string;
  shortTitle: string;
  description: string;
  href: string;
}

export interface ModelFaqGuideInput {
  kind: "new" | "used";
  displayName: string;
  modelName: string;
  minPrice: number;
  maxPrice: number;
  fuelTypes?: string[];
  latestUsedYear?: number;
  latestUsedAvgPrice?: number;
  latestDepreciationRate?: number;
  pageUrl: string;
}

type FuelCategory = "EV" | "HYDROGEN" | "HYBRID" | "ICE";

function normalizeFuelTypes(fuelTypes?: string[]): string[] {
  if (!fuelTypes || fuelTypes.length === 0) return [];
  return fuelTypes.map((f) => f.trim().toUpperCase()).filter(Boolean);
}

function classifyFuelCategory(fuelTypes?: string[]): FuelCategory {
  const normalized = normalizeFuelTypes(fuelTypes);
  if (normalized.some((f) => f === "ELECTRIC" || f === "EV")) return "EV";
  if (normalized.some((f) => f === "HYDROGEN")) return "HYDROGEN";
  if (normalized.some((f) => f === "HYBRID" || f === "PHEV")) return "HYBRID";
  return "ICE";
}

/**
 * Selects up to 3 contextual buying guides for a model detail page.
 */
export function selectModelGuides(
  kind: "new" | "used",
  fuelTypes?: string[],
): ModelGuideLinkItem[] {
  const fuelCategory = classifyFuelCategory(fuelTypes);
  const isEv = fuelCategory === "EV";
  const slugs =
    kind === "new"
      ? isEv
        ? ["ev-subsidy", "car-tax-table", "installment-vs-lease"]
        : ["car-tax-table", "installment-vs-lease", "used-car-checklist"]
      : ["used-car-checklist", isEv ? "ev-subsidy" : "car-tax-table", "installment-vs-lease"];

  const guideBySlug = new Map<string, CarGuide>(
    CAR_GUIDES.map((g) => [g.slug, g]),
  );

  return slugs
    .map((slug) => guideBySlug.get(slug))
    .filter((g): g is CarGuide => Boolean(g))
    .map((g) => ({
      slug: g.slug,
      category: g.category,
      badge: g.badge,
      shortTitle: g.shortTitle,
      description: g.description,
      href: `/guide/${g.slug}`,
    }));
}

/**
 * Builds 3 factual, model-specific Q&A items for visible FAQ & FAQPage JSON-LD.
 */
export function buildModelFaqs(input: ModelFaqGuideInput): FaqItemInput[] {
  const {
    kind,
    displayName,
    minPrice,
    maxPrice,
    fuelTypes,
    latestUsedYear,
    latestUsedAvgPrice,
    latestDepreciationRate,
  } = input;
  const fuelCategory = classifyFuelCategory(fuelTypes);

  if (kind === "new") {
    const priceRangeText =
      minPrice > 0 && maxPrice >= minPrice
        ? `${displayName}의 신차 출고가는 트림 기준 ${formatKoreanMoney(minPrice)}부터 ${formatKoreanMoney(maxPrice)}까지 형성되어 있습니다. 세부 옵션 선택에 따라 실구매 총액이 달라집니다.`
        : `${displayName}의 세부 트림별 공식 출고가와 옵션 가격은 상단 트림표 및 통합 계산기에서 확인할 수 있습니다.`;

    const taxExemptionNote =
      fuelCategory === "EV"
        ? "전기차 세금 감면 기준 별도 적용"
        : fuelCategory === "HYDROGEN"
          ? "수소전기차 세금 감면 기준 별도 적용"
          : fuelCategory === "HYBRID"
            ? "하이브리드·친환경차 세금 감면 기준 별도 확인"
            : "경차·다자녀 등 법정 세금 감면 별도";

    const taxAndLoanText =
      minPrice > 0
        ? (() => {
            const estTax = calculateAcquisitionTax(minPrice);
            const estInstallment = calculateInstallment({
              vehiclePrice: minPrice,
              downPayment: Math.round(minPrice * 0.2),
              termMonths: 48,
              annualRatePct: 5.5,
            });
            return `시작가(${formatKoreanMoney(minPrice)}) 기준 비영업용 승용차 7% 기본 취등록세는 약 ${formatKoreanMoney(estTax)}이며, 선수금 20%·48개월·연 5.5% 조건 시 예상 월 할부 납입금은 약 ${formatKoreanMoney(estInstallment.monthlyPayment)}입니다(${taxExemptionNote}).`;
          })()
        : `비영업용 승용차 기준 차량 가격의 7%가 기본 취득세로 부과되며, 선수금과 할부 기간에 따른 월 납입금은 할부 계산기에서 바로 시뮬레이션할 수 있습니다.`;

    const hasUsedEstimate = Boolean(
      latestUsedAvgPrice && latestUsedAvgPrice > 0 && latestDepreciationRate !== undefined,
    );
    const usedEstimateSummary = hasUsedEstimate
      ? `${latestUsedYear ? `${latestUsedYear}년식 ` : ""}등록 매물·시세 통계 기반 추정 평균 시세는 약 ${formatKoreanMoney(latestUsedAvgPrice!)}(신차 대비 약 -${latestDepreciationRate}% 감가)입니다.`
      : null;

    let thirdFaq: FaqItemInput;
    if (fuelCategory === "EV") {
      thirdFaq = {
        question: `${displayName} 전기차 보조금 및 세금 감면 혜택은 어떻게 되나요?`,
        answer:
          "승용 전기차는 기본 트림 가격 5,300만 원 미만 구간 100%, 5,300만~8,500만 원 미만 구간 50% 국고보조금 기준이 적용되며 지자체 추가 지원금은 지역별 공고 잔여 물량에 따라 다릅니다. 취득세는 최대 140만 원 감면, 연간 자동차세는 배기량 무관 13만 원 고정입니다.",
      };
    } else if (fuelCategory === "HYDROGEN") {
      thirdFaq = {
        question: `${displayName} 수소차 보조금과 세금 감면 혜택은 어떻게 되나요?`,
        answer:
          "수소차(수소전기차)는 승용 전기차와 별도의 국고·지자체 보조금 기준이 적용되며 지자체별 공고 물량과 차종별 지원액에 따라 실구매가가 달라집니다. 친환경차 취득세 감면과 연간 자동차세(배기량 무관 13만 원 고정) 등 세제 혜택은 거주 지역 공고와 세법 기준을 함께 확인하세요.",
      };
    } else if (fuelCategory === "HYBRID") {
      thirdFaq = {
        question: `${displayName} 하이브리드 신차와 중고차 중 어떤 선택이 유리할까요?`,
        answer: usedEstimateSummary
          ? `하이브리드 모델은 전기차 보조금 대상은 아니지만 연비 효율과 감가 방어가 강점입니다. ${usedEstimateSummary} 신차 보증·세제 혜택과 중고차 추정 시세를 비교해 총소유비용(TCO)이 유리한 쪽을 선택하세요.`
          : `하이브리드 모델은 전기차 보조금 대상은 아니지만 연비 효율이 높아 장기 보유 시 유리할 수 있습니다. 상단 시세 정보와 차량 비교 도구에서 초기 가격과 연비·유지비를 함께 비교해 보세요.`,
      };
    } else {
      thirdFaq = {
        question: `${displayName} 신차와 중고차 중 어떤 선택이 유리할까요?`,
        answer: usedEstimateSummary
          ? `${usedEstimateSummary} 출고 2~3년차 추정 감가율과 신차 보증·할부 금리를 비교해 총소유비용(TCO)이 유리한 쪽을 선택하세요.`
          : `내연기관 모델은 신차의 제조사 보증·최신 사양과 중고차의 초기 감가 절감 중 우선순위에 따라 선택이 달라집니다. 상단 연식별 중고차 시세와 차량 비교 도구에서 유지비를 함께 확인해 보세요.`,
      };
    }

    return [
      {
        question: `${displayName} 신차 출고가와 가격대는 얼마인가요?`,
        answer: priceRangeText,
      },
      {
        question: `${displayName} 구매 시 예상 취등록세와 월 할부금은 얼마인가요?`,
        answer: taxAndLoanText,
      },
      thirdFaq,
    ];
  }

  // kind === "used"
  const hasUsedStats = Boolean(latestUsedAvgPrice && latestUsedAvgPrice > 0);
  const usedMarketAnswer = hasUsedStats
    ? `${displayName}${latestUsedYear ? ` ${latestUsedYear}년식` : ""} 기준 등록 매물·시세 통계 기반 추정 평균 시세는 약 ${formatKoreanMoney(latestUsedAvgPrice!)}${
        latestDepreciationRate !== undefined
          ? `이며, 신차 출고가 대비 추정 감가율은 약 -${latestDepreciationRate}%입니다.`
          : "입니다."
      } 이는 실거래 확정치가 아니며 주행거리·사고 이력·옵션에 따라 실제 호가와 차이가 있습니다.`
    : `현재 ${displayName}의 집계된 중고차 시세 통계 데이터가 없어 평균 추정 시세와 감가율을 산출할 수 없습니다. 등록 매물이 추가되면 상단 시세 차트에서 확인할 수 있으며, 개별 매물 가격은 하단 활성 매물 목록을 참고하세요.`;

  const usedTaxAnswer = hasUsedStats
    ? `중고차 매매 시에도 비영업용 승용차 기준 과세표준의 7% 취득세가 적용됩니다. 추정 평균 시세(${formatKoreanMoney(latestUsedAvgPrice!)}, 매물·시세 통계 기반) 기준 예상 취득세는 약 ${formatKoreanMoney(calculateAcquisitionTax(latestUsedAvgPrice!))} 수준이며, 경차·전기차·수소차 등 법정 감면 대상은 별도 공제가 적용됩니다.`
    : `현재 집계된 중고차 시세 통계가 없어 예상 취득세를 자동 산출하지 않았습니다. 중고차 이전 등록 시 비영업용 승용차 기준 과세표준(시가표준액·신고가액 중 높은 금액)의 7% 취득세와 공채·인지대 등 부대비용이 발생하므로, 실제 매물 가격을 기준으로 취등록세 계산기에서 확인하세요.`;

  return [
    {
      question: `${displayName} 중고차 추정 시세와 감가율은 어떻게 되나요?`,
      answer: usedMarketAnswer,
    },
    {
      question: `${displayName} 중고차 구매 시 취등록세와 이전비는 어떻게 계산되나요?`,
      answer: usedTaxAnswer,
    },
    {
      question: `${displayName} 중고차 계약 전 반드시 확인할 체크리스트는?`,
      answer:
        "계약 전 보험개발원 카히스토리로 침수·전손·사고 이력을 대조하고, 성능·상태점검기록부의 원동기·변속기·누유 항목과 실제 주행거리·연식 대비 감가율이 적정한지 함께 확인하세요.",
    },
  ];
}

export function buildModelFaqJsonLd(pageUrl: string, faqs: FaqItemInput[]) {
  return {
    "@type": "FAQPage",
    "@id": `${pageUrl}#faq`,
    mainEntity: faqs.map((faq) => ({
      "@type": "Question",
      name: faq.question,
      acceptedAnswer: {
        "@type": "Answer",
        text: faq.answer,
      },
    })),
  };
}

export function buildModelFaqAndGuides(input: ModelFaqGuideInput) {
  const faqs = buildModelFaqs(input);
  const guides = selectModelGuides(input.kind, input.fuelTypes);
  const faqJsonLd = buildModelFaqJsonLd(input.pageUrl, faqs);
  return { faqs, guides, faqJsonLd };
}
