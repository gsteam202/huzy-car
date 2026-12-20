export interface CarGuideSection {
  heading: string;
  paragraphs: string[];
  bullets?: string[];
  table?: {
    headers: string[];
    rows: string[][];
  };
}

export interface CarGuideFaq {
  question: string;
  answer: string;
}

export interface CarGuideCta {
  label: string;
  href: string;
  description: string;
}

export interface CarGuide {
  slug: string;
  category: string;
  badge: string;
  title: string;
  shortTitle: string;
  description: string;
  publishedAt: string;
  updatedAt: string;
  readMinutes: number;
  keywords: string[];
  keyTakeaways: string[];
  sections: CarGuideSection[];
  faqs: CarGuideFaq[];
  ctas: CarGuideCta[];
}

export const CAR_GUIDES: CarGuide[] = [
  {
    slug: "ev-subsidy",
    category: "전기차 · 보조금",
    badge: "2026 최신 개편",
    title: "2026 전기차 보조금 총정리: 국고·지자체 지원금과 실구매가 계산",
    shortTitle: "2026 전기차 보조금 총정리",
    description:
      "2026년 승용 전기차 국고보조금 산정 기준(차량 가격 5,300만 원 미만 100% 구간), 지자체 추가 지원금, 취등록세 감면 한도와 차종별 실구매가 비교 가이드를 확인하세요.",
    publishedAt: "2026-02-01",
    updatedAt: "2026-12-01",
    readMinutes: 5,
    keywords: [
      "2026 전기차 보조금",
      "전기차 국고보조금",
      "지자체 전기차 보조금",
      "전기차 취등록세 감면",
      "전기차 실구매가",
    ],
    keyTakeaways: [
      "차량 기본가격 5,300만 원 미만 구간은 국고보조금 100%, 5,300만~8,500만 원 미만 구간은 50% 지원 대상으로 분류됩니다.",
      "지자체 보조금은 서울·수도권(150만~300만 원대)과 지방 시·군(최대 600만~1,100만 원대)의 편차가 크므로 출고 전 잔여 물량 확인이 필수입니다.",
      "전기차는 취득세 최대 140만 원 감면과 연간 자동차세 13만 원 고정(영업용 외) 혜택이 적용되어 5년 총소유비용(TCO)이 크게 낮아집니다.",
    ],
    sections: [
      {
        heading: "1. 가격 구간별 국고보조금 지원 비율 및 감면 혜택",
        paragraphs: [
          "전기차 구매 시 가장 먼저 확인해야 할 항목은 차량 권장소비자가격(옵션 제외 기본 트림 기준)입니다. 국고보조금 상한 기준을 초과하면 지원금이 절반으로 줄거나 제외되므로 트림 선택 전략이 중요합니다.",
          "여기에 다자녀 가구, 생애 첫 차 청년, 차상위 계층 추가 인센티브와 배터리 재활용 가치(LFP vs NCM 에너지밀도) 계수가 반영되어 최종 국고 지원액이 확정됩니다.",
        ],
        table: {
          headers: ["차량 기본가격 구간", "국고 지원 비율", "전기차 취득세 감면", "주요 체크포인트"],
          rows: [
            ["5,300만 원 미만", "최대 100%", "최대 140만 원 공제", "국산·보급형 EV 주력 구간"],
            ["5,300만 ~ 8,500만 원 미만", "최대 50%", "최대 140만 원 공제", "중형·롱레인지·수입 엔트리"],
            ["8,500만 원 이상", "0% (지원 제외)", "최대 140만 원 공제", "프리미엄 대형 EV 대상"],
          ],
        },
      },
      {
        heading: "2. 지자체 보조금 및 출고 전 체크리스트",
        paragraphs: [
          "국고보조금이 확정되더라도 실제 계약금과 출고 시점에 거주지 지자체 예산이 소진되면 보조금을 받지 못할 수 있습니다. 무공해차 통합누리집의 지자체별 공고 잔여 대수를 반드시 함께 점검하세요.",
        ],
        bullets: [
          "의무 운행기간(통상 2년~8년, 말소·수출 규정) 내 타 지역 매도 시 보조금 환수 규정 확인",
          "할부 계약 시 보조금 차감 후 순수 대출 원금 기준으로 월 납입금 산정",
          "아파트 완속 충전 요금·공영주차장 50% 할인 및 고속도로 통행료 할인 등 유지비 반영",
        ],
      },
    ],
    faqs: [
      {
        question: "전기차 취등록세는 얼마나 감면되나요?",
        answer:
          "승용 전기차는 취득세 7% 산출세액에서 최대 140만 원까지 공제됩니다. 예를 들어 과세표준 4,000만 원 전기차의 취득세는 280만 원이나 140만 원을 감면받아 실제 납부세액은 140만 원이 됩니다.",
      },
      {
        question: "전기차 연간 자동차세는 얼마인가요?",
        answer:
          "전기차는 배기량이 없기 때문에 비영업용 승용차 기준 정액 10만 원(지방교육세 30% 포함 연 13만 원)이 부과되며, 1월 연납 시 추가 공제를 받을 수 있습니다.",
      },
    ],
    ctas: [
      {
        label: "전기차 취등록세·감면 계산하기",
        href: "/calculator/tax?price=45000000",
        description: "4,500만 원 기준 전기차 취득세 감면액과 공채 비용 즉시 산출",
      },
      {
        label: "보조금 반영 할부 월 납입금 계산",
        href: "/calculator/installment?price=38000000",
        description: "보조금 차감 후 실구매가 기준 금리·기간별 월 납입금 확인",
      },
      {
        label: "인기 전기차 신차 가격표 보기",
        href: "/new-cars",
        description: "국내·수입 주요 브랜드별 신차 트림 및 최저가 비교",
      },
    ],
  },
  {
    slug: "car-tax-table",
    category: "세금 · 유지비",
    badge: "절세 필수표",
    title: "2026 자동차세 연납 할인율 · 배기량별 세액 및 취등록세 감면표",
    shortTitle: "자동차세·취등록세 완벽 정리",
    description:
      "승용·경차·하이브리드·전기차 차종별 취등록세율과 배기량(cc) 기준 연간 자동차세, 1월 연납 절세율 및 차령 경감(최대 50%) 계산 기준을 한눈에 정리했습니다.",
    publishedAt: "2026-02-01",
    updatedAt: "2026-12-01",
    readMinutes: 4,
    keywords: [
      "자동차 취등록세 계산",
      "자동차세 연납 할인",
      "배기량별 자동차세 표",
      "경차 취등록세 감면",
      "자동차세 차령 경감",
    ],
    keyTakeaways: [
      "비영업용 일반 승용차 취득세율은 차량 공급가액(신차) 또는 과세표준(중고차)의 7%이며, 영업용·화물·승합은 4~5%가 적용됩니다.",
      "경차(1,000cc 미만)는 취득세 최대 75만 원 감면, 전기차는 최대 140만 원 감면 혜택이 적용됩니다.",
      "자동차세는 3년차부터 매년 5%씩 경감되어 12년차 이상은 최대 50% 할인되며, 1월 연납 신청 시 잔여기간 세액 공제로 추가 절세가 가능합니다.",
    ],
    sections: [
      {
        heading: "1. 배기량별 비영업용 승용차 연간 자동차세 기준표",
        paragraphs: [
          "대한민국 지방세법에 따라 비영업용 승용차의 연간 자동차세는 배기량 구간별 cc당 세액에 지방교육세 30%를 더해 산정됩니다.",
        ],
        table: {
          headers: ["배기량 구간", "cc당 세액", "예시 배기량", "연간 자동차세(교육세 포함)"],
          rows: [
            ["1,000cc 이하 (경차)", "80원", "998cc", "약 103,790원"],
            ["1,001 ~ 1,600cc", "140원", "1,598cc", "약 290,830원"],
            ["1,601cc 초과", "200원", "1,998cc", "약 519,480원"],
            ["2,500cc 중대형", "200원", "2,497cc", "약 649,220원"],
            ["전기차 (비영업용)", "정액", "-", "130,000원 (고정)"],
          ],
        },
      },
      {
        heading: "2. 차종별 취등록세율 및 주요 공제 한도",
        paragraphs: [
          "차량 구매 예산 계획을 세울 때는 차량 가격 외에 취득세·채권(매입 또는 할인)·등록 대행 수수료 등 초기 부대비용(차량가의 약 7~8%)을 반드시 합산해야 합니다.",
        ],
        table: {
          headers: ["구분", "취득세율", "세액 감면 한도", "비고"],
          rows: [
            ["일반 승용 (세단/SUV)", "7%", "다자녀 2~3인 가구 별도 감면", "신차 공급가액 기준"],
            ["경차 (1,000cc 미만)", "4%", "최대 75만 원 전액 면제", "상당수 1,800만 원대 면제"],
            ["전기차 / 수소차", "7%", "전기차 최대 140만 원 공제", "자동차세 13만 원 고정"],
            ["11인승 이상 승합 / 화물", "5%", "자영업·다자녀 특례 확인", "자동차세 정액 구간 별도"],
          ],
        },
      },
    ],
    faqs: [
      {
        question: "자동차세 연납 신청은 언제가 가장 유리한가요?",
        answer:
          "1월 연납 신청 시 2~12월분 세액에 대한 공제율이 적용되어 연간 할인 금액이 가장 큽니다. 1월을 놓쳤더라도 3월, 6월, 9월 분기별 연납 신청이 가능합니다.",
      },
      {
        question: "중고차 취등록세 기준 가격은 실제 구매가인가요?",
        answer:
          "계약서에 기재한 실거래가와 지자체 시가표준액(기준가격 x 잔가율) 중 더 높은 금액을 과세표준으로 적용합니다. 무료 시가표준액 이하로 지나치게 낮게 신고해도 시가표준액 기준으로 과세됩니다.",
      },
    ],
    ctas: [
      {
        label: "내 차 취등록세·자동차세 바로 계산",
        href: "/calculator/tax",
        description: "차량 가격·차종·배기량 입력 시 취득세·공채·연간 자동차세 자동 계산",
      },
      {
        label: "내 예산으로 살 수 있는 차 찾기",
        href: "/calculator/budget",
        description: "취등록세와 유지비를 고려한 현실적인 구매 가능 모델 추천",
      },
    ],
  },
  {
    slug: "used-car-checklist",
    category: "중고차 · 시세 검증",
    badge: "허위매물 예방",
    title: "중고차 구매 필수 체크리스트: 침수차·사고이력 조회와 감가 방어 전략",
    shortTitle: "중고차 구매 체크리스트",
    description:
      "중고차 실매물 검증부터 성능·상태점검기록부 해석, 보험개발원 카히스토리 사고·침수 이력 확인, 출고 후 소모품 점검 항목까지 실패 없는 중고차 구매 절차를 정리했습니다.",
    publishedAt: "2026-02-01",
    updatedAt: "2026-12-01",
    readMinutes: 5,
    keywords: [
      "중고차 구매 체크리스트",
      "침수차 구별법",
      "중고차 성능점검기록부",
      "중고차 시세 확인",
      "허위매물 피하는 법",
    ],
    keyTakeaways: [
      "시세보다 20% 이상 저렴한 매물은 허위매물 또는 중대 결함(전손·침수·대여 이력) 가능성이 높으므로 동일 연식·주행거리 평균 시세와 비교해야 합니다.",
      "성능·상태점검기록부와 보험개발원 카히스토리의 용도변경(렌터카)·전손/침수/도난 이력, 소유자 변경 횟수를 계약 전 교차 검증하세요.",
      "중고차는 신차 대비 초기 감가를 피할 수 있으나, 5만~8만km 구간 타이어·브레이크 패드·미션오일 교체 비용(50만~150만 원)을 예산에 별도 확보하는 것이 안전합니다.",
    ],
    sections: [
      {
        heading: "1. 계약 전 서류·온라인 검증 4단계",
        paragraphs: [
          "현장 방문 전 온라인에서 자동차민원 대국민포털(자동차365)과 보험개발원 카히스토리 조회를 먼저 진행하면 불필요한 발품을 크게 줄일 수 있습니다.",
        ],
        table: {
          headers: ["검증 단계", "확인 서류/서비스", "핵심 판정 기준"],
          rows: [
            ["1단계: 실매물·저당", "자동차등록원부 갑/을부", "압류·저당 말소 여부 및 사원증/상사 등록 확인"],
            ["2단계: 사고·침수", "보험개발원 카히스토리", "전손·침수·도난 이력 '0건' 및 미가입 기간 공백 체크"],
            ["3단계: 골격·누유", "성능·상태점검기록부", "프레임(주요 골격) 교환·판금 여부, 미세누유 체크"],
            ["4단계: 현장 실물", "안전벨트 끝단·시트 레일", "안전벨트 제조년월 일치, 흙탕물/녹 자국 확인"],
          ],
        },
      },
      {
        heading: "2. 감가율 방어에 유리한 중고차 연식·주행거리 공식",
        paragraphs: [
          "일반적으로 국산 승용·SUV 차량은 출고 후 2~4년차(주행거리 3만~6만km) 구간에서 신차 대비 25~38% 감가가 진행되어 가성비와 제조사 잔여 보증(파워트레인 5년/10만km)을 동시에 누릴 수 있습니다.",
        ],
        bullets: [
          "제조사 일반 보증(3년/6만km) 잔존 차량 선택 시 초기 전자장비 결함 리스크 최소화",
          "인기 외장 컬러(화이트·블랙·그레이) 및 통풍시트·어댑티브 크루즈 등 필수 옵션 포함 모델이 재매각 시 유리",
          "계약 시 특약사항에 '침수·주행거리 조작·주요 골격 사고 미고지 시 전액 환불' 문구 명시",
        ],
      },
    ],
    faqs: [
      {
        question: "단순교환(무사고)과 유사고 차량의 차이는 무엇인가요?",
        answer:
          "자동차관리법상 볼트로 체결된 외판(범퍼, 휀더, 도어, 트렁크 등) 교체는 '단순수리(무사고)'로 분류되며, 용접된 주요 골격(사이드멤버, 휠하우스, 필러 등) 판금·교환 이력이 있어야 '사고차'로 분류됩니다.",
      },
      {
        question: "중고차도 할부 금리가 신차보다 높은가요?",
        answer:
          "일반적으로 중고차 할부는 신차 할부보다 금리가 1.5~4%p 높은 편입니다. 신용점수와 제1금융권 오토론 사전 한도 조회를 병행하면 이자 부담을 낮출 수 있습니다.",
      },
    ],
    ctas: [
      {
        label: "실매물 검증 중고차 시세 보기",
        href: "/used-cars",
        description: "브랜드·연식·무사고 여부별 중고차 호가 및 감가 비교",
      },
      {
        label: "중고차 취등록세 계산하기",
        href: "/calculator/tax?price=25000000",
        description: "2,500만 원 중고차 매입 시 취득세·부대비용 계산",
      },
      {
        label: "신차 vs 중고차 1:1 비교",
        href: "/compare",
        description: "동일 예산으로 살 수 있는 신차와 중고차 제원 직접 비교",
      },
    ],
  },
  {
    slug: "installment-vs-lease",
    category: "자동차 금융 · TCO",
    badge: "할부·리스·렌트 비교",
    title: "신차 할부 vs 장기렌트 vs 리스 총비용(TCO) 비교 및 선택 기준",
    shortTitle: "신차 할부 vs 장기렌트 vs 리스",
    description:
      "직장인·개인사업자의 신용등급 영향, 보험료, 초기 취등록세, 중도해지 위약금과 48개월 총지출(TCO) 관점에서 할부·장기렌트·운용리스 유불리를 비교합니다.",
    publishedAt: "2026-02-01",
    updatedAt: "2026-12-01",
    readMinutes: 4,
    keywords: [
      "신차 할부 장기렌트 비교",
      "자동차 리스 vs 할부",
      "자동차 총소유비용 TCO",
      "장기렌트 장단점",
      "신차 월 납입금 계산",
    ],
    keyTakeaways: [
      "일반 직장인이 5년 이상 오래 타고 본인 무사고 보험 경력을 유지하려면 '현금 또는 저금리 신차 할부'가 총비용 면에서 가장 유리한 경우가 많습니다.",
      "장기렌트는 취등록세·자동차세·보험료가 월 렌탈료에 포함되어 초기 비용이 적고 부채(DSR)에 직접 잡히지 않지만 '하·허·호' 번호판과 주행거리 약정 확인이 필요합니다.",
      "법인·개인사업자는 비용처리(연 1,500만 원 한도 감가상각+유지비) 목적에 맞춰 리스 또는 렌트 세무 효과를 비교해야 합니다.",
    ],
    sections: [
      {
        heading: "1. 구매 방식별 초기비용·유지비·자산/부채 비교표",
        paragraphs: [
          "월 납입금 숫자만 보고 결정하면 만기 시 잔존가치 인수 비용이나 보험료 할증 면제 여부, 중도해지 위약금에서 큰 차이가 발생합니다.",
        ],
        table: {
          headers: ["비교 항목", "신차 할부", "장기렌트", "운용리스"],
          rows: [
            ["차량 소유권 / 번호판", "본인 명의 / 일반 번호판", "렌트사 명의 / 하·허·호", "리스사 명의 / 일반 번호판"],
            ["초기 취등록세", "매입 시 별도 납부 (7%)", "월 납입금에 분산 포함", "월 납입금에 포함 (또는 별도)"],
            ["자동차보험", "본인 명의 (경력 유지)", "렌트사 보험 (사고 시 할증X)", "본인 명의 가입 필수"],
            ["신용/DSR 영향", "대출로 잡힘 (DSR 반영)", "렌탈 계약 (대출 미반영)", "금융리스 시 부채 반영"],
          ],
        },
      },
    ],
    faqs: [
      {
        question: "신차 할부 선수금 비율은 몇 %가 적당한가요?",
        answer:
          "초기 취등록세를 제외한 차량 가격의 20~30% 이상을 선수금으로 납입하면 원리금 이자 부담과 월 납입금 압박을 크게 낮출 수 있으며, 우대 금리 구간 적용에 유리합니다.",
      },
    ],
    ctas: [
      {
        label: "원리금균등 할부 월 납입금 시뮬레이터",
        href: "/calculator/installment",
        description: "차량 가격·선수금·금리·기간별 월 납입금과 총 이자 즉시 계산",
      },
      {
        label: "보유 현금 기준 맞춤 차량 추천",
        href: "/calculator/budget",
        description: "선수금과 희망 월 납입금으로 구매 가능한 신차/중고차 찾기",
      },
    ],
  },
];

