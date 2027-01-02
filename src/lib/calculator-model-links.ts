export type CalculatorPageKey = "hub" | "budget" | "tax" | "installment";

export interface CalculatorModelLink {
  label: string;
  href: string;
  badge: string;
  description: string;
}

export const CALCULATOR_MODEL_LINKS: Record<
  CalculatorPageKey,
  readonly CalculatorModelLink[]
> = {
  hub: [
    {
      label: "현대 아반떼 신차 가격표",
      href: "/new-cars/hyundai/avante",
      badge: "준중형 세단",
      description: "취등록세·월 할부금 기준이 되는 대표 사회초년생 모델",
    },
    {
      label: "기아 쏘렌토 신차 가격표",
      href: "/new-cars/kia/sorento",
      badge: "하이브리드 SUV",
      description: "친환경차 취득세 감면과 가족용 SUV 유지비 확인",
    },
    {
      label: "현대 그랜저 신차 가격표",
      href: "/new-cars/hyundai/grandeur",
      badge: "준대형 세단",
      description: "2.5 가솔린·하이브리드 배기량별 자동차세 비교",
    },
    {
      label: "기아 카니발 신차 가격표",
      href: "/new-cars/kia/carnival",
      badge: "다자녀·패밀리카",
      description: "9인승 승합·다자녀 감면 및 월 납입금 시뮬레이션",
    },
    {
      label: "현대 아이오닉 5 신차 가격표",
      href: "/new-cars/hyundai/ioniq5",
      badge: "전기차 감면",
      description: "전기차 취득세 140만원 감면·연간 자동차세 13만원 적용",
    },
    {
      label: "기아 레이 신차 가격표",
      href: "/new-cars/kia/ray",
      badge: "경차 감면",
      description: "경차 취득세 75만원 감면과 최저 유지비 확인",
    },
  ],
  budget: [
    {
      label: "기아 레이 중고 시세",
      href: "/used-cars/kia/ray",
      badge: "1천만원대",
      description: "초기 현금 부담이 적은 경차 실거래 시세·감가율",
    },
    {
      label: "현대 아반떼 중고 시세",
      href: "/used-cars/hyundai/avante",
      badge: "1~2천만원대",
      description: "월 30~40만원대 예산으로 접근 가능한 준중형 세단",
    },
    {
      label: "현대 아반떼 신차 가격표",
      href: "/new-cars/hyundai/avante",
      badge: "2천만원대 신차",
      description: "취등록세 포함 실구매가와 트림별 옵션 가격 확인",
    },
    {
      label: "현대 투싼 신차 가격표",
      href: "/new-cars/hyundai/tucson",
      badge: "3천만원대 SUV",
      description: "준중형 SUV 가솔린·하이브리드 월 납입금 비교",
    },
    {
      label: "현대 그랜저 중고 시세",
      href: "/used-cars/hyundai/grandeur",
      badge: "3천만원대 중고",
      description: "신차 중형 예산으로 고려하는 준대형 세단 중고 시세",
    },
    {
      label: "기아 쏘렌토 신차 가격표",
      href: "/new-cars/kia/sorento",
      badge: "4천만원대 패밀리",
      description: "월 60만원대 이상 예산 대표 중형 SUV 가격표",
    },
  ],
  tax: [
    {
      label: "기아 레이 (경차 감면)",
      href: "/new-cars/kia/ray",
      badge: "경차 4%·75만 감면",
      description: "1,000cc 미만 경차 취등록세 감면·자동차세 기준 가격",
    },
    {
      label: "현대 아반떼 (1.6 가솔린)",
      href: "/new-cars/hyundai/avante",
      badge: "1,600cc 이하",
      description: "cc당 140원 구간 연간 자동차세·취등록세 확인",
    },
    {
      label: "기아 쏘렌토 (1.6 하이브리드)",
      href: "/new-cars/kia/sorento",
      badge: "하이브리드 40만 감면",
      description: "친환경차 취득세 감면과 1.6 터보 자동차세 적용 모델",
    },
    {
      label: "현대 그랜저 (2.5 가솔린)",
      href: "/new-cars/hyundai/grandeur",
      badge: "2,000cc 초과",
      description: "cc당 200원 구간 연간 자동차세·연납 할인 비교",
    },
    {
      label: "기아 카니발 (9인승·다자녀)",
      href: "/new-cars/kia/carnival",
      badge: "다자녀·승합 혜택",
      description: "7~10인승 다자녀 가구 취득세 감면 대상 대표 모델",
    },
    {
      label: "테슬라 모델 Y (전기차)",
      href: "/new-cars/tesla/model-y",
      badge: "전기차 140만 감면",
      description: "비영업용 전기차 정액 자동차세·취득세 감면 확인",
    },
  ],
  installment: [
    {
      label: "현대 아반떼 할부 견적",
      href: "/new-cars/hyundai/avante",
      badge: "2천만원대",
      description: "선수금 20%·48개월 기준 월 납입금 비교 출발점",
    },
    {
      label: "기아 셀토스 할부 견적",
      href: "/new-cars/kia/seltos",
      badge: "2~3천만원대",
      description: "소형 SUV 트림별 가격과 36~60개월 할부 비교",
    },
    {
      label: "기아 EV3 할부 견적",
      href: "/new-cars/kia/ev3",
      badge: "전기차 할부",
      description: "보조금 차감 후 실구매가 기준 월 납입액 시뮬레이션",
    },
    {
      label: "현대 싼타페 할부 견적",
      href: "/new-cars/hyundai/santafe",
      badge: "3~4천만원대",
      description: "중형 패밀리 SUV 원리금균등·잔가유예형 비교",
    },
    {
      label: "기아 쏘렌토 할부 견적",
      href: "/new-cars/kia/sorento",
      badge: "인기 SUV",
      description: "하이브리드 트림별 총이자·중도상환 절감액 확인",
    },
    {
      label: "현대 그랜저 할부 견적",
      href: "/new-cars/hyundai/grandeur",
      badge: "4천만원대 세단",
      description: "준대형 세단 48·60·72개월 기간별 월 부담금 비교",
    },
  ],
};

export function getCalculatorModelLinks(
  pageKey: CalculatorPageKey,
): readonly CalculatorModelLink[] {
  return CALCULATOR_MODEL_LINKS[pageKey];
}