export interface GuideModelLink {
  label: string;
  href: string;
  description: string;
}

/**
 * Contextual model pages for each guide, so a reader who just learned the
 * rules can immediately check real prices/specs instead of leaving.
 * Slugs are verified against the live sitemap; keep 6 per guide.
 */
export const GUIDE_MODEL_LINKS: Record<string, GuideModelLink[]> = {
  "ev-subsidy": [
    { label: "현대 캐스퍼 일렉트릭", href: "/new-cars/hyundai/casper-electric", description: "보조금 100% 구간 경형 전기차 가격·제원" },
    { label: "기아 EV3", href: "/new-cars/kia/ev3", description: "소형 전기 SUV 실구매가 확인" },
    { label: "현대 아이오닉 5", href: "/new-cars/hyundai/ioniq-5", description: "중형 전기 SUV 가격표·할부 견적" },
    { label: "기아 EV6", href: "/new-cars/kia/ev6", description: "전기 크로스오버 트림별 가격 비교" },
    { label: "테슬라 모델 Y", href: "/new-cars/tesla/model-y", description: "수입 전기차 보조금 구간과 가격" },
    { label: "KGM 토레스 EVX", href: "/new-cars/kgm/kgm-torres-evx", description: "가성비 전기 SUV 실구매가" },
  ],
  "car-tax-table": [
    { label: "현대 아반떼", href: "/new-cars/hyundai/avante", description: "준중형 세단 취등록세·자동차세 기준 가격" },
    { label: "기아 셀토스", href: "/new-cars/kia/seltos", description: "소형 SUV 세금 포함 총구매비용" },
    { label: "현대 투싼", href: "/new-cars/hyundai/tucson", description: "중형 SUV 배기량별 자동차세 확인" },
    { label: "기아 쏘렌토", href: "/new-cars/kia/sorento", description: "인기 패밀리 SUV 세금·할부 견적" },
    { label: "현대 그랜저", href: "/new-cars/hyundai/grandeur", description: "준대형 세단 취등록세 계산 기준" },
    { label: "기아 카니발", href: "/new-cars/kia/carnival", description: "미니밴 승합 분류 세금 확인" },
  ],
  "used-car-checklist": [
    { label: "현대 아반떼 중고 시세", href: "/used-cars/hyundai/avante", description: "실거래 시세와 감가율 분석" },
    { label: "기아 K5 중고 시세", href: "/used-cars/kia/k5", description: "중형 세단 중고 가격대 확인" },
    { label: "현대 투싼 중고 시세", href: "/used-cars/hyundai/tucson", description: "중형 SUV 중고 실거래가" },
    { label: "기아 스포티지 중고 시세", href: "/used-cars/kia/sportage", description: "인기 SUV 중고 시세·감가율" },
    { label: "현대 그랜저 중고 시세", href: "/used-cars/hyundai/grandeur", description: "준대형 세단 중고 가격 확인" },
    { label: "기아 카니발 중고 시세", href: "/used-cars/kia/carnival", description: "패밀리카 중고 실거래 시세" },
  ],
  "installment-vs-lease": [
    { label: "현대 아반떼 할부 견적", href: "/new-cars/hyundai/avante", description: "가격표에서 바로 월 납입금 계산" },
    { label: "기아 셀토스 할부 견적", href: "/new-cars/kia/seltos", description: "소형 SUV 할부·리스 비교 기준 가격" },
    { label: "현대 싼타페 할부 견적", href: "/new-cars/hyundai/santafe", description: "패밀리 SUV 월 납입금 시뮬레이션" },
    { label: "기아 쏘렌토 할부 견적", href: "/new-cars/kia/sorento", description: "인기 SUV 할부 조건 확인" },
    { label: "현대 팰리세이드 할부 견적", href: "/new-cars/hyundai/palisade", description: "대형 SUV 총금융비용 비교" },
    { label: "테슬라 모델 Y 할부 견적", href: "/new-cars/tesla/model-y", description: "전기차 할부·리스 월 납입금" },
  ],
};

export function getGuideModelLinks(slug: string): GuideModelLink[] {
  return GUIDE_MODEL_LINKS[slug] ?? [];
}

export function getCarGuideBySlug(slug: string): CarGuide | undefined {
  return CAR_GUIDES.find((g) => g.slug === slug);
}
